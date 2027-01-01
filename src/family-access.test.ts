import {it,expect} from 'vitest'
import {seed,type Workspace} from './workspace-data'
import {changePhone,revokeChild,defaultLinks,starterFor} from './family-access'
const login='9999000000'
const family={id:'old',login,name:'Example',children:['A001','A002']}
const data=():Workspace=>({...seed(),guardians:[],invitations:[family],students:seed().students.map(s=>({...s,grade:'3'})),contacts:family.children.map(studentId=>({studentId,phone:login,ending:'0000'}))})
it('assigns a unique new number a fresh credential without losing a sibling',()=>{
 const d=changePhone(data(),'A001','8765432100')
 expect(d.invitations).toContainEqual({...family,children:['A002']})
 const next=d.invitations!.find(i=>i.login==='8765432100')!
 expect(next.children).toEqual(['A001'])
 expect(next.id).not.toBe('old')
 expect(starterFor(next.login)).toBe('8765school')
 expect(JSON.stringify(d)).not.toContain('8765school')
})
it('revocation is sticky for pending and active children across future saves',()=>{
 for(const d of [data(),{...data(),guardians:[family],invitations:[]}]){
  const r=defaultLinks(revokeChild(d,'A001'))
  expect([...r.guardians,...r.invitations!].map(g=>g.children)).toEqual([['A002']])
  expect(r.contacts![0].revoked).toBe(true)
 }
})
it('never transfers access automatically to an existing account or a blank number',()=>{
 for(const p of ['','8888000000']){
  const d=changePhone({...data(),guardians:[{...family,login:'8888000000',children:[]}]},'A001',p)
  expect([...d.guardians,...d.invitations!].some(g=>g.children.includes('A001'))).toBe(false)
 }
})
it('auto-links verified unique numbers once, preserving explicit holds and revocation',()=>{
 const d=data()
 d.invitations=[]
 d.contacts=[{studentId:'A001',phone:login,ending:'0000'},{studentId:'A002',phone:'8888000000',ending:'1111'}]
 const a=defaultLinks(d)
 expect(a.invitations?.map(i=>i.children)).toEqual([['A001']])
 expect(defaultLinks(a)).toEqual(a)
 expect(defaultLinks(revokeChild(a,'A001')).invitations).toEqual([])
})
