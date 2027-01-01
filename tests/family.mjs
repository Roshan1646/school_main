import {test} from 'node:test'
import assert from 'node:assert/strict'
import {provision} from '../supabase/functions/create-family/provision.mjs'
const input={name:'Sample',revision:3,children:['a']}
function mock(role='admin'){
 const requests=[]
 async function send(path,body,privileged){
  requests.push({path,body,privileged})
  if(path.endsWith('school_read'))return {role,revision:3,data:{students:[{id:'a'}],guardians:[]}}
  if(path.endsWith('school_claim_pending_family'))return null
  if(path.endsWith('users'))return {id:'guardian'}
  if(path.endsWith('school_save'))return 4
  throw Error()
 }
 return {requests,send}
}
test('parents, stale sessions and unknown children cannot provision',async()=>{
 for(const [role,body] of [['parent',input],['admin',{...input,revision:2}],['admin',{...input,children:['unknown']}]]){
  const m=mock(role)
  await assert.rejects(provision(body,m.send))
  assert.equal(m.requests.some(r=>r.privileged),false)
 }
})
test('only Auth receives password and linked child IDs are checked',async()=>{
 const m=mock()
 const r=await provision(input,m.send)
 assert.equal(r.revision,4)
 assert.equal(r.guardian.id,'guardian')
 assert.deepEqual(r.guardian.children,['a'])
 assert.equal(m.requests.filter(r=>r.privileged).length,1)
 assert.ok(r.password.length>=20)
 assert.equal(JSON.stringify(m.requests.at(-1)).includes(r.password),false)
})
test('phone login uses the reviewed number and only explicitly verified siblings',async()=>{
 const phone='9999000000'
 const data={students:[{id:'a'},{id:'b'},{id:'c'}],contacts:[{studentId:'a',phone},{studentId:'b',phone},{studentId:'c',phone:'9999111111'}],guardians:[]}
 const m=mock()
 const send=(path,...args)=>path.endsWith('school_read')?{role:'admin',revision:3,data}:m.send(path,...args)
 const verified={...input,phone,verified:true}
 for(const bad of [input,{...verified,verified:false},{...verified,phone:'123'},{...verified,children:['a','c']}]){
  await assert.rejects(provision(bad,send))
 }
 assert.equal(m.requests.length,0)
 const result=await provision({...verified,children:['a','b']},send)
 assert.equal(m.requests[0].path,'/rest/v1/rpc/school_claim_pending_family')
 assert.equal(m.requests[1].body.email,phone+'@school.invalid')
 assert.equal(result.guardian.login,phone)
 assert.deepEqual(result.guardian.children,['a','b'])
 assert.ok(result.password.length>=20 && !result.password.includes(phone.slice(0,4)+'school'))
 data.guardians.push(result.guardian)
 await assert.rejects(provision(verified,send))
 assert.equal(m.requests.length,3)
})
test('a verified retry resumes only an eligible unused account and rejects ineligible duplicates',async()=>{
 const phone='9999000000', verified={...input,phone,verified:true}
 const data={students:[{id:'a'}],contacts:[{studentId:'a',phone}],guardians:[]}
 const uid='11111111-1111-4111-8111-111111111111'
 let claimed=null, code='email_exists'
 const writes=[]
 const send=async(path,body,privileged,method)=>{
  if(path.endsWith('/school_read'))return {role:'admin',revision:3,data}
  if(path.endsWith('/admin/users'))throw Object.assign(Error('duplicate'),{code})
  if(path.endsWith('/school_claim_pending_family')){
   assert.equal(privileged,true)
   assert.deepEqual(body,{mobile:phone,expected:3})
   if(code==='network')throw Error('Unavailable')
   return claimed
  }
  writes.push(path)
  if(path.endsWith('/school_save')){
   assert.equal(body.payload.guardians[0].id,uid)
   assert.equal(privileged,false)
   return 4
  }
  assert.equal(path,'/auth/v1/admin/users/'+uid)
  assert.equal(privileged,true)
  assert.equal(method,'PUT')
  assert.ok(body.password.length>=20)
  return {id:uid}
 }
 await assert.rejects(provision(verified,send))
 claimed=uid
 code='network'
 await assert.rejects(provision(verified,send))
 code='email_exists'
 await assert.rejects(provision({...verified,verified:false},send))
 assert.deepEqual(writes,[])
 const result=await provision(verified,send)
 assert.equal(result.guardian.id,uid)
 assert.equal(result.guardian.login,phone)
 assert.deepEqual(writes,['/auth/v1/admin/users/'+uid,'/rest/v1/rpc/school_save'])
})
test('workspace saves target only the current singleton revision',async()=>{
 const {readFileSync}=await import('node:fs')
 const install=readFileSync(new URL('../supabase/install.sql',import.meta.url),'utf8')
 assert.match(install,/update school_private\.workspace set revision=v\+1,doc=payload\s+where id is true and revision=v;/i)
})
test('a known pending phone is recovered without submitting a second signup',async()=>{
 const uid='22222222-2222-4222-8222-222222222222'
 const phone='9999000000'
 const paths=[]
 const result=await provision({...input,phone,verified:true},async(path)=>{
  paths.push(path)
  if(path.endsWith('/school_read'))return {role:'admin',revision:3,data:{students:[{id:'a'}],guardians:[],contacts:[{studentId:'a',phone}]}}
  if(path.endsWith('/school_claim_pending_family'))return uid
  if(path.endsWith('/'+uid))return {id:uid}
  if(path.endsWith('/school_save'))return 4
  throw Error('Unexpected duplicate signup')
 })
 assert.equal(result.guardian.id,uid)
 assert.ok(!paths.includes('/auth/v1/admin/users'))
})
test('direct creation rechecks unique phone, single active child, earlier digits and existing links',async()=>{
 const phone='9999000000', other='9999111111'
 const request={...input,phone,mode:'direct'}
 const student={id:'a',grade:'5'}
 const contact={studentId:'a',phone,ending:'0000'}
 const base={students:[student],contacts:[contact],guardians:[]}
 const m=mock()
 const provisionWith=(data,params=request)=>provision(params,(path,...args)=>path.endsWith('school_read')?{role:'admin',revision:3,data}:m.send(path,...args))
 for(const change of [
  {contacts:[contact,{studentId:'b',phone}]},
  {contacts:[{...contact,ending:'1111'}]},
  {contacts:[{...contact,ending:''}]},
  {contacts:[{...contact,phone:other}]},
  {students:[{...student,grade:'UKG'}]},
  {guardians:[{login:other,children:['a']}]},
  {guardians:[{login:phone,children:[]}]}
 ])await assert.rejects(provisionWith({...base,...change},{...request,verified:true}))
 assert.equal(m.requests.length,0)
 const result=await provisionWith(base)
 assert.deepEqual(result.guardian.children,['a'])
})
test('invitation mode saves the approved children without creating an Auth password',async()=>{
 const phone='9999000000'
 const data={students:[{id:'a',grade:'5'}],contacts:[{studentId:'a',phone,ending:'0000'}],guardians:[],invitations:[]}
 const m=mock()
 const send=(path,...args)=>path.endsWith('school_read')?{role:'admin',revision:3,data}:m.send(path,...args)
 const result=await provision({...input,phone,mode:'direct'},send)
 assert.equal(result.invitation.login,phone)
 assert.deepEqual(result.invitation.children,['a'])
 assert.equal(result.password,undefined)
 assert.equal(m.requests.length,1)
 assert.deepEqual(m.requests[0].body.payload.invitations,[result.invitation])
 data.invitations.push(result.invitation)
 await assert.rejects(provision({...input,phone,mode:'direct'},send))
})
