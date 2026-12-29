import type { Workspace } from './workspace-data'
declare global { var SCHOOL_CONFIG: {url:string;key:string}|undefined }
export const live=import.meta.env.PROD && import.meta.env.MODE!=='demo'
export function configured(){
 const c=globalThis.SCHOOL_CONFIG
 return !!c&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url)&&/^sb_publishable_[\w-]+$/.test(c.key)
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
export async function connect(role:string,id:string,password:string){
 const raw=id.trim().toLowerCase()
 const digits=raw.replace(/[\s-]/g,'')
 const email=role==='parent' && /^(?:\+91)?[6-9]\d{9}$/.test(digits) ? digits.slice(-10) : raw
 const {access_token:token,expires_in}=await post('/auth/v1/token?grant_type=password',{email:email.includes('@')?email:email+'@school.invalid',password})
 if(!token)throw Error('Login failed')
 try{
 const result=await read(token)
 if(result.role!==role||!result.data)throw Error('Wrong workspace')
 return {...result,token,expires:Date.now()+Math.min(3600,expires_in||3600)*1000}
 }catch(err){void revoke(token);throw err}
}
export function save(token:string,expected:number,payload:Workspace):Promise<number>{return post('/rest/v1/rpc/school_save',{expected,payload},token)}
export function issueFamily(token:string,revision:number,name:string,children:string[],phone?:string):Promise<{
 guardian:{id:string;login:string;name:string;children:string[]};revision:number;password:string
}>{
 return post('/functions/v1/create-family',{revision,name,children,phone,verified:!!phone},token)
}
