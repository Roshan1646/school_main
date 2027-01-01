import {it,expect,vi} from 'vitest'
import {render,fireEvent,screen} from '@testing-library/react'
import {Workbook} from 'exceljs'
import {seed} from './workspace-data'
import {Intake} from './Intake'
import {splitUnusedAssessment} from './curriculum'

it('checks a mixed sample from the regular upload field without producing publishable rows',async()=>{
 const db=seed()
 db.students=[{id:'A',name:'One',grade:'3',section:'A'},{id:'B',name:'Two',grade:'4',section:'B'}]
 const wb=new Workbook()
 for(const s of db.students){
  const sheet=wb.addWorksheet('SAMPLE - '+s.grade)
  const junior=s.grade==='3'
  sheet.addRow(['Admission No','EMIS','Student name','Class','Section','Tamil','English','Maths',...junior?['EVS']:['Science','Social']])
  sheet.addRow([s.id,'',s.name,s.grade,s.section,45,78,85,...junior?[88]:[76,91]])
 }
 const bytes=await wb.xlsx.writeBuffer()
 const save=vi.fn(),marks=vi.fn()
 render(<Intake db={db} exam={db.exams[0]} lang="en" setDb={save} onMarks={marks}/>)
 fireEvent.change(screen.getByLabelText('Choose Excel file'),{target:{files:[{size:bytes.byteLength,arrayBuffer:async()=>bytes}]}})
 expect(await screen.findByText(/2 classes · 2 valid sample rows · Nothing saved/)).toBeVisible()
 expect(save).not.toHaveBeenCalled()
 expect(marks.mock.calls.every(([rows])=>rows.length===0)).toBe(true)
})
it('splits only an unused all-class assessment and preserves other exams',()=>{
 const db=seed()
 const source=db.exams[0]
 expect(()=>splitUnusedAssessment(db,source.id)).toThrow()
 db.results=[]
 const next=splitUnusedAssessment(db,source.id)
 expect(next.exams.filter(e=>e.grade!=='all')).toHaveLength(10)
 expect(next.exams.find(e=>e.grade==='3')?.subjects.map(s=>s.id)).toEqual(['tamil','english','maths','evs'])
 expect(next.exams.find(e=>e.grade==='4')?.subjects).toEqual(source.subjects)
 expect(next.exams).toContain(db.exams[1])
})
