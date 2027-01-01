import type {Workspace, Contact, Invitation} from './workspace-data'

export const starterFor=(phone:string)=>phone.slice(0,4)+'school'
const valid=(phone:string)=>/^[6-9]\d{9}$/.test(phone)
function invite(d:Workspace,c:Contact):Invitation{
 const s=d.students.find(s=>s.id===c.studentId)!
 return {id:crypto.randomUUID(),login:c.phone,name:(c.guardian||c.father||c.mother||'Parent of '+s.name).slice(0,160),children:[s.id]}
}
const eligible=(d:Workspace,c:Contact)=>valid(c.phone)&&
 d.students.some(s=>s.id===c.studentId&&/^[1-8]$/.test(s.grade))&&
 d.contacts?.filter(x=>x.phone===c.phone).length===1&&
 ![...d.guardians,...d.invitations??[]].some(g=>g.login===c.phone||g.children.includes(c.studentId))

// Never infer a sibling relationship, restore a revoked grant, or reuse an existing Auth identity.
export function defaultLinks(d:Workspace):Workspace{
 if(!d.contacts||!d.invitations)return d
 const additions=d.contacts.filter(c=>!c.revoked&&!c.hold&&valid(c.phone)&&c.ending===c.phone.slice(-4)&&eligible(d,c))
 return additions.length?{...d,invitations:[...d.invitations,...additions.map(c=>invite(d,c))]}:d
}
export function revokeChild(d:Workspace,id:string):Workspace{
 const remove=<T extends {children:string[]}>(g:T)=>({...g,children:g.children.filter(child=>child!==id)})
 return {...d,contacts:d.contacts?.map(c=>c.studentId===id?{...c,revoked:true}:c),
  guardians:d.guardians.map(remove),invitations:d.invitations?.map(remove).filter(g=>g.children.length)}
}
export function changePhone(d:Workspace,id:string,phone:string):Workspace{
 if(phone&&!valid(phone))throw Error('Invalid number')
 const old=d.contacts?.find(c=>c.studentId===id)
 if(old?.phone===phone)return d
 const next=revokeChild(d,id)
 const contact:Contact={...old,studentId:id,phone,revoked:false,hold:true}
 next.contacts=[...(next.contacts??[]).filter(c=>c.studentId!==id).map(c=>
   c.phone&&c.phone===old?.phone?{...c,hold:true}:c),contact]
 // Saving a verified replacement is the admin's authorization for this child only.
 if(eligible(next,contact)){
  contact.hold=false
  next.invitations=[...next.invitations??[],invite(next,contact)]
 }
 return next
}

// Catch unlinking through Manage links, archiving, and other admin edits too.
export function prepareSave(before:Workspace,after:Workspace):Workspace{
 if(!after.contacts||!after.invitations)return after
 const active=new Set(after.students.map(s=>s.id))
 const removed=new Set(before.guardians.flatMap(g=>g.children).filter(id=>!after.guardians.some(g=>g.children.includes(id))))
 const invitations=after.invitations.map(i=>({...i,children:i.children.filter(id=>active.has(id)&&!after.guardians.some(g=>g.children.includes(id)))})).filter(i=>i.children.length)
 const contacts=after.contacts.map(c=>{
  if([...after.guardians,...invitations].some(g=>g.children.includes(c.studentId)))return c.revoked?{...c,revoked:false}:c
  return !active.has(c.studentId)||removed.has(c.studentId)?{...c,revoked:true}:c
 })
 return defaultLinks({...after,contacts,invitations})
}
