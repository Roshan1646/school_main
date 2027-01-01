import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {seed} from './workspace-data'
import {subjectsFor} from './curriculum'
import {bulkTemplate,readBulk,commitBulk,savedSample} from './bulk'
import {ImportsPage} from './WorkspacePages'
import {messages} from './locales'
import {Workbook} from 'exceljs'
const db=seed()
db.results=[]
db.students=[{id:'X',name:'First',grade:'3',section:'A'},{id:'Y',name:'Second',grade:'4',section:'B'}]
db.exams=['3','4'].map(grade=>({id:grade,grade,name:'Term · '+grade,date:'2027-01-01',subjects:subjectsFor(db.school,grade)}))
async function file(bad=false,sample=false){
 const w=new Workbook()
 await w.xlsx.load(await bulkTemplate(db,db.exams))
 for(const [i,s] of w.worksheets.entries()){
  if(sample)s.name='SAMPLE - '+s.name
  s.getRow(2).values=[i?'Y':'X','',i?'Second':'First',i?'4':'3',i?'B':'A',0,'AB',80,91,...i?[bad?101:95]:[]]
 }
 return await w.xlsx.writeBuffer() as ArrayBuffer
}
it('creates one draft per grade in a single update and does not publish',async()=>{
 const p=await readBulk(db,db.exams,await file())
 expect(p.errors).toEqual([])
 const next=commitBulk(db,p)
 expect(next.batches.map(b=>b.examId).sort()).toEqual(['3','4'])
 expect(next.batches.find(b=>b.examId==='3')?.rows[0].marks).toEqual({tamil:0,english:'AB',maths:80,evs:91})
 expect(next.results).toEqual([])
 expect(db.batches).toEqual([])
})
it('rejects the whole workbook on error and never promotes a sample',async()=>{
 const invalid=await readBulk(db,db.exams,await file(true))
 expect(invalid.errors.length).toBeGreaterThan(0)
 expect(()=>commitBulk(db,invalid)).toThrow()
 const sample=await readBulk(db,db.exams,await file(false,true))
 expect(sample.report).toHaveLength(2)
 expect(()=>commitBulk(db,sample)).toThrow()
})
it('shows saved example scores directly on import, then previews real marks before saving',async()=>{
 const data={...db,sampleMarks:[{studentId:'X',grade:'3',marks:{tamil:87,english:81,maths:93,evs:75}}]}
 const save=vi.fn()
 render(<MemoryRouter><ImportsPage db={data} preview={savedSample(data)} setDb={save} t={messages.en} lang="en"/></MemoryRouter>)
 expect(screen.getByText('87')).toBeVisible()
 const bytes=await file()
 fireEvent.change(screen.getByLabelText('Bulk import Excel'),{target:{files:[{size:bytes.byteLength,arrayBuffer:async()=>bytes}]}})
 fireEvent.click(await screen.findByText(/Save all drafts/))
 expect(save).toHaveBeenCalledOnce()
})
it('defaults to all classes in the assessment panel and switches either way from Import class',()=>{
 const data={...db,exams:db.school.grades.map(grade=>({grade,id:grade,name:'Quarterly Examination · '+grade,date:'2027-01-01',subjects:subjectsFor(db.school,grade)}))}
 render(<MemoryRouter><ImportsPage db={data} setDb={vi.fn()} t={messages.en} lang="en"/></MemoryRouter>)
 expect(screen.getByLabelText('Assessment')).toHaveDisplayValue(/Quarterly Examination · All classes/)
 expect(screen.getByLabelText('Import class')).toHaveDisplayValue('All classes')
 expect(screen.getAllByLabelText('Import class')).toHaveLength(1)
 expect(screen.getByLabelText('Bulk import Excel')).toBeEnabled()
 fireEvent.change(screen.getByLabelText('Import class'),{target:{value:'8'}})
 expect(screen.getByLabelText('Assessment')).toHaveDisplayValue('Quarterly Examination · 8')
 expect(screen.getByLabelText('Import section')).toBeEnabled()
 expect(screen.getByLabelText('Choose Excel file')).toBeEnabled()
 fireEvent.change(screen.getByLabelText('Import class'),{target:{value:'all'}})
 expect(screen.getByLabelText('Bulk import Excel')).toBeEnabled()
 expect(screen.getByText('Download bulk template')).toBeVisible()
})
