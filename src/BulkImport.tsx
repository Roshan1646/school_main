import {useEffect,useRef,useState} from 'react'
import {bulkTemplate,commitBulk,examKey,familyName,readBulk,reportRows,savedSample,type ImportPlan} from './bulk'
import {SampleAnalytics} from './SampleAnalytics'
import type {PageProps} from './WorkspacePages'
import {Link} from 'react-router-dom'

export function BulkImport({db,setDb,lang,t,preview,onPreview,initialExam}:PageProps&{initialExam?:string}){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const exams=db.exams.filter(e=>e.grade!=='all')
 const groups=[...new Map(exams.map(e=>[examKey(e),e])).values()]
 const [key,pick]=useState(()=>{const first=exams.find(e=>e.id===initialExam)??groups.at(-1);return first?examKey(first):''})
 const selected=exams.filter(e=>examKey(e)===(key||examKey(groups[0])))
 const [busy,wait]=useState(false),[plan,review]=useState<ImportPlan>(),[notice,message]=useState('')
 const [view,mode]=useState<'sample'|'draft'|'review'>(preview?'sample':'draft')
 const panel=useRef<HTMLElement>(null)
 const ids=new Set(selected.map(e=>e.id))
 const drafts=db.batches.filter(b=>b.status==='draft'&&ids.has(b.examId)).flatMap(b=>b.rows)
 const draftView=reportRows(db,drafts)
 const report=view==='review'?plan?.report:view==='draft'?draftView:preview
 const matching=plan?.rows.filter(r=>drafts.some(d=>d.examId===r.examId&&d.studentId===r.studentId)).length
 useEffect(()=>{if(preview){mode('sample');review(undefined);message('');panel.current?.scrollIntoView?.({block:'start'})}},[preview])
 async function load(file?:File){
  wait(true);message('');review(undefined)
  try{
   if(!file){
    if(!selected.length)throw Error()
    const bytes=await bulkTemplate(db,selected)
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)]))
    a.download='School-Marks-All-Classes.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
    return
   }
   mode('review')
   if(file.size>5000000)throw Error('Maximum 5 MB')
   const p=await readBulk(db,selected,await file.arrayBuffer())
   if(p.errors.length){message(p.errors.slice(0,8).join(' · '));return}
   if(p.sample){onPreview?.(p.report);mode('sample');return}
   review(p)
  }catch{message(l('Check the Excel workbook (.xlsx up to 5 MB).','எக்செல் கோப்பைச் சரிபார்க்கவும் (5 MB வரை).'))}
  finally{wait(false)}
 }
 return <section className="panel intake bulk-import" ref={panel}>
  <h2>{l('Bulk import marks','மொத்த மதிப்பெண் பதிவேற்றம்')}</h2>
  <p>{l('One workbook, one tab per class. Include all sections. Check the marks below before saving drafts.','ஒரே கோப்பில் வகுப்புக்கு ஒரு தாள். அனைத்துப் பிரிவுகளையும் சேர்க்கலாம். சேமிக்கும் முன் மதிப்பெண்களைச் சரிபார்க்கவும்.')}</p>
  <div className="filter-row">
   {!!groups.length&&<label>{l('Bulk assessment','மொத்தத் தேர்வு')}<select disabled={busy} value={key||examKey(groups[0])} onChange={e=>{pick(e.target.value);review(undefined);message('');mode('draft')}}>
    {groups.map(e=><option key={examKey(e)} value={examKey(e)}>{familyName(e)} · {e.date} · {exams.filter(x=>examKey(x)===examKey(e)).length} {l('classes','வகுப்புகள்')}</option>)}
   </select></label>}
   <label className="upload-label">{busy?'…':l('Bulk import Excel','மொத்த எக்செல் பதிவேற்றம்')}<input type="file" accept=".xlsx" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void load(f)}}/></label>
   {selected.length>0?<button className="secondary-button" disabled={busy} onClick={()=>void load()}>{l('Download bulk template','மொத்த மாதிரி கோப்பு')}</button>:<Link to="/admin/assessments">{l('Create class assessments for real marks','வகுப்புத் தேர்வுகளை உருவாக்கவும்')}</Link>}
  </div>
  {notice&&<p role="alert">{notice}</p>}
  <div className="contact-actions">
   {preview&&view!=='sample'&&<button className="secondary-button" onClick={()=>mode('sample')}>{l('Sample marks','மாதிரி மதிப்பெண்கள்')}</button>}
   {!preview&&!!db.sampleMarks?.length&&<button className="secondary-button" onClick={()=>onPreview?.(savedSample(db))}>{l('Show stored sample','மாதிரியைக் காட்டு')}</button>}
   {drafts.length>0&&<button className="secondary-button" onClick={()=>mode('draft')}>{l('Saved drafts','சேமித்த வரைவுகள்')} ({drafts.length})</button>}
   {plan&&view!=='review'&&<button className="secondary-button" onClick={()=>mode('review')}>{l('Review upload','பதிவேற்றத்தை சரிபார்')}</button>}
   {view==='review'&&plan&&<button className="primary-button" disabled={busy||plan.source!==db} onClick={()=>{
    if(matching&&!window.confirm(l('Replace matching draft rows?','ஏற்கெனவே உள்ள வரைவுகளை மாற்றவா?')))return
    setDb(commitBulk(db,plan));review(undefined);mode('draft')
   }}>{l('Save all drafts','அனைத்து வரைவுகளையும் சேமி')} ({plan.rows.length})</button>}
   {view==='sample'&&preview&&<>
    <Link to="/admin/analytics">{l('View sample report','மாதிரி அறிக்கையைப் பார்')} →</Link>
    <button className="secondary-button" onClick={()=>onPreview?.(undefined)}>{l('Hide sample','மாதிரியை மறை')}</button>
    {!!db.sampleMarks?.length&&<button className="text-button" onClick={()=>{
     if(window.confirm(l('Delete the stored admin sample only?','சேமித்த மாதிரியை நீக்கவா?'))){setDb({...db,sampleMarks:[]});onPreview?.(undefined)}
    }}>{l('Remove stored sample','மாதிரியை நீக்கு')}</button>}
   </>}
  </div>
  {!!report?.length&&<SampleAnalytics key={view} report={report} lang={lang} t={t} mode={view}/>}
 </section>
}
