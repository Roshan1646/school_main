import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activate} from '../supabase/functions/activate-family/activate.mjs'
const request={mobile:'9999000000',starter:'9999school',code:'0123-4567-89ab-cdef',password:'TestOnly!5555'}
test('rejects wrong starter, weak replacement, missing code and unapproved ticket',async()=>{
 const calls=[]
 const send=async(path)=>{calls.push(path);return null}
 for(const params of [{starter:'2222school'},{password:'9999school'},{code:''},{password:'short'}]){
  await assert.rejects(activate({...request,...params},send))
 }
 assert.equal(calls.length,0)
 await assert.rejects(activate(request,send))
 assert.deepEqual(calls,['/rest/v1/rpc/school_begin_activation'])
})
test('binds signup to the reserved invitation and only forwards the replacement password to Auth',async()=>{
 const calls=[]
 await activate(request,async(path,body)=>{
  calls.push([path,body])
  if(path.endsWith('begin_activation'))return {ticket:'example',lease:'claim'}
  if(path.endsWith('/users'))return {id:'created'}
  return true
 })
 assert.deepEqual(calls[0][1],{mobile:request.mobile,activation_code:'0123456789abcdef'})
 assert.equal(calls[1][1].password,request.password)
 assert.equal(calls[1][1].app_metadata.school_invite,'example')
 assert.deepEqual(calls[2][1],{ticket:'example',lease:'claim',account:'created'})
 assert.ok(!JSON.stringify(calls).includes(request.starter))
})
test('a shared mobile uses only the server-reserved child alias',async()=>{
 const ticket='65432100-0000-4000-8000-000000000001'
 let email
 await activate({...request,isolated:false},async(path,body)=>{
  if(path.endsWith('begin_activation'))return {ticket,lease:'claim',isolated:true}
  if(path.endsWith('/users')){email=body.email;return {id:'created'}}
  return true
 })
 assert.equal(email,request.mobile+'.'+ticket+'@school.invalid')
})
