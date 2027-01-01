import type { Workspace,Invitation } from './workspace-data'
declare global { var SCHOOL_CONFIG: {url:string;key:string}|undefined }
export const live=import.meta.env.PROD && import.meta.env.MODE!=='demo'
export function configured(){
 const c=globalThis.SCHOOL_CONFIG
 return !!c&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url)&&/^sb_publishable_[\w-]+$/.test(c.key)
}
export function mobileNumber(id:string){
 const digits=id.trim().replace(/[\s-]/g,'')
 return /^(?:\+91)?[6-9]\d{9}$/.test(digits)?digits.slice(-10):''
}
export function firstLogin(mobile:string,password:string){
 const phone=mobileNumber(mobile)
 return !!phone&&password===phone.slice(0,4)+'school'
}
export async function activateParent(id:string,starter:string,code:string,password:string){
 if(!firstLogin(id,starter)||password.trim().length<10||/^\d{4}school$/i.test(password.trim()))throw Error('Invalid details')
 const result=await post('/functions/v1/activate-family',{mobile:mobileNumber(id),starter,code,password})
 if(result?.activated!==true)throw Error('Not activated')
}
export const isSlip=(value:string)=>/^[0-9a-f]{16}(?:\.[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})?$/.test(value)
export async function activationCode(token:string,ticket:string):Promise<string>{
 const code=await post('/rest/v1/rpc/school_activation_code',{ticket},token)
 if(typeof code!=='string'||!isSlip(code))throw Error('Code unavailable')
 return code
}
async function post(path:string,body:unknown,token?:string){
 if(!configured())throw Error('Configuration required')
 const {url,key}=globalThis.SCHOOL_CONFIG!
 const res=await fetch(url+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error('Request failed')
 return res.status===204?null:res.json()
}
export function read(token:string):Promise<{data:Workspace;revision:number;role:'admin'|'parent'}>{return post('/rest/v1/rpc/school_read',{},token)}
export function revoke(token:string){return post('/auth/v1/logout?scope=local',{},token).catch(()=>{})}
export async function slipCodes(token:string,tickets:string[]):Promise<{ticket:string;code:string}[]>{
 return post('/rest/v1/rpc/school_login_slips',{tickets},token)
}
let pending=''
export async function connect(role:string,id:string,password:string){
 const raw=id.trim().toLowerCase()
 const digits=raw.replace(/[\s-]/g,'')
 let email=role==='parent' && /^(?:\+91)?[6-9]\d{9}$/.test(digits) ? digits.slice(-10) : raw
 let secret=''
 if(role==='parent'&&firstLogin(id,password)){
  const hash=/^#family=(.+)$/.exec(window.location.hash)
  if(hash){
   if(!isSlip(hash[1]))throw Error('Invalid family link')
   pending=hash[1]
   window.history.replaceState(window.history.state,'',location.pathname+location.search)
  }
  let saved=''
  try{saved=localStorage.getItem('school.family')||''}catch{/* private browsing */}
  secret=pending||saved
  if(!isSlip(secret))throw Error('Family link required')
  const [code,ticket]=secret.split('.')
  if(ticket)email+='.'+ticket
  const combined=password+'!F'+code
  if(secret!==saved){
   // A previously used slip can sign in on a second device.
   try{await activateParent(id,password,code,combined)}catch{/* Auth still requires the private secret */}
  }
  password=combined
 }
 const {access_token:token,expires_in}=role==='admin'&&mobileNumber(id)
  ?await post('/functions/v1/admin-mobile',{mobile:mobileNumber(id),password})
  :await post('/auth/v1/token?grant_type=password',{email:email.includes('@')?email:email+'@school.invalid',password})
 if(!token)throw Error('Login failed')
 try{
 const result=await read(token)
 if(result.role!==role||!result.data)throw Error('Wrong workspace')
 if(secret){
  pending=''
  try{localStorage.setItem('school.family',secret)}catch{/* reopen link next time */}
 }
 return {...result,token,expires:Date.now()+Math.min(3600,expires_in||3600)*1000}
 }catch(err){void revoke(token);throw err}
}
export function save(token:string,expected:number,payload:Workspace):Promise<number>{return post('/rest/v1/rpc/school_save',{expected,payload},token)}
export function issueFamily(token:string,revision:number,name:string,children:string[],phone?:string,mode?:'direct'):Promise<{
 guardian:Invitation;revision:number;password:string
}|{invitation:Invitation;revision:number
}>{
 return post('/functions/v1/create-family',{revision,name,children,phone,mode,verified:!!phone&&!mode},token)
}
