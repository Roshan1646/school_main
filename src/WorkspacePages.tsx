import {examKey,familyName} from './bulk'
import {BulkImport} from './BulkImport'
import {SampleAnalytics} from './SampleAnalytics'
import {type SampleReport,PracticeUpload,subjectsFor,canSplit,splitUnusedAssessment} from './curriculum'
import {ContactDirectory} from './ContactDirectory'
import {FamilyLogin} from './FamilyLogin'
import {studentEdit} from './admin-edit'
import {Intake} from './Intake'
import {archive,restore,applyStudents,admission,displayId} from './roster'
import { useState, type FormEvent, type Dispatch, type SetStateAction } from 'react'
import {live} from './online'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { type Language, type Translation } from './locales'
import { type Workspace, type Student, type Guardian, type Exam, type Preview, type Mark, calculatePercentage, demoGuardianId, validateRows, saveDraft, publishBatch, visibleResults } from './workspace-data'
export type LoginReceipt={login:string;password:string;code?:string}
export type PageProps = { preview?:SampleReport; onPreview?:(report?:SampleReport)=>void; printCodes?:(tickets:string[])=>Promise<{ticket:string;code:string}[]>; revealCode?:(ticket:string)=>Promise<string>; createFamily?:(name:string,children:string[],phone?:string,mode?:'direct')=>Promise<LoginReceipt>; db: Workspace; setDb: Dispatch<SetStateAction<Workspace>>; lang: Language; t: Translation }
export const local = (lang:Language, en:string, ta:string) => lang==='ta'?ta:en
export const examName = (e:Exam,t:Translation) => e.id==='unit'?t.unit:e.id==='quarterly'?t.quarterly:e.id==='half'?t.half:e.name
export const subjectName = (s:{id:string;name:string},t:Translation) => ['tamil','english','maths','evs','science','social'].includes(s.id)?t[s.id as 'maths']:s.name
export const markText = (mark:Mark|undefined,max:number) => mark===null||mark===undefined?'—':mark==='AB'?'AB':mark+'/'+max
export function PortalNav({role,lang,t}:{role:'admin'|'parent';lang:Language;t:Translation}){
  const l=(e:string,a:string)=>local(lang,e,a)
  const links=role==='admin'?[
    ['',t.overview,'◫'],['students',l('Students','மாணவர்கள்'),'◎'],['parents',l('Parents & links','பெற்றோர் இணைப்பு'),'♧'],['setup',l('School setup','பள்ளி அமைப்பு'),'⚙'],['assessments',l('Assessments','தேர்வுகள்'),'▤'],['imports',l('Import & publish','பதிவேற்றம்'),'⇧'],['analytics',l('Reports & analytics','அறிக்கைகள்'),'↗']
  ]:[['',t.progress,'◫'],['reports',l('Report cards','மதிப்பெண் அட்டை'),'▤'],['notifications',l('Notifications','அறிவிப்புகள்'),'◉'],['profile',l('My children','என் குழந்தைகள்'),'◎']]
  return <aside className="portal-sidebar"><div className="side-school"><span className="avatar">S</span><div><b>{t.brand}</b><small>{role==='admin'?t.admin:t.parent}</small></div></div><nav aria-label={l('Workspace navigation','பயன்பாட்டு வழிசெலுத்தல்')}>{links.map(([path,label,icon])=><NavLink key={path} end={!path} to={'/'+role+(path?'/'+path:'')} className={({isActive})=>'side-link'+(isActive?' active':'')}><span aria-hidden="true">{icon}</span>{label}</NavLink>)}</nav><div className="side-note">{t.demo}</div></aside>
}
function PageHeading({title,subtitle,action}:{title:string;subtitle:string;action?:React.ReactNode}){return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>}
function Empty({text}:{text:string}){return <div className="empty-state">{text}</div>}
function Notice({message}:{message:string}){return message?<p className="form-notice" role="status">{message}</p>:null}
function CardForm({title,onCancel,children,onSubmit,save,cancel}:{title:string;onCancel:()=>void;children:React.ReactNode;onSubmit:(e:FormEvent)=>void;save:string;cancel:string}){return <section className="panel editor-panel"><h2>{title}</h2><form onSubmit={onSubmit}><div className="field-grid">{children}</div><div className="form-actions"><button className="secondary-button" type="button" onClick={onCancel}>{cancel}</button><button className="primary-button" type="submit">{save}</button></div></form></section>}
export function StudentsPage({db,setDb,lang,t}:PageProps){
  const l=(e:string,a:string)=>local(lang,e,a)
  const [search,setSearch]=useState(''),[grade,setGrade]=useState('all'),[editing,setEditing]=useState<Student|null>(null),[original,setOriginal]=useState<string|null>(null),[notice,setNotice]=useState('')
  const rows=db.students.filter(s=>(grade==='all'||s.grade===grade)&&(s.name+' '+admission(s)+' '+(s.emis??'')).toLowerCase().includes(search.toLowerCase()))
  function save(e:FormEvent){
    e.preventDefault()
    if(!editing)return
    let student:Student
    try{student=studentEdit(db,editing)}catch{
      setNotice(l('Use a name, class, section and at least one unique identifier. Check archived students too.','பெயர், வகுப்பு, பிரிவு மற்றும் தனித்துவமான அடையாள எண்ணை உள்ளிடவும்.'));return
    }
    const old=db.students.find(s=>s.id===original)
    if(old&&(admission(old)!==admission(student)||(old.emis??'')!==student.emis)&&
      !window.confirm(old.name+' · '+l('Change identifiers? Linked parents, drafts and published marks will stay with this student.','அடையாள எண்களை மாற்றவா? பெற்றோர் இணைப்புகளும் மதிப்பெண்களும் தொடரும்.')))return
    setDb(d=>applyStudents(d,[student]));setSearch('');setGrade('all')
    setEditing(null);setNotice(l('Student saved.','மாணவர் சேமிக்கப்பட்டார்.'))
  }
  return <><PageHeading title={l('Students','மாணவர்கள்')} subtitle={l('Maintain student records and class allocation.','மாணவர் பதிவுகள் மற்றும் வகுப்புகளை நிர்வகிக்கவும்.')} action={<button className="primary-button" onClick={()=>{setOriginal(null);setEditing({id:'',name:'',grade:db.school.grades[0],section:'A'});setNotice('')}}><span aria-hidden="true">+</span> {l('Add student','மாணவரை சேர்')}</button>}/><Notice message={notice}/>
    {editing&&<CardForm title={original?l('Edit student','மாணவரை திருத்து'):l('New student','புதிய மாணவர்')} onCancel={()=>setEditing(null)} onSubmit={save} save={l('Save student','சேமி')} cancel={l('Cancel','ரத்து')}><div><label>{l('Admission No','சேர்க்கை எண்')}<input aria-label={l('Student ID','சேர்க்கை எண்')} placeholder={l('Admission No','சேர்க்கை எண்')} value={admission(editing)} onChange={e=>setEditing({...editing,admission:e.target.value})}/></label></div><div><label>EMIS<input inputMode="numeric" value={editing.emis??''} onChange={e=>setEditing({...editing,emis:e.target.value})}/></label></div><div><label>{l('Student name','மாணவர் பெயர்')}<input value={editing.name} required onChange={e=>setEditing({...editing,name:e.target.value})}/></label></div><div><label>{t.classLabel}<select value={editing.grade} onChange={e=>setEditing({...editing,grade:e.target.value})}>{db.school.grades.map(g=><option key={g}>{g}</option>)}</select></label></div><div><label>{l('Section','பிரிவு')}<input required value={editing.section} onChange={e=>setEditing({...editing,section:e.target.value})}/></label></div></CardForm>}
    {!editing&&<Intake {...{db,setDb,lang}}/>}
    {!!db.archived?.length&&<details className="panel"><summary>{l('Archived students','நீக்கப்பட்ட மாணவர்கள்')} ({db.archived.length})</summary>
    {db.archived.map(({student:s})=><p key={s.id}>{s.name} · {displayId(s)} <button className="text-button" onClick={()=>{setDb(d=>restore(d,s.id));setNotice(l('Restored. Verify parent links again.','மீட்டமைக்கப்பட்டது. பெற்றோர் இணைப்பை சரிபார்க்கவும்.'))}}>{l('Restore','மீட்டமை')}</button></p>)}</details>}
    <section className="panel"><div className="filter-row"><label>{l('Search students','மாணவர் தேடல்')}<input placeholder={l('Name, admission or EMIS','பெயர் அல்லது அடையாளம்')} value={search} onChange={e=>setSearch(e.target.value)}/></label><label>{t.classFilter}<select value={grade} onChange={e=>setGrade(e.target.value)}><option value="all">{t.allClasses}</option>{db.school.grades.map(g=><option key={g} value={g}>{t.classLabel} {g}</option>)}</select></label></div><div className="table-scroll"><table><thead><tr><th>{l('Admission No','சேர்க்கை எண்')}</th><th>EMIS</th><th>{l('Student name','மாணவர் பெயர்')}</th><th>{t.classLabel}</th><th>{l('Section','பிரிவு')}</th><th>{l('Actions','செயல்கள்')}</th></tr></thead><tbody>{rows.map(s=><tr key={s.id}><td>{admission(s)||"—"}</td><td>{s.emis||"—"}</td><td><div className="table-person"><span className="avatar">{s.name.slice(-1)}</span><b>{s.name}</b></div></td><td>{s.grade}</td><td>{s.section}</td><td><button className="text-button" onClick={()=>{setOriginal(s.id);setEditing({...s});setNotice('');requestAnimationFrame(()=>document.querySelector(".editor-panel")?.scrollIntoView?.({block:"center"}))}}>{l('Edit','திருத்து')}</button>
    <button className="text-button danger-action" onClick={()=>{
    if(window.confirm(s.name+' · '+l('Archive student? Parent links and pending draft rows will be removed. Published history can be restored.','மாணவரை நீக்கவா? பெற்றோர் இணைப்பும் வரைவுகளும் நீக்கப்படும். வெளியிட்ட பதிவுகளை மீட்கலாம்.'))){
     setEditing(null);setDb(d=>archive(d,s.id))
    }}}>{l('Delete','நீக்கு')}</button></td></tr>)}</tbody></table></div>{!rows.length&&<Empty text={l('No matching students.','மாணவர்கள் இல்லை.')}/>}</section></>
}
export function ParentsPage({db,setDb,lang,t,createFamily,printCodes,revealCode}:PageProps){
  const l=(e:string,a:string)=>local(lang,e,a)
  const [editing,setEditing]=useState<Guardian|null>(null),[original,setOriginal]=useState<string|null>(null),[notice,setNotice]=useState('')
  function save(e:FormEvent){e.preventDefault();if(!editing)return;const id=editing.id.trim(),name=editing.name.trim();if(live&&!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)){setNotice(l('Use the verified parent account UUID from Supabase Auth.','பெற்றோர் கணக்கின் UUID ஐ உள்ளிடவும்.'));return}if(!id||!name||db.guardians.some(g=>g.id===id&&g.id!==original)){setNotice(l('Enter a unique guardian ID and name.','தனித்துவமான அடையாளம் மற்றும் பெயரை உள்ளிடவும்.'));return}if(live&&editing.children.some(c=>!db.guardians.find(g=>g.id===original)?.children.includes(c))&&!window.confirm(l('Have you verified this account and permission for each selected child?','கணக்கையும் தேர்ந்தெடுத்த குழந்தைகளுக்கான அனுமதியையும் சரிபார்த்தீர்களா?')))return;setDb(d=>({...d,guardians:original?d.guardians.map(g=>g.id===original?{...editing,id,name}:g):[...d.guardians,{...editing,id,name}]}));setEditing(null);setNotice(l('Guardian links saved.','பெற்றோர் இணைப்பு சேமிக்கப்பட்டது.'))}
  return <><PageHeading title={l('Parents & links','பெற்றோர் இணைப்பு')} subtitle={l('Link each guardian only to their respective children.','பெற்றோரை அவர்களின் குழந்தைகளுடன் மட்டும் இணைக்கவும்.')} action={<button className="primary-button" onClick={()=>{setOriginal(null);setEditing({id:'',name:'',children:[]});setNotice('')}}><span aria-hidden="true">+</span> {live?l('Link existing account','கணக்கை இணை'):l('Add parent','பெற்றோரை சேர்')}</button>}/><Notice message={notice}/>{!editing&&(db.contacts?<ContactDirectory {...{db,lang,setDb,createFamily,printCodes,revealCode}}/>:<FamilyLogin {...{db,lang,createFamily}}/>)}{editing&&<CardForm title={l('Guardian access','பெற்றோர் அணுகல்')} onCancel={()=>setEditing(null)} onSubmit={save} save={l('Save links','இணைப்பை சேமி')} cancel={l('Cancel','ரத்து')}><label>{live?l('Verified parent Auth UUID','பெற்றோர் கணக்கு UUID'):l('Guardian ID','பெற்றோர் அடையாளம்')}<input required disabled={!!original} value={editing.id} onChange={e=>setEditing({...editing,id:e.target.value})}/></label><label>{l('Guardian name','பெற்றோர் பெயர்')}<input required value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label><fieldset className="checklist-field"><legend>{l('Linked children','இணைக்கப்பட்ட குழந்தைகள்')}</legend>{db.students.map(s=><label className="check-row" key={s.id}><input type="checkbox" checked={editing.children.includes(s.id)} onChange={e=>setEditing({...editing,children:e.target.checked?[...editing.children,s.id]:editing.children.filter(id=>id!==s.id)})}/>{s.name} · {t.classLabel} {s.grade} {s.section} · {displayId(s)}</label>)}</fieldset></CardForm>}
  <div className="record-grid">{db.guardians.map(g=><article className="panel record-card" key={g.id}><div className="record-head"><span className="avatar large">{g.name.charAt(0)}</span><div><h2>{g.name}</h2><p>{g.login??g.id}</p></div></div><div className="linked-children">{g.children.map(id=><span className="tag" key={id}>{db.students.find(s=>s.id===id)?.name??id}</span>)}{!g.children.length&&<p>{l('No linked children','குழந்தைகள் இணைக்கப்படவில்லை')}</p>}</div><button className="secondary-button" onClick={()=>{setOriginal(g.id);setEditing({...g,children:[...g.children]})}}>{l('Manage links','இணைப்புகளை நிர்வகி')}</button></article>)}</div></>
}
export function SetupPage({db,setDb,lang,t}:PageProps){
  const l=(e:string,a:string)=>local(lang,e,a)
  const [mobile,setMobile]=useState(db.adminMobile||'')
  const [name,setName]=useState(db.school.name),[year,setYear]=useState(db.school.year),[notice,setNotice]=useState('')
  function save(e:FormEvent){e.preventDefault();if(!name.trim()||!year.trim())return;setDb(d=>({...d,adminMobile:mobile,school:{...d.school,name:name.trim(),year:year.trim()}}));setNotice(l('School settings saved.','பள்ளி அமைப்பு சேமிக்கப்பட்டது.'))}
  return <><PageHeading title={l('School setup','பள்ளி அமைப்பு')} subtitle={l('Configure the academic year, classes and subject maxima.','கல்வியாண்டு, வகுப்புகள் மற்றும் பாட மதிப்பெண்களை அமைக்கவும்.')}/><Notice message={notice}/><section className="panel"><h2>{l('School profile','பள்ளி விவரம்')}</h2><form className="edit-form" onSubmit={save}><div className="field-grid">{live&&<label>{l('Admin mobile (same password as email)','நிர்வாகி கைபேசி எண் (அதே கடவுச்சொல்)')}<input type="tel" pattern="[6-9][0-9]{9}" maxLength={10} value={mobile} onChange={e=>setMobile(e.target.value)}/></label>}<label>{l('School name','பள்ளி பெயர்')}<input required value={name} onChange={e=>setName(e.target.value)}/></label><label>{l('Academic year','கல்வியாண்டு')}<input required value={year} onChange={e=>setYear(e.target.value)}/></label></div><button className="primary-button">{l('Save settings','சேமி')}</button></form></section><section className="panel"><h2>{l('Classes','வகுப்புகள்')}</h2><div className="class-grid">{db.school.grades.map(g=><div key={g}><span>{t.classLabel}</span><strong>{g}</strong><small>{db.students.filter(s=>s.grade===g).length} {l('students','மாணவர்கள்')}</small></div>)}</div></section><section className="panel"><h2>{l('Subjects & maximum marks','பாடங்கள் மற்றும் அதிகபட்ச மதிப்பெண்கள்')}</h2><div className="table-scroll"><table><thead><tr><th>{l('Subject','பாடம்')}</th><th>{l('Maximum','அதிகபட்சம்')}</th></tr></thead><tbody>{subjectsFor(db.school,'all').map(s=><tr key={s.id}><td>{subjectName(s,t)}</td><td>{s.max}</td></tr>)}</tbody></table></div><p>{l('LKG–3 · Tamil, English, Maths, EVS','LKG–3 · தமிழ், ஆங்கிலம், கணிதம், சுற்றுச்சூழல் அறிவியல்')}</p><p>{l('4–8 · Tamil, English, Maths, Science, Social Science','4–8 · தமிழ், ஆங்கிலம், கணிதம், அறிவியல், சமூக அறிவியல்')}</p></section></>
}
export function AssessmentsPage({db,setDb,lang,t}:PageProps){
  const l=(e:string,a:string)=>local(lang,e,a)
  const [add,setAdd]=useState(false),[name,setName]=useState(''),[date,setDate]=useState(''),[grade,setGrade]=useState('all'),[notice,setNotice]=useState('')
  const [maxima,setMaxima]=useState<Record<string,string>>({})
  const offered=subjectsFor(db.school,grade)
  function save(e:FormEvent){
   e.preventDefault()
   const trimmed=name.trim()
   const classes=grade==='all'?db.school.grades:[grade]
   const exams=classes.map(g=>({id:crypto.randomUUID(),name:grade==='all'?trimmed+' · '+g:trimmed,date,grade:g,
     subjects:subjectsFor(db.school,g).map(s=>({...s,max:Number(maxima[s.id]??s.max)}))}))
   if(!trimmed||!date||exams.some(ex=>ex.subjects.some(s=>!Number.isFinite(s.max)||s.max<=0))){
    setNotice(l('Enter valid assessment details.','சரியான தேர்வு விவரங்களை உள்ளிடவும்.'));return
   }
   setDb(d=>({...d,exams:[...d.exams,...exams]}))
   setAdd(false);setName('');setNotice(l('Assessments created','உருவாக்கிய தேர்வுகள்')+' · '+exams.length)
  }
  return <><PageHeading title={l('Assessments','தேர்வுகள்')} subtitle={l('Create examinations and set subject-specific maximum scores.','தேர்வுகளை உருவாக்கி பாட மதிப்பெண்களை அமைக்கவும்.')} action={<button className="primary-button" onClick={()=>{setAdd(true);setMaxima({})}}><span aria-hidden="true">+</span> {l('Create assessment','தேர்வை உருவாக்கு')}</button>}/><Notice message={notice}/>{add&&<CardForm title={l('New assessment','புதிய தேர்வு')} onCancel={()=>setAdd(false)} onSubmit={save} save={l('Create','உருவாக்கு')} cancel={l('Cancel','ரத்து')}><label>{l('Assessment name','தேர்வு பெயர்')}<input value={name} onChange={e=>setName(e.target.value)} required/></label><label>{l('Assessment date','தேர்வு தேதி')}<input type="date" value={date} required onChange={e=>setDate(e.target.value)}/></label><label>{t.classLabel}<select value={grade} onChange={e=>setGrade(e.target.value)}><option value="all">{t.allClasses}</option>{db.school.grades.map(g=><option key={g}>{g}</option>)}</select></label> {grade==='all'&&<p>{l('Creates one assessment per class. LKG–3 use EVS. Classes 4–8 use Science and Social Science.','ஒவ்வொரு வகுப்புக்கும் தனித் தேர்வு. LKG–3 சுற்றுச்சூழல் அறிவியல். 4–8 அறிவியல் மற்றும் சமூக அறிவியல்.')}</p>}{offered.map(s=><label key={s.id}>{subjectName(s,t)} · {l('Max','அதிகபட்சம்')}<input type="number" min="1" required value={maxima[s.id]??s.max} onChange={e=>setMaxima({...maxima,[s.id]:e.target.value})}/></label>)}</CardForm>}<div className="record-grid">{db.exams.map(e=><article className="panel record-card" key={e.id}><span className="status-pill">{db.results.some(r=>r.examId===e.id)?t.publishedLabel:l('Not published','வெளியிடப்படவில்லை')}</span><h2>{examName(e,t)}</h2><p>{e.date} · {e.grade==='all'?t.allClasses:t.classLabel+' '+e.grade}</p><div className="tag-list">{e.subjects.map(s=><span className="tag" key={s.id}>{subjectName(s,t)} / {s.max}</span>)}</div><Link className="secondary-button" to="/admin/imports" state={{examId:e.id}}>{l('Import marks','மதிப்பெண்களை பதிவேற்று')} →</Link></article>)}</div></>
}
export function ImportsPage({db,setDb,lang,t,initialExam,preview,onPreview}:PageProps&{initialExam?:string}){
  const l=(e:string,a:string)=>local(lang,e,a)
  const groups=new Map<string,Exam[]>()
  for(const e of db.exams){
   if(e.grade==='all')continue
   const id='bulk:'+examKey(e)
   groups.set(id,[...groups.get(id)??[],e])
  }
  for(const [id,group] of groups){
   if(group.length<2||new Set(group.map(e=>e.grade)).size!==group.length)groups.delete(id)
   else group.sort((a,b)=>db.school.grades.indexOf(a.grade)-db.school.grades.indexOf(b.grade))
  }
  const [examId,setExamId]=useState(()=>{
   if(initialExam&&db.exams.some(e=>e.id===initialExam))return initialExam
   const last=db.exams.at(-1)
   return last&&groups.has('bulk:'+examKey(last))?'bulk:'+examKey(last):last?.id??''
  })
  const [rows,setRows]=useState<Preview[]|null>(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState<string|null>(null)
  const exam=db.exams.find(e=>e.id===examId),valid=rows?.filter(r=>!r.errors.length).length??0
  const bulk=groups.get(examId)
  const groupId=bulk?examId:exam?'bulk:'+examKey(exam):''
  const siblings=groups.get(groupId)
  function chooseExam(id:string){
   setConfirm(null);setExamId(id);setRows(null);setNotice('')
  }
  const classPicker=siblings?<label>{l('Import class','பதிவேற்ற வகுப்பு')}
   <select value={bulk?'all':exam?.grade} onChange={e=>{
    const target=siblings.find(x=>x.grade===e.target.value)
    chooseExam(target?.id??groupId)
   }}>
    <option value="all">{t.allClasses}</option>
    {siblings.map(e=><option key={e.id} value={e.grade}>{e.grade}</option>)}
   </select>
  </label>:undefined
  function split(){
   if(!exam||!canSplit(db,exam.id)||!window.confirm(l('Replace this unused assessment with one per class? Existing subjects keep their maximums. EVS defaults to 100.','இந்தப் பயன்படுத்தாத தேர்வை வகுப்பு வாரியாகப் பிரிக்கவா? சுற்றுச்சூழல் அறிவியல் 100 மதிப்பெண்கள்.')))return
   const next=splitUnusedAssessment(db,exam.id)
   const first=next.exams[db.exams.indexOf(exam)]
   setDb(next);chooseExam(next.school.grades.length>1?'bulk:'+examKey(first):first.id)
  }
  function sample(bad=false){if(!exam)return;const sampleStudents=db.students.filter(s=>exam.grade==='all'||s.grade===exam.grade);setRows(validateRows(db,examId,sampleStudents.slice(0,2).map((s,i)=>[s.id,...exam.subjects.map((sub,j)=>bad&&i===0&&j===0?sub.max+1:Math.min(sub.max,Math.round(sub.max*(.8+i*.05+j*.02))))])));setNotice('')}
  return <><PageHeading title={l('Import & publish','பதிவேற்றம் மற்றும் வெளியீடு')} subtitle={l('Upload an Excel workbook, review errors, save a draft and publish.','எக்செல் கோப்பை பதிவேற்றி, சரிபார்த்து, வரைவு சேமித்து வெளியிடவும்.')}/><Notice message={notice}/><section className="panel import-panel"><h2>{l('Import marks','மதிப்பெண் பதிவேற்றம்')}</h2><div className="steps-strip">{[l('Choose assessment','தேர்வை தேர்ந்தெடு'),l('Validate file','கோப்பை சரிபார்'),l('Save draft','வரைவு சேமி'),l('Publish','வெளியிடு')].map((s,i)=><div key={s} className={i===0||i===1&&rows?'current':''}><span>{i+1}</span>{s}</div>)}</div><label>{t.assessmentFilter}<select disabled={busy} value={examId} onChange={e=>chooseExam(e.target.value)}>
    {[...groups].map(([id,g])=><option key={id} value={id}>{familyName(g[0])} · {t.allClasses} ({g.length}) · {g[0].date}</option>)}
    {db.exams.map(e=><option key={e.id} value={e.id}>{examName(e,t)}</option>)}
  </select></label>
  {bulk&&<BulkImport key={examId} selected={bulk} {...{db,setDb,lang,t,preview,onPreview,classPicker}}/>}
 {exam&&canSplit(db,exam.id)&&!rows&&<div className="panel">
   <p>{l('For real marks, separate LKG–3 (EVS) from Classes 4–8 (Science and Social Science). No split is needed to test the sample.','உண்மை மதிப்பெண்களுக்கு வகுப்பு வாரியாகப் பிரிக்கவும். மாதிரிச் சோதனைக்கு இது தேவையில்லை.')}</p>
   <button type="button" className="secondary-button" onClick={split}>{l('Split assessment by class','வகுப்பு வாரியாகப் பிரி')}</button>
  </div>}{exam&&<><Intake key={exam.id+":"+db.batches.length} {...{db,setDb,lang,exam,onPreview,classPicker}} onMarks={r=>{setRows(r.length?r:null);setConfirm(null);setNotice('')}}/><div className="action-row">{!live&&<><button disabled={busy} className="secondary-button" onClick={()=>sample()}>{l('Load valid sample','மாதிரி தரவை காட்டு')}</button><button disabled={busy} className="text-button" onClick={()=>sample(true)}>{l('Try error sample','பிழை மாதிரி')}</button></>}</div></>}</section>
  {!exam&&!bulk&&<Link className="secondary-button" to="/admin/assessments">{l('Create an assessment first','முதலில் தேர்வை உருவாக்கவும்')}</Link>}{rows&&exam&&<section className="panel"><div className="panel-heading"><div><h2>{l('Validation preview','சரிபார்ப்பு முன்னோட்டம்')}</h2><p>{valid} {l('valid','சரி')} · {rows.length-valid} {l('errors','பிழைகள்')}</p></div><button className="primary-button" disabled={!rows.length||valid!==rows.length} onClick={()=>{setDb(d=>saveDraft(d,examId,rows));setRows(null);setNotice(l('Draft saved. Publish when ready.','வரைவு சேமிக்கப்பட்டது. தயாரானதும் வெளியிடவும்.'))}}>{l('Save draft','வரைவு சேமி')}</button></div><div className="table-scroll"><table><thead><tr><th>ID</th>{exam.subjects.map(s=><th key={s.id}>{subjectName(s,t)}</th>)}<th>{t.status}</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}><td>{db.students.find(s=>s.id===r.studentId)?.name} · {displayId(db.students.find(s=>s.id===r.studentId)!)}</td>{exam.subjects.map(s=><td key={s.id}>{(()=>{const prev=db.results.find(x=>x.studentId===r.studentId&&x.examId===exam.id)?.marks[s.id];return prev!=null&&prev!==r.marks[s.id]?<del>{markText(prev,s.max)} </del>:null})()}{markText(r.marks[s.id],s.max)}</td>)}<td className={r.errors.length?'error-text':'positive'}>{r.errors.join('; ')||l('Valid','சரி')}</td></tr>)}</tbody></table></div>{!rows.length&&<Empty text={l('No data rows.','தரவு இல்லை.')}/>}</section>}
  <section className="panel"><h2>{l('Import history','பதிவேற்ற வரலாறு')}</h2>{confirm&&<p className="safe-note">{l('Publishing replaces any existing result for the same assessment and student.','வெளியீடு அதே தேர்வு மற்றும் மாணவரின் முந்தைய முடிவை மாற்றும்.')}</p>}{db.batches.length?<div className="table-scroll"><table><thead><tr><th>{l('Batch','தொகுதி')}</th><th>{t.assessmentFilter}</th><th>{l('Rows','வரிசைகள்')}</th><th>{t.status}</th><th>{l('Action','செயல்')}</th></tr></thead><tbody>{db.batches.map(b=><tr key={b.id}><td>{b.id}</td><td>{examName(db.exams.find(e=>e.id===b.examId)!,t)}</td><td>{b.rows.length}</td><td><span className={b.status==='published'?'status-pill':'draft-pill'}>{b.status==='published'?t.publishedLabel:!b.rows.length?l('Superseded','மாற்றப்பட்டது'):l('Draft','வரைவு')}</span></td><td>{b.status==='draft'&&b.rows.length>0&&(confirm===b.id?<div className="action-row"><button className="primary-button" onClick={()=>{setDb(d=>publishBatch(d,b.id));setConfirm(null);setNotice(l('Results published to linked parents.','மதிப்பெண்கள் பெற்றோருக்கு வெளியிடப்பட்டன.'))}}>{l('Confirm publish','வெளியீட்டை உறுதி செய்')}</button><button className="text-button" onClick={()=>setConfirm(null)}>{l('Cancel','ரத்து')}</button></div>:<button className="secondary-button" onClick={()=>setConfirm(b.id)}>{l('Publish','வெளியிடு')}</button>)}</td></tr>)}</tbody></table></div>:<Empty text={l('No imports yet.','பதிவேற்றங்கள் இல்லை.')}/>}</section></>
}
export function AnalyticsPage({db,lang,t,preview,onPreview}:PageProps){
 const l=(e:string,a:string)=>local(lang,e,a),[grade,setGrade]=useState('all'),[examId,setExamId]=useState(db.exams.filter(e=>db.results.some(r=>r.examId===e.id)).at(-1)?.id??db.exams.at(-1)?.id??'')
 const [published,showPublished]=useState(false)
 const exam=db.exams.find(e=>e.id===examId),rows=db.results.filter(r=>r.examId===examId&&db.students.some(s=>s.id===r.studentId&&(grade==='all'||s.grade===grade)))
 const values=exam?rows.map(r=>calculatePercentage(r.marks,exam.subjects)).filter((n):n is number=>n!==null):[]
 return <><PageHeading title={l('Reports & analytics','அறிக்கைகள்')} subtitle={l('Review published results or preview a sample workbook privately.','வெளியிட்ட முடிவுகள் அல்லது மாதிரி மதிப்பெண்களைப் பாருங்கள்.')}/>
 {preview&&<div className="family-tabs">
  <button aria-pressed={!published} onClick={()=>showPublished(false)}>{l('Sample preview','மாதிரி முன்னோட்டம்')}</button>
  <button aria-pressed={published} onClick={()=>showPublished(true)}>{l('Published results','வெளியிட்ட முடிவுகள்')}</button>
  <button onClick={()=>{onPreview?.(undefined);showPublished(false)}}>{l('Clear preview','முன்னோட்டத்தை நீக்கு')}</button>
 </div>}
 {preview&&!published?<SampleAnalytics report={preview} lang={lang} t={t}/>:!db.results.length?<section className="panel"><h2>{l('No results published yet','முடிவுகள் இன்னும் வெளியிடப்படவில்லை')}</h2>
 <p>{l('A test upload checks your file without publishing. Choose the workbook below to see its scores here.','சோதனையில் முடிவுகள் வெளியிடப்படாது. முன்னோட்டத்திற்குக் கீழே கோப்பைத் தேர்வு செய்யவும்.')}</p>
 <Link to="/admin/imports">{l('Import real marks','உண்மை மதிப்பெண்களைப் பதிவேற்று')} →</Link></section>:<><section className="panel"><div className="filter-row"><label>{t.assessmentFilter}<select value={examId} onChange={e=>setExamId(e.target.value)}>{db.exams.map(e=><option key={e.id} value={e.id}>{examName(e,t)}</option>)}</select></label><label>{t.classFilter}<select value={grade} onChange={e=>setGrade(e.target.value)}><option value="all">{t.allClasses}</option>{db.school.grades.map(g=><option key={g} value={g}>{t.classLabel} {g}</option>)}</select></label></div><div className="metric-grid compact"><div className="metric featured"><div><p>{t.average}</p><strong>{values.length?(values.reduce((a,b)=>a+b,0)/values.length).toFixed(1)+'%':'—'}</strong></div></div><div className="metric"><p>{l('Published results','வெளியிடப்பட்ட முடிவுகள்')}</p><strong>{rows.length}</strong></div><div className="metric"><p>{l('Incomplete results','முழுமையற்ற முடிவுகள்')}</p><strong>{rows.length-values.length}</strong></div></div></section><section className="panel"><h2>{l('Student performance','மாணவர் செயல்திறன்')}</h2><div className="table-scroll"><table><thead><tr><th>{l('Student','மாணவர்')}</th><th>{t.classLabel}</th>{exam?.subjects.map(s=><th key={s.id}>{subjectName(s,t)}</th>)}<th>{t.overall}</th></tr></thead><tbody>{rows.map(r=>{const s=db.students.find(x=>x.id===r.studentId),n=exam?calculatePercentage(r.marks,exam.subjects):null;return <tr key={r.studentId}><td>{s?.name}</td><td>{s?.grade}</td>{exam?.subjects.map(sub=><td key={sub.id}>{markText(r.marks[sub.id],sub.max)}</td>)}<td>{n===null?'—':n+'%'}</td></tr>})}</tbody></table></div>{!rows.length&&<Empty text={l('No published records.','வெளியிடப்பட்ட பதிவுகள் இல்லை.')}/>}</section></>}
 {!preview&&<PracticeUpload ta={lang==='ta'} students={db.students} onPreview={onPreview}/>} </>
}
export function ReportsPage({db,lang,t,child}:PageProps&{child:string}){
 const l=(e:string,a:string)=>local(lang,e,a),results=visibleResults(db,child)
 const location=useLocation();const [selected,setSelected]=useState((location.state as {examId?:string}|null)?.examId??''),result=results.find(r=>r.examId===selected)??results.at(-1),exam=db.exams.find(e=>e.id===result?.examId)
 return <><PageHeading title={l('Report cards','மதிப்பெண் அட்டைகள்')} subtitle={l('View published report cards for the selected child.','தேர்ந்தெடுத்த குழந்தையின் வெளியிடப்பட்ட மதிப்பெண்களை காணவும்.')}/>{!result||!exam?<Empty text={l('No published report cards yet.','மதிப்பெண் அட்டைகள் இல்லை.')}/>:<section className="panel report-card"><div className="panel-heading"><div><h2>{db.students.find(s=>s.id===child)?.name}</h2><p>{db.school.name} · {db.school.year}</p></div><label>{t.assessmentFilter}<select value={result.examId} onChange={e=>setSelected(e.target.value)}>{results.map(r=><option key={r.examId} value={r.examId}>{examName(db.exams.find(e=>e.id===r.examId)!,t)}</option>)}</select></label></div><div className="report-score"><p>{examName(exam,t)}</p><strong>{calculatePercentage(result.marks,exam.subjects)??'—'}{calculatePercentage(result.marks,exam.subjects)!==null?'%':''}</strong><small>{exam.date}</small></div><div className="table-scroll"><table><thead><tr><th>{l('Subject','பாடம்')}</th><th>{l('Marks','மதிப்பெண்')}</th></tr></thead><tbody>{exam.subjects.map(s=><tr key={s.id}><td>{subjectName(s,t)}</td><td>{markText(result.marks[s.id],s.max)}</td></tr>)}</tbody></table></div><p className="safe-note">{l('AB = absent; — = missing. Incomplete results have no overall percentage.','AB = வரவில்லை; — = இல்லை. முழுமையற்ற முடிவுகளுக்கு சராசரி இல்லை.')}</p><button className="secondary-button" onClick={()=>window.print()}>{l('Print report card','மதிப்பெண் அட்டையை அச்சிடு')}</button></section>}</>
}
export function NotificationsPage({db,lang,t,child}:PageProps&{child:string}){
 const l=(e:string,a:string)=>local(lang,e,a),results=visibleResults(db,child),[read,setRead]=useState<string[]>([])
 return <><PageHeading title={l('Notifications','அறிவிப்புகள்')} subtitle={l('Published assessment updates for your selected child.','உங்கள் குழந்தையின் தேர்வு அறிவிப்புகள்.')}/><section className="panel notification-list">{results.length?results.slice().reverse().map(r=>{const exam=db.exams.find(e=>e.id===r.examId)!;return <article key={r.examId} className="notification-item"><span className="metric-icon lavender">✓</span><div><h2>{examName(exam,t)} · {t.publishedLabel}</h2><p>{exam.date}</p></div><button className="secondary-button" onClick={()=>setRead(a=>a.includes(r.examId)?a.filter(x=>x!==r.examId):[...a,r.examId])}>{read.includes(r.examId)?l('Read','படித்தது'):l('Mark read','படித்ததாக குறி')}</button><Link className="text-button" to="/parent/reports" state={{examId:r.examId}}>{l('View results','முடிவுகளை காண்')} →</Link></article>}):<Empty text={l('No notifications.','அறிவிப்புகள் இல்லை.')}/>}</section></>
}
export function ChildrenPage({db,lang,t,child,setChild}:PageProps&{child:string;setChild:(id:string)=>void}){
 const l=(e:string,a:string)=>local(lang,e,a),ids=db.guardians.find(g=>g.id===(db.viewer??demoGuardianId))?.children??[]
 return <><PageHeading title={l('My children','என் குழந்தைகள்')} subtitle={l('Choose a linked child to view their records.','குழந்தையின் பதிவுகளை காண தேர்வு செய்யவும்.')}/><div className="record-grid">{db.students.filter(s=>ids.includes(s.id)).map(s=><article className="panel record-card" key={s.id}><div className="record-head"><span className="avatar large">{s.name.slice(-1)}</span><div><h2>{s.name}</h2><p>{t.classLabel} {s.grade} · {s.section}</p></div></div><button className={child===s.id?'primary-button':'secondary-button'} onClick={()=>setChild(s.id)}>{child===s.id?l('Selected','தேர்ந்தெடுக்கப்பட்டது'):l('Select child','குழந்தையைத் தேர்ந்தெடு')}</button></article>)}</div>{!ids.length&&<Empty text={l('No children linked yet.','குழந்தைகள் இணைக்கப்படவில்லை.')}/>}</>
}
