import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent,within} from '@testing-library/react'
import {useState} from 'react'
import {ContactDirectory} from './ContactDirectory'
import {seed} from './workspace-data'
import type {Workspace} from './workspace-data'
const phone='9999000000'
const create=vi.fn(async()=>({login:phone,password:'synthetic'}))
function Pilot(){
 const [db,setDb]=useState<Workspace>({...seed(),guardians:[],contacts:[
  {studentId:'A001',father:'Example father',phone,ending:'0000'},
  {studentId:'A002',phone,ending:'1234'}]})
 return <ContactDirectory db={db} setDb={setDb} lang="en" createFamily={create}/>
}
it('filters shared contacts and corrects just one phone without creating access',()=>{
 render(<Pilot/>)
 fireEvent.change(screen.getByLabelText('Contact status'),{target:{value:'shared'}})
 expect(screen.getAllByText(phone)).toHaveLength(2)
 fireEvent.click(screen.getAllByText('Edit phone')[0])
 const field=screen.getByLabelText('Mobile number')
 fireEvent.change(field,{target:{value:'123'}})
 expect(screen.getByText('Save phone')).toBeDisabled()
 fireEvent.change(field,{target:{value:'9876500000'}})
 fireEvent.click(screen.getByText('Save phone'))
 fireEvent.change(screen.getByLabelText('Contact status'),{target:{value:'all'}})
 expect(screen.getByText('9876500000')).toBeVisible()
 expect(screen.getAllByText(phone)).toHaveLength(1)
 expect(screen.getByText('Example father')).toBeVisible()
 expect(create).not.toHaveBeenCalled()
})
it('requires positive confirmation and explicit selection of a second child',async()=>{
 render(<Pilot/>)
 fireEvent.click(screen.getAllByText('Review access')[0])
 const submit=screen.getByText('Create phone login')
 fireEvent.change(screen.getByLabelText('Verified guardian name'),{target:{value:'Example guardian'}})
 expect(submit).toBeDisabled()
 const other=screen.getByRole('checkbox',{name:/Demo student B/})
 expect(other).not.toBeChecked()
 fireEvent.click(other)
 fireEvent.click(screen.getByRole('checkbox',{name:/I verified/}))
 fireEvent.click(submit)
 expect(create).toHaveBeenCalledWith('Example guardian',['A001','A002'],phone)
 expect(await screen.findByText('synthetic')).toBeVisible()
 fireEvent.click(screen.getByText('Hide credentials'))
 expect(screen.queryByText('synthetic')).toBeNull()
})
it('revokes only the edited child on the old phone and leaves siblings linked',()=>{
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(true)
 const db={...seed(),guardians:[{id:'g',name:'Parent',login:phone,children:['A001','A002']}],contacts:[{studentId:'A001',phone},{studentId:'A002',phone}]}
 const setDb=vi.fn()
 try{
  render(<ContactDirectory db={db} setDb={setDb} lang="en" createFamily={create}/>)
  fireEvent.click(within(screen.getByText('Demo student A').closest('article')!).getByText('Edit phone'))
  fireEvent.change(screen.getByLabelText('Mobile number'),{target:{value:'9876500000'}})
  fireEvent.click(screen.getByText('Save phone'))
  expect(confirm).toHaveBeenCalled()
  expect(setDb.mock.calls[0][0](db).guardians[0].children).toEqual(['A002'])
 }finally{confirm.mockRestore()}
})
it('offers direct creation for unique matches, separates exceptions and excludes existing links',async()=>{
 const createLogin=vi.fn(async()=>({login:phone,password:'new-credential'}))
 const db={...seed(),guardians:[{id:'g',login:'9876543210',children:['A003'],name:'Existing'}],contacts:[
  {studentId:'A001',phone,ending:'0000'},
  {studentId:'A002',phone:'8888888888',ending:'0000'},
  {studentId:'A003',phone:'9876543210',ending:'3210'}
 ]}
 render(<ContactDirectory db={db} setDb={vi.fn()} lang="en" createFamily={createLogin}/>)
 const filter=(value:string)=>fireEvent.change(screen.getByLabelText('Contact status'),{target:{value}})
 filter('exceptions')
 expect(screen.getByText('Demo student B')).toBeVisible()
 expect(screen.getByText('Demo student D')).toBeVisible()
 expect(screen.queryByText('Demo student C')).toBeNull()
 expect(screen.queryByText('Create login')).toBeNull()
 filter('ready')
 expect(screen.getByText('Demo student A')).toBeVisible()
 expect(screen.queryByText('Demo student B')).toBeNull()
 expect(screen.queryByText('Review access')).toBeNull()
 fireEvent.click(screen.getByText('Create login'))
 expect(createLogin).toHaveBeenCalledWith('Parent of Demo student A',['A001'],phone,'direct')
 expect(await screen.findByText('new-credential')).toBeVisible()
})
it('shows the private login slip for approved contacts instead of asking for another review',async()=>{
 const db={...seed(),guardians:[],contacts:[{studentId:'A001',phone,ending:'0000'}],invitations:[{id:'ticket',login:phone,name:'Parent',children:['A001']}]}
 const reveal=vi.fn(async()=>'0123456789abcdef')
 render(<ContactDirectory db={db} lang="en" setDb={vi.fn()} createFamily={create} revealCode={reveal}/>)
 fireEvent.change(screen.getByLabelText('Contact status'),{target:{value:'pending'}})
 expect(screen.queryByText('Create login')).toBeNull()
 expect(screen.queryByText('Review access')).toBeNull()
 fireEvent.click(screen.getByText('Login slip'))
 expect(reveal).toHaveBeenCalledWith('ticket')
 expect(await screen.findByRole('img',{name:'Private family QR'})).toBeVisible()
 expect(screen.queryByText('0123-4567-89ab-cdef')).toBeNull()
 expect(screen.getByText('9999school')).toBeVisible()
})
it('prints one slip per family across pages without including unapproved contacts',async()=>{
 const students=Array.from({length:15},(_,i)=>({id:String(i),name:'Sample '+i,grade:'3',section:'B'}))
 const contacts=students.map((s,i)=>({studentId:s.id,phone:String(9000000000+Math.max(i,1))}))
 const invitations=contacts.slice(1,-1).map((c,i)=>({id:c.studentId,login:c.phone,name:'Family',children:i?[c.studentId]:['0','1']}))
 const printCodes=vi.fn(async(tickets:string[])=>tickets.map(ticket=>({ticket,code:'0123456789abcdef'})))
 const printed=vi.spyOn(window,'print').mockImplementation(()=>{})
 render(<ContactDirectory db={{...seed(),students,guardians:[],contacts,invitations}} setDb={vi.fn()} lang="en" printCodes={printCodes}/>)
 fireEvent.click(screen.getByText('Print login slips (13)'))
 expect(printCodes.mock.calls[0][0].sort()).toEqual(invitations.map(i=>i.id).sort())
 await vi.waitFor(()=>expect(printed).toHaveBeenCalledOnce(),{timeout:3000})
 printed.mockRestore()
})
it('lets the admin revoke a pending slip directly from the student row',()=>{
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(true)
 const db={...seed(),guardians:[],contacts:[{studentId:'A001',phone}],invitations:[{id:'ticket',login:phone,name:'Family',children:['A001']}]}
 const save=vi.fn()
 try{
 render(<ContactDirectory db={db} lang="en" setDb={save} createFamily={create}/>)
 fireEvent.click(screen.getByText('Revoke access'))
 expect(save.mock.calls[0][0](db).invitations).toEqual([])
 }finally{confirm.mockRestore()}
})
it('adds a confirmed sibling to a pending family without creating a duplicate phone account',()=>{
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(true)
 const db={...seed(),guardians:[],contacts:[{studentId:'A001',phone},{studentId:'A002',phone}],invitations:[{id:'ticket',login:phone,name:'Family',children:['A001']}]}
 const save=vi.fn()
 try{
 render(<ContactDirectory db={db} lang="en" setDb={save} createFamily={create}/>)
 fireEvent.click(screen.getByText('Confirm same guardian'))
 const next=save.mock.calls[0][0](db)
 expect(next.invitations).toHaveLength(1)
 expect(next.invitations[0].children).toEqual(['A001','A002'])
 expect(next.invitations[0].id).not.toBe('ticket')
 }finally{confirm.mockRestore()}
})
