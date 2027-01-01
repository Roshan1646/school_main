import {activate} from './activate.mjs'
const headers={
 'Access-Control-Allow-Origin':'https://school-mdu-connect.roshan-dvrk.chatgpt.site',
 'Access-Control-Allow-Headers':'apikey,content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Cache-Control':'no-store'
}
// A first-time parent has no JWT. Only the private code can reserve an existing invitation.
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers})
 try{
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))throw Error()
  const endpoint=Deno.env.get('SUPABASE_URL')!
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const send=async(path:string,body:unknown,method='POST')=>{
   const response=await fetch(endpoint+path,{method,redirect:'error',headers:{
    apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'
   },body:JSON.stringify(body)})
   if(!response.ok)throw Error()
   return response.json()
  }
  await activate(await req.json(),send)
  return Response.json({activated:true},{headers})
 }catch{return Response.json({error:'Unable to activate'},{status:403,headers})}
})
