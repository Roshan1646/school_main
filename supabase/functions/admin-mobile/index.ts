const headers={
 'Access-Control-Allow-Origin':'https://school-mdu-connect.roshan-dvrk.chatgpt.site',
 'Access-Control-Allow-Headers':'apikey,content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Cache-Control':'no-store'
}
// Pre-login. The alias is resolved on the server. Auth always verifies the password.
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers})
 try{
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))throw Error()
  const {mobile,password}=await req.json()
  if(typeof mobile!=='string'||!/^[6-9]\d{9}$/.test(mobile)||typeof password!=='string'||!password||password.length>256)throw Error()
  const base=Deno.env.get('SUPABASE_URL')!
  async function post(path:string,key:string,body:unknown){
   const res=await fetch(base+path,{method:'POST',redirect:'error',headers:{
    'Content-Type':'application/json',apikey:key,Authorization:'Bearer '+key
   },body:JSON.stringify(body)})
   if(!res.ok)throw Error()
   return res.json()
  }
  const email=await post('/rest/v1/rpc/school_admin_email',Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{mobile})
  if(!email)throw Error()
  const {access_token,expires_in}=await post('/auth/v1/token?grant_type=password',Deno.env.get('SUPABASE_ANON_KEY')!,{email,password})
  if(!access_token)throw Error()
  return Response.json({access_token,expires_in},{headers})
 }catch{return Response.json({error:'Sign-in failed'},{status:401,headers})}
})
