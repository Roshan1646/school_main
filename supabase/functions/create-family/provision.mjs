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
  if(typeof phone!=='string'||!(/^[6-9][0-9]{9}$/).test(phone)||input.verified!==true||
     !children.every(id=>data.contacts?.some(c=>c.studentId===id&&c.phone===phone))||
     data.guardians.some(g=>g.login===phone))throw Error('Review required')
  login=phone
 }else{
  login='p'+crypto.randomUUID().replaceAll('-','').slice(0,12)
 }
 const password='Az7!'+crypto.randomUUID().replaceAll('-','').slice(0,24)
 const user=await send('/auth/v1/admin/users',{email:login+'@school.invalid',password,email_confirm:true},true)
 if(!user.id)throw Error('Creation failed')
 const guardian={id:user.id,login,name:name.trim(),children}
 const next=await send('/rest/v1/rpc/school_save',{expected:revision,payload:{...data,guardians:[...data.guardians,guardian]}},false)
 if(next!==revision+1)throw Error('Save failed')
 return {guardian,revision:next,password}
}
