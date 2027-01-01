// The private code is the proof of possession. Never use the predictable starter as an Auth password.
export async function activate(input,send){
 const {mobile,starter,password}=input
 const code=typeof input.code==='string'?input.code.toLowerCase().replace(/[\s-]/g,''):''
 if(typeof mobile!=='string'||!(/^[6-9]\d{9}$/).test(mobile)||starter!==mobile.slice(0,4)+'school'||
    !/^[a-f0-9]{16}$/.test(code)||typeof password!=='string'||password.trim().length<10||
    new TextEncoder().encode(password).length>72||/^\d{4}school$/i.test(password.trim())||
    password===mobile||password===code)throw Error('Invalid activation')
 const claim=await send('/rest/v1/rpc/school_begin_activation',{mobile,activation_code:code})
 if(!claim?.ticket||!claim.lease)throw Error('Unavailable')
 const user=claim.recover
  ?await send('/auth/v1/admin/users/'+claim.recover,{password},'PUT')
  :await send('/auth/v1/admin/users',{email:mobile+(claim.isolated?'.'+claim.ticket:'')+'@school.invalid',password,email_confirm:true,app_metadata:{school_invite:claim.ticket}})
 if(!user?.id||(claim.recover&&user.id!==claim.recover))throw Error('Invalid account')
 const done=await send('/rest/v1/rpc/school_finish_activation',{ticket:claim.ticket,lease:claim.lease,account:user.id})
 if(done!==true)throw Error('Not linked')
}
