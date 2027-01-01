import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {AssessmentsPage} from './WorkspacePages'
import {messages} from './locales'
import {seed,type Workspace} from './workspace-data'
import {subjectsFor,practice} from './curriculum'
import {readSheets,templateBytes} from './roster'
const db=seed()
it('applies the grade boundary to every template',async()=>{
 for(const grade of db.school.grades){
 const subjects=subjectsFor(db.school,grade)
 const keys=['LKG','UKG','1','2','3'].includes(grade)?['tamil','english','maths','evs']:['tamil','english','maths','science','social']
 const bytes=await templateBytes(db,{grade,section:''},{id:'test',date:'',name:'Sample',grade,subjects})
 expect((await readSheets(bytes as ArrayBuffer))[0][0].slice(5)).toEqual(keys)
 }
})
it('creates class-specific assessments and preserves maximums',()=>{
 const save=vi.fn()
 render(<MemoryRouter><AssessmentsPage db={db} setDb={save} t={messages.en} lang="en"/></MemoryRouter>)
 fireEvent.click(screen.getByText('Create assessment'))
 fireEvent.change(screen.getByLabelText('Assessment name'),{target:{value:'Term 1'}})
 fireEvent.change(screen.getByLabelText('Assessment date'),{target:{value:'2027-01-01'}})
 fireEvent.change(screen.getByLabelText(/EVS/),{target:{value:'50'}})
 fireEvent.click(screen.getByText('Create'))
 const exams=(save.mock.calls[0][0](db) as Workspace).exams.slice(db.exams.length)
 expect(exams.map(e=>e.grade)).toEqual(db.school.grades)
 expect(exams[4].subjects.at(-1)).toMatchObject({id:'evs',max:50})
 expect(exams[5].subjects.map(s=>s.id)).toEqual(['tamil','english','maths','science','social'])
})
it('checks sample rows and rejects wrong subjects or out-of-range marks',()=>{
 const h=['Admission No','EMIS','Student name','Class','Section','Tamil','English','Maths','EVS']
 const r=['TEST-3-1','','Sample 3-1','3','A',0,'AB',100,84]
 expect(practice([[h,r]]).count).toBe(1)
 expect(practice([[[...h.slice(0,-1),'Science'],r]]).errors.length).toBeGreaterThan(0)
 expect(practice([[h,[...r.slice(0,-1),101]]]).errors.length).toBeGreaterThan(0)
})
