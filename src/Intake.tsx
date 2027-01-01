import {practice} from './curriculum'
import {markEdit,historyFor,priorDraft} from './admin-edit'
import {useState} from 'react'
import type {PageProps} from './WorkspacePages'
import {type Exam,type Preview,saveDraft} from './workspace-data'
import {applyStudents,admission,displayId,inScope,plan,readWorkbook,readSheets,templateBytes,type Scope} from './roster'

export function Intake({db,setDb,lang,exam,onMarks,onPreview}:Omit<PageProps,'t'>&{exam?:Exam;onMarks?:(r:Preview[])=>void}){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const fixed=exam&&exam.grade!=='all'?exam.grade:''
 const [grade,G]=useState(fixed),[section,S]=useState(''),[busy,B]=useState(false)
 const [testing,T]=useState(false)
 const [review,R]=useState<ReturnType<typeof plan>>(),[msg,M]=useState('')
 const scope={grade,section:section.trim().toUpperCase()}
 const list=db.students.filter(s=>inScope(s,scope))
 function reset(){T(false);R(undefined);M('');onMarks?.([])}
 async function fileAction(file?:File){
  reset();B(true)
  try{
   if(file){
    onPreview?.(undefined)
    if(file.size>5000000)throw Error('Maximum 5 MB')
    const bytes=await file.arrayBuffer()
    const {sheets,sample}=exam?await readWorkbook(bytes):{sheets:await readSheets(bytes),sample:false}
    const demo=sheets.some(sheet=>sheet.slice(1).some(row=>/^TEST-(LKG|UKG|[1-8])-\d+$/i.test(String(row[0]))))
    if(exam&&(sample||demo)){
     T(true)
     const report=practice(sheets,db.students,onPreview)
     M(report.errors.length?report.errors.slice(0,6).join(' · '):l(
      report.classes+' classes · '+report.count+' valid sample rows · Nothing saved',
      report.classes+' வகுப்புகள் · '+report.count+' மாதிரி மாணவர்கள் · சேமிக்கப்படவில்லை'))
     return
    }
    if(exam){
     const evs=sheets.some(sheet=>sheet[0]?.some(h=>String(h).trim().toLowerCase()==='evs'))
     const science=sheets.some(sheet=>sheet[0]?.some(h=>String(h).trim().toLowerCase()==='science'))
     if(evs&&science){
      M(l('This file contains both EVS and Science classes. Use Test Excel upload for a sample. For real marks select a class assessment and upload only that class.','இக்கோப்பில் இரு பாடத்திட்டங்கள் உள்ளன. மாதிரிக்கு எக்செல் சோதனையைப் பயன்படுத்தவும். உண்மை மதிப்பெண்களுக்கு ஒரு வகுப்பை மட்டும் பதிவேற்றவும்.'))
      return
     }
    }
    const p=plan(db,sheets,scope,exam)
    R(p)
    if(!p.errors.length)onMarks?.(p.marks)
    if(exam&&!p.errors.length&&!p.marks.length)M(l('No marks entered.','மதிப்பெண்கள் இல்லை.'))
   }else{
    const data=await templateBytes(db,scope,exam)
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([new Uint8Array(data)]))
    a.download=[exam?'Marks':'Students',grade||'All',scope.section].filter(Boolean).join('-')+'.xlsx'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
   }
  }catch(err){M(l('Check the Excel file. ','கோப்பை சரிபார்க்கவும். ')+(err instanceof Error?err.message:''))}
  finally{B(false)}
 }
 const added=review?.students.filter(s=>!db.students.some(x=>x.id===s.id)).length??0
 return <section className="panel intake">
 <div className="panel-heading"><h2>{exam?l('Upload marks workbook','மதிப்பெண் பதிவேற்றம்'):l('Import students','மாணவர் பதிவேற்றம்')}</h2>
 <span className="status-pill">{!grade?l('Whole school','முழுப் பள்ளி'):grade+(scope.section?' · '+scope.section:'')} · {list.length} {l('enrolled','மாணவர்கள்')}</span></div>
 <div className="filter-row">
 <label>{l('Import class','பதிவேற்ற வகுப்பு')}<select disabled={busy||!!fixed} value={grade} onChange={e=>{G(e.target.value);S('');reset()}}>
 <option value="">{l('All classes','அனைத்து வகுப்புகள்')}</option>{db.school.grades.map(g=><option key={g}>{g}</option>)}</select></label>
 <label>{l('Import section','பதிவேற்றப் பிரிவு')}<input list="room-list" disabled={busy||!grade} placeholder={l('All sections','அனைத்து பிரிவுகள்')} value={section} onChange={e=>{S(e.target.value);reset()}}/></label>
 <datalist id="room-list">{[...new Set(db.students.filter(s=>s.grade===grade).map(s=>s.section))].map(v=><option key={v}>{v}</option>)}</datalist>
 <button disabled={busy} className="secondary-button" onClick={()=>void fileAction()}>{l('Download Excel template','எக்செல் மாதிரியை பதிவிறக்கு')}</button>
 <label className="upload-label">{busy?'…':l('Choose Excel file','எக்செல் தேர்வு')}<input type="file" disabled={busy} accept=".xlsx" onChange={e=>{const f=e.target.files?.[0];if(f)void fileAction(f);e.target.value=''}}/></label>
 </div>
 <p>{l('Use Admission No or EMIS as text. Select a class and optionally a section to fill missing values. All sheets must match the selected assessment. XLSX · 5 MB.','சேர்க்கை எண் அல்லது EMIS எண்ணை உரையாக உள்ளிடவும். வகுப்பு மற்றும் பிரிவை தேர்வு செய்யலாம். அனைத்து தாள்கள் · XLSX · 5 MB.')}</p>
 {exam&&<p>{l('Blank keeps the previous mark. Enter AB for absence.','காலி செல்கள் பழைய மதிப்பெண்ணை மாற்றாது. வரவில்லை எனில் AB.')}</p>}
 {msg&&<p role="status">{msg}</p>}
 {review&&<div className="review">
 {review.errors.length>0?<><b role="alert">{review.errors.length} {l('errors · correct and re-upload','பிழைகள் · திருத்தி பதிவேற்றவும்')}</b>{review.errors.map((x,i)=><p key={i}>{x}</p>)}</>:!exam&&<><b>{added} {l('new','புதியவை')} · {review.students.length-added} {l('updates','திருத்தங்கள்')}</b>
 <div className="table-scroll"><table><thead><tr><th>{l('Current','தற்போது')}</th><th>{l('Proposed','மாற்றம்')}</th><th>EMIS</th></tr></thead>
 <tbody>{review.students.map(s=>{const old=db.students.find(x=>x.id===s.id);return <tr key={s.id}><td>{old?[displayId(old),old.name,old.grade,old.section].join(' · '):'+'}</td><td>{[admission(s),s.name,s.grade,s.section].filter(Boolean).join(' · ')}</td><td>{s.emis}</td></tr>})}</tbody></table></div>
 <button className="primary-button" disabled={!review.students.length} onClick={()=>{
 setDb(d=>applyStudents(d,review.students))
 R(undefined);M(l('Import submitted','பதிவேற்றம் அனுப்பப்பட்டது'))
 }}>{l('Confirm import','உறுதி செய்')}</button></>}
 <button className="text-button" onClick={reset}>{l('Cancel','ரத்து')}</button></div>}
 {exam&&!busy&&!testing&&!review&&<Manual key={JSON.stringify(scope)} {...{db,setDb,lang,exam,scope}}/>}
 </section>
}

function Manual({db,setDb,lang,exam,scope}:Omit<PageProps,'t'>&{exam:Exam;scope:Scope}){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const [id,I]=useState(''),[values,V]=useState<string[]>([]),[error,E]=useState('')
 const [search,Q]=useState('')
 const draft=priorDraft(db,exam,id)
 const current=db.results.find(r=>r.studentId===id&&r.examId===exam.id)
 function select(id:string,published=false){
  const old=(!published&&priorDraft(db,exam,id))||db.results.find(r=>r.studentId===id&&r.examId===exam.id)
  I(id);V(exam.subjects.map(s=>String(old?.marks[s.id]??'')));E('')
 }
 function commit(remove=false,asDraft=false){
  const r=markEdit(db,exam,id,values)
  if(!remove&&(r.errors.length||!values.some(x=>x.trim()))){E(r.errors.join(', ')||l('Enter marks','மதிப்பெண்களை உள்ளிடவும்'));return}
  if(asDraft){setDb(d=>saveDraft(d,exam.id,[r]));select('');return}
  if(!window.confirm(remove?l('Remove this published result from parent reports?','இந்த முடிவை நீக்கவா?'):l('Publish these marks now? Empty fields will clear marks.','மதிப்பெண்களை வெளியிடவா? காலி செல்கள் மதிப்பெண்களை நீக்கும்.')))return
  setDb(d=>({...d,results:[...d.results.filter(x=>x.studentId!==id||x.examId!==exam.id),...remove?[]:[{studentId:id,examId:exam.id,marks:r.marks}]],
   batches:d.batches.map(b=>b.status==='draft'&&b.examId===exam.id?{...b,rows:b.rows.filter(row=>row.studentId!==id)}:b)}))
  select('')
 }
 return <details><summary>{l('Enter, edit or delete marks','மதிப்பெண்களை உள்ளிடு, திருத்து அல்லது நீக்கு')}</summary>
 <label>{l('Find by name, admission or EMIS','பெயர், சேர்க்கை எண் அல்லது EMIS மூலம் தேடு')}<input type="search" value={search} onChange={e=>{Q(e.target.value);select('')}}/></label>
 <label>{l('Student','மாணவர்')}<select value={id} onChange={e=>select(e.target.value)}><option value="">—</option>
 {db.students.filter(s=>(inScope(s,scope)||(exam.grade!=='all'&&!scope.section&&historyFor(db,exam,s.id)))&&[s.name,admission(s),s.emis].join(' ').toLowerCase().includes(search.trim().toLowerCase())).map(s=><option value={s.id} key={s.id}>{s.name} · {s.grade} {s.section} · {displayId(s)}</option>)}</select></label>
  {id&&<>{draft&&<p>{l('Draft loaded first.','வரைவு முதலில் காட்டப்படும்.')} <button className="text-button" onClick={()=>select(id)}>{l('Load draft','வரைவை காட்டு')}</button>{current&&<button className="text-button" onClick={()=>select(id,true)}>{l('Load published marks','வெளியிட்ட மதிப்பெண்கள்')}</button>}</p>}<div className="field-grid">{exam.subjects.map((s,i)=><label key={s.id}>{s.name} / {s.max}<input value={values[i]} onChange={e=>V(values.map((x,j)=>j===i?e.target.value:x))}/></label>)}</div>
 <p>{l('Saving or deleting replaces pending draft rows for this student and assessment.','இந்த மாணவரின் தேர்வு வரைவும் மாற்றப்படும்.')}</p>
 {error&&<p role="alert">{error}</p>}
 <button className="secondary-button" onClick={()=>commit(false,true)}>{l('Save marks as draft','வரைவாகச் சேமி')}</button>
 <button className="primary-button" onClick={()=>commit()}>{l('Save and publish','சேமித்து வெளியிடு')}</button>
 {draft&&<button className="text-button danger-action" onClick={()=>{
  if(window.confirm(l('Discard only this draft row?','இந்த வரைவின் வரியை நீக்கவா?'))){
   setDb(d=>({...d,batches:d.batches.map(b=>b.status==='draft'&&b.examId===exam.id?{...b,rows:b.rows.filter(row=>row.studentId!==id)}:b)}));select('')
  }
 }}>{l('Discard draft row','வரைவு வரியை நீக்கு')}</button>}
 {current&&<button className="text-button danger-action" onClick={()=>commit(true)}>{l('Delete result','முடிவை நீக்கு')}</button>}</>}
 </details>
}
