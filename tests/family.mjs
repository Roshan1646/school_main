import {test} from 'node:test'
import assert from 'node:assert/strict'
import {provision} from '../supabase/functions/create-family/provision.mjs'
const input={name:'Sample',revision:3,children:['a']}
function mock(role='admin'){
 const requests=[]
 async function send(path,body,privileged){
  requests.push({path,body,privileged})
  if(path.endsWith('school_read'))return {role,revision:3,data:{students:[{id:'a'}],guardians:[]}}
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
 assert.equal(m.requests[0].body.email,phone+'@school.invalid')
 assert.equal(result.guardian.login,phone)
 assert.deepEqual(result.guardian.children,['a','b'])
 assert.ok(result.password.length>=20 && !result.password.includes(phone.slice(0,4)+'school'))
 data.guardians.push(result.guardian)
 await assert.rejects(provision(verified,send))
 assert.equal(m.requests.length,2)
})
