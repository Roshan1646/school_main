export async function provision(input,send){
 const {role,revision,data}=await send('/rest/v1/rpc/school_read',{},false)
 if(role!=='admin'||revision!==input.revision)throw Error('Unauthorized or stale')
 const {children,name}=input
 if(typeof name!=='string'||!name.trim()||name.length>160||!Array.isArray(children)||!children.length||
  children.length>data.students.length||new Set(children).size!==children.length||
  !children.every(id=>typeof id==='string'&&data.students.some(s=>s.id===id)))throw Error('Invalid family')
 let login
 if(data.contacts || input.phone!==undefined){
  const phone=input.phone
  const direct=input.mode==='direct'
  if(direct){
   const records=data.contacts?.filter(c=>c.phone===phone)??[]
   const child=data.students.find(s=>s.id===children[0])
   if(children.length!==1||typeof phone!=='string'||!child||!/^[1-8]$/.test(child.grade)||
      records.length!==1||records[0].studentId!==child.id||
      !/^[0-9]{4}$/.test(records[0].ending)||records[0].ending!==phone.slice(-4)||
      data.guardians.some(g=>g.children.includes(child.id)))throw Error('Review required')
  }
  if(typeof phone!=='string'||!(/^[6-9][0-9]{9}$/).test(phone)||(!direct&&input.verified!==true)||
     !children.every(id=>data.contacts?.some(c=>c.studentId===id&&c.phone===phone))||
     data.guardians.some(g=>g.login===phone))throw Error('Review required')
  login=phone
 }else{
  login='p'+crypto.randomUUID().replaceAll('-','').slice(0,12)
 }
 if(input.phone&&Array.isArray(data.invitations)){
  if(data.invitations.some(i=>i.login===login||i.children.some(id=>children.includes(id))))throw Error('Already invited')
  const invitation={id:crypto.randomUUID(),login,name:name.trim(),children}
  const next=await send('/rest/v1/rpc/school_save',{expected:revision,payload:{...data,invitations:[...data.invitations,invitation]}},false)
  if(next!==revision+1)throw Error('Save failed')
  return {invitation,revision:next}
 }
 const password='Az7!'+crypto.randomUUID().replaceAll('-','').slice(0,24)
 // The server returns only an unused, unlinked account reserved for this attempt.
 const id=input.phone?await send('/rest/v1/rpc/school_claim_pending_family',{mobile:login,expected:revision},true):null
 let user
 if(id===null){
  user=await send('/auth/v1/admin/users',{
   email:login+'@school.invalid',password,email_confirm:true,
   app_metadata:{school_family_pending:true}
  },true)
 }else{
  if(typeof id!=='string'||!(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/).test(id)||
     data.guardians.some(g=>g.id===id))throw Error('Account unavailable')
  user=await send('/auth/v1/admin/users/'+id,{password},true,'PUT')
  if(user.id!==id)throw Error('User mismatch')
 }
 if(!user.id)throw Error('Creation failed')
 const guardian={id:user.id,login,name:name.trim(),children}
 const next=await send('/rest/v1/rpc/school_save',{expected:revision,payload:{...data,guardians:[...data.guardians,guardian]}},false)
 if(next!==revision+1)throw Error('Save failed')
 return {guardian,revision:next,password}
}
