import {it,expect,vi} from 'vitest'
import {useState} from 'react'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {Workbook} from 'exceljs'
import {AnalyticsPage} from './WorkspacePages'
import {messages} from './locales'
import {seed} from './workspace-data'
import {practice,type SampleReport} from './curriculum'

it('shows an admin-only mixed-grade sample and can clear it without a save',async()=>{
 const db=seed()
 db.results=[]
 db.students=[{id:'A',name:'Pupil One',grade:'3',section:'A'},{id:'B',name:'Pupil Two',grade:'4',section:'B'}]
 const save=vi.fn()
 const wb=new Workbook()
 for(const s of db.students){
  const sheet=wb.addWorksheet('SAMPLE - '+s.grade)
  const junior=s.grade==='3'
  sheet.addRow(['Admission No','EMIS','Student name','Class','Section','Tamil','English','Maths',...junior?['EVS']:['Science','Social']])
  sheet.addRow([s.id,'',s.name,s.grade,s.section,...junior?[90,90,90,90]:[60,60,60,60,60]])
 }
 const bytes=await wb.xlsx.writeBuffer()
 function View(){
  const [preview,onPreview]=useState<SampleReport>()
  return <AnalyticsPage db={db} lang="en" t={messages.en} setDb={save} preview={preview} onPreview={onPreview}/>
 }
 render(<MemoryRouter><View/></MemoryRouter>)
 fireEvent.change(screen.getByLabelText('Choose sample Excel'),{target:{files:[{size:bytes.byteLength,arrayBuffer:async()=>bytes}]}})
 expect(await screen.findByText('Pupil One')).toBeVisible()
 expect(screen.getByText('Pupil Two')).toBeVisible()
 expect(screen.getByText('75.0%')).toBeVisible()
 fireEvent.change(screen.getByLabelText('Sample class'),{target:{value:'3'}})
 expect(screen.queryByText('Pupil Two')).toBeNull()
 expect(screen.getByText('EVS')).toBeVisible()
 fireEvent.click(screen.getByText('Clear preview'))
 expect(screen.queryByText('Pupil One')).toBeNull()
 expect(db.results).toEqual([])
 expect(save).not.toHaveBeenCalled()
})
it('never previews a partially valid sample',()=>{
 const show=vi.fn()
 practice([[['Class'],['1']]],[],show)
 expect(show).not.toHaveBeenCalled()
})
