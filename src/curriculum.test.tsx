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
it('checks enrolled pupils by admission or EMIS without changing records',()=>{
 const roster=[{id:'x',name:'Learner One',grade:'3',section:'A',admission:'0001'},{id:'y',name:'Learner Two',grade:'3',section:'B',admission:'',emis:'00555'}]
 const h=['Admission No','EMIS','Student name','Class','Section','Tamil','English','Maths','EVS']
 const a=['0001','','Learner One','3','A',72,81,88,91]
 const b=['','00555','Learner Two','3','B',85,90,77,61]
 const original=JSON.stringify(roster)
 expect(practice([[h,a,b]],roster)).toEqual({count:2,classes:1,errors:[]})
 expect(practice([[h,a,a]],roster).errors.length).toBeGreaterThan(0)
 expect(practice([[h,a,['','00556',...b.slice(2)]]],roster).errors.length).toBeGreaterThan(0)
 expect(JSON.stringify(roster)).toBe(original)
})
it('rejects a labelled practice sheet outside the test area',async()=>{
 const {Workbook}=await import('exceljs')
 const w=new Workbook()
 w.addWorksheet('SAMPLE - LKG').addRow(['Class','EVS'])
 const bytes=await w.xlsx.writeBuffer() as ArrayBuffer
 await expect(readSheets(bytes)).rejects.toThrow(/Test Excel upload/)
 expect(await readSheets(bytes,true)).toHaveLength(1)
})
