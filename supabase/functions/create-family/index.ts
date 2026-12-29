import {provision} from './provision.mjs'
const headers={
 'Access-Control-Allow-Origin':'https://school-mdu-connect.roshan-dvrk.chatgpt.site',
 'Access-Control-Allow-Headers':'authorization,apikey,content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Cache-Control':'no-store'
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers})
 const auth=req.headers.get('authorization')
 if(req.method!=='POST'||!auth?.startsWith('Bearer '))return new Response(null,{status:403,headers})
 try{
  const endpoint=Deno.env.get('SUPABASE_URL')!
  const send=async(path:string,body:unknown,privileged:boolean,method='POST')=>{
   const key=Deno.env.get(privileged?'SUPABASE_SERVICE_ROLE_KEY':'SUPABASE_ANON_KEY')!
   const response=await fetch(endpoint+path,{method,redirect:'error',headers:{
    apikey:key,Authorization:privileged?'Bearer '+key:auth,'Content-Type':'application/json'
   },body:JSON.stringify(body)})
   if(!response.ok)throw Error('Request failed')
   if(response.status===204&&path==='/rest/v1/rpc/school_claim_pending_family')return null
   return response.json()
  }
  const result=await provision(await req.json(),send)
  return Response.json(result,{headers})
 }catch{return Response.json({error:'Could not confirm creation'},{status:403,headers})}
})
