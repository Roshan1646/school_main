import {firstLogin,activateParent,activationCode,live,configured,connect,save,revoke,read,issueFamily} from './online'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useLocation } from 'react-router-dom'
import { messages, type Language, type Translation } from './locales'
import { assessments, averageFor } from './demo-data'
import { seed, visibleResults, calculatePercentage, demoGuardianId, type Workspace } from './workspace-data'
import { PortalNav, StudentsPage, ParentsPage, SetupPage, AssessmentsPage, ImportsPage, AnalyticsPage, ReportsPage, NotificationsPage, ChildrenPage, local, examName, subjectName, markText, type PageProps } from './WorkspacePages'

type Role = 'parent' | 'admin'
const demoPassword = 'demo-only'
const demoId = (role: Role) => role + '-demo'
const formatScore = (n: number) => Number(n.toFixed(1)).toString()
const delta = (n: number, t: Translation) => (n > 0 ? '+' : '') + formatScore(n) + ' ' + t.percentagePoints

function Mark({ small = false }: { small?: boolean }) {
  return <span className={'brand-mark' + (small ? ' small' : '')} aria-hidden="true"><i/><i/><i/><i/></span>
}

function Login({ role, t, onSignIn }: { role: Role; t: Translation; onSignIn: (role: Role,id:string,password:string) => Promise<void> }) {
  const loginLabel=live && role==='parent' ? (t.parent===messages.ta.parent ? 'கைபேசி எண் அல்லது பயனர் எண்' : 'Mobile number or login ID') : t.loginId
  const [id, setId] = useState('')
  const [code,setCode]=useState(''),[next,setNext]=useState(''),[repeat,confirmNext]=useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const [show, setShow] = useState(false)
  const [busy,setBusy]=useState(false)
  const starting=live&&role==='parent'&&firstLogin(id,password)
  const ta=t.parent===messages.ta.parent
  const clearActivation=()=>{setCode('');setNext('');confirmNext('')}
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!live&&(id.trim() !== demoId(role) || password !== demoPassword)) { setError(true); return }
    setBusy(true);setError(false)
    try{
      if(starting){
        if(next!==repeat)throw Error()
        await activateParent(id,password,code,next)
        clearActivation();setPassword('')
      }
      await onSignIn(role,id,starting?next:password)
    }catch{setError(true)}finally{setBusy(false)}
  }
  return (
    <main className="login-layout">
      <section className="login-visual">
        <div className="login-copy"><div className="demo-pill"><span/>{t.demo}</div>
          <p className="hero-title">{t.hero}</p><p className="hero-description">{t.heroBody}</p>
        </div>
        {!live&&<div className="preview-stack" aria-hidden="true">
          <div className="preview-card">
            <div className="preview-head"><div className="avatar">A</div><div><strong>{t.student}</strong><small>{t.class}</small></div><span className="mini-tag">{t.half}</span></div>
            <div className="preview-chart"><div><small>{t.overall}</small><div className="preview-score">84<span>%</span></div><span className="positive">↗ +8 {t.percentagePoints}</span></div>
              <div className="mini-chart">{assessments.map(a => <div key={a}><b style={{height: averageFor(a) + '%'}}/><small>{t[a]}</small></div>)}</div>
            </div>
            <div className="preview-subject"><span>{t.science}</span><div className="track"><i style={{width:'92%'}}/></div><b>92</b></div>
            <div className="preview-subject"><span>{t.tamil}</span><div className="track"><i style={{width:'90%'}}/></div><b>90</b></div>
          </div>
          <div className="floating-card"><span>↗</span><div><strong>+8 {t.percentagePoints}</strong><small>{t.change}</small></div></div>
        </div>}
      </section>
      <section className="login-card">
        <div className="login-top"><Mark small/><div><b>{t.brand}</b><small>{t.access}</small></div></div>
        <nav aria-label={t.access} className="role-tabs">
          <Link to="/login/parent" aria-current={role === 'parent' ? 'page' : undefined} className={role === 'parent' ? 'active-tab' : 'tab'}>{t.parent}</Link>
          <Link to="/login/admin" aria-current={role === 'admin' ? 'page' : undefined} className={role === 'admin' ? 'active-tab' : 'tab'}>{t.admin}</Link>
        </nav>
        <h1>{role === 'parent' ? t.parentLogin : t.adminLogin}</h1>
        <p className="muted">{role === 'parent' ? t.parentDescription : t.adminDescription}</p>
        <form onSubmit={submit}>
          <div><label htmlFor="login-id">{loginLabel}</label><input id="login-id" value={id} onChange={e => { clearActivation();setId(e.target.value); setError(false) }} autoComplete="off" required placeholder={live?loginLabel:demoId(role)}/></div>
          <div><label htmlFor="password">{t.password}</label><div className="password-field"><input id="password" type={show ? 'text' : 'password'} value={password} onChange={e => { clearActivation();setPassword(e.target.value); setError(false) }} autoComplete="off" required placeholder="••••••••"/><button type="button" onClick={() => setShow(!show)} aria-label={show ? t.hidePassword : t.showPassword} className="password-toggle">{show ? '−' : '◉'}</button></div></div>
          {live&&role==='parent'&&!starting&&<small>{ta?'முதல் முறை உள்நுழைய கைபேசி எண்ணின் முதல் நான்கு இலக்கங்களுடன் school சேர்க்கவும். பள்ளி வழங்கிய தனிக் குறியீடும் தேவை.':'First time? Enter the first four digits of your mobile number followed by school. You’ll also need your private code.'}</small>}
          {starting&&<>
            <div><label htmlFor="first-code">{ta?'பள்ளி வழங்கிய தனிக் குறியீடு':'Private activation code'}</label>
             <input id="first-code" required autoComplete="off" maxLength={24} value={code} onChange={e=>setCode(e.target.value)}/></div>
            <div><label htmlFor="first-new">{ta?'புதிய கடவுச்சொல் (குறைந்தது 10 எழுத்துகள்)':'New password (at least 10 characters)'}</label>
             <input id="first-new" required type="password" autoComplete="new-password" minLength={10} value={next} onChange={e=>setNext(e.target.value)}/></div>
            <div><label htmlFor="first-repeat">{ta?'புதிய கடவுச்சொல்லை மீண்டும் உள்ளிடவும்':'Confirm new password'}</label>
             <input id="first-repeat" required type="password" autoComplete="new-password" value={repeat} onChange={e=>confirmNext(e.target.value)}/></div>
          </>}
          {error && <p role="alert" className="error">{starting?(ta?'குறியீட்டையும் புதிய கடவுச்சொற்களையும் சரிபார்க்கவும். உதவிக்கு பள்ளியைத் தொடர்பு கொள்ளவும்.':'Check your code and matching new passwords. If already activated, sign in with your new password.'):t.error}</p>}
          <button type="submit" disabled={busy||(live&&!configured())} className="primary-button">{starting?(ta?'செயல்படுத்தி உள்நுழைக':'Activate and sign in'):t.signIn}<span aria-hidden="true">→</span></button>
          {!live&&<button type="button" className="secondary-button" onClick={() => { setId(demoId(role)); setPassword(demoPassword); setError(false) }}>{t.fill}</button>}
        </form>
        <p className="safe-note">{live&&!configured()?'School connection pending. Sign-in is disabled.':t.noRealData}</p>
      </section>
    </main>
  )
}

function ParentDashboard({db, child, t, lang}:PageProps&{child:string}) {
  const results=visibleResults(db,child)
  const [assessment,setAssessment]=useState('')
  const [subject,setSubject]=useState<string|null>(null)
  const result=results.find(r=>r.examId===assessment)??results.at(-1)
  const exam=db.exams.find(e=>e.id===result?.examId)
  const student=db.students.find(s=>s.id===child)
  const l=(e:string,a:string)=>local(lang,e,a)
  if(!result||!exam||!student)return <section className="panel empty-state">{l('No published results for this child.','இந்த குழந்தைக்கு வெளியிடப்பட்ட முடிவுகள் இல்லை.')}</section>
  const overall=calculatePercentage(result.marks,exam.subjects)
  const prior=results[results.indexOf(result)-1]
  const previousExam=db.exams.find(e=>e.id===prior?.examId)
  const comparable=previousExam&&previousExam.subjects.length===exam.subjects.length&&exam.subjects.every(s=>previousExam.subjects.some(p=>p.id===s.id))
  const previous=prior&&previousExam&&comparable?calculatePercentage(prior.marks,previousExam.subjects):null
  const scores=exam.subjects.map(s=>({...s,score:typeof result.marks[s.id]==='number'?Number(result.marks[s.id])/s.max*100:null}))
  const ranked=scores.filter(s=>s.score!==null).sort((a,b)=>b.score!-a.score!)
  const strongest=ranked[0],lowest=ranked.at(-1)
  const selected=exam.subjects.find(s=>s.id===subject)
  const previousSubject=previousExam?.subjects.find(s=>s.id===subject)
  const colors=['violet','blue','amber','mint','pink']
  return <>
    <section className="welcome-card"><div className="student-profile"><span className="avatar large">{student.name.slice(-1)}</span><div><p>{t.classLabel} {student.grade} · {student.section}</p><h2>{student.name}</h2><span>{t.publishedLabel}</span></div></div><div className="exam-control"><label htmlFor="assessment">{t.assessmentFilter}</label><select id="assessment" value={result.examId} onChange={e=>{setAssessment(e.target.value);setSubject(null)}}>{results.map(r=><option value={r.examId} key={r.examId}>{examName(db.exams.find(e=>e.id===r.examId)!,t)}</option>)}</select></div></section>
    <div className="metric-grid"><section className="metric featured"><div><p>{t.overall}</p><strong data-testid="overall-score">{overall===null?'—':formatScore(overall)+'%'}</strong><small className="positive">{overall!==null&&previous!==null?delta(overall-previous,t):l('No comparable result','ஒப்பிட முடிவு இல்லை')}</small></div><div className="score-ring" style={{background:'conic-gradient(#b5f2ce '+(overall??0)+'%, #ffffff25 0)'}} aria-hidden="true"><span>✓</span></div></section><section className="metric"><span className="metric-icon lavender">∑</span><p>{t.total}</p><strong>{overall===null?'—':Object.values(result.marks).reduce<number>((sum,n)=>sum+(typeof n==='number'?n:0),0)}<small> / {exam.subjects.reduce((sum,s)=>sum+s.max,0)}</small></strong></section><section className="metric"><span className="metric-icon mint">★</span><p>{t.best}</p><strong className="subject-metric">{strongest?subjectName(strongest,t):'—'}</strong><small>{strongest?markText(result.marks[strongest.id],strongest.max):'—'}</small></section></div>
    <div className="dashboard-grid"><section className="panel trend-panel"><div className="panel-heading"><div><h2>{t.trend}</h2><p>{l('Published assessment scores (%)','வெளியிடப்பட்ட தேர்வு மதிப்பெண்கள் (%)')}</p></div></div><div className="trend-scroll"><div className="chart" style={{minWidth:Math.max(260,results.length*78)}}><div className="chart-grid" aria-hidden="true">{[100,75,50,25,0].map(n=><div key={n}><span>{n}</span><i/></div>)}</div><div className="chart-columns" style={{gridTemplateColumns:'repeat('+results.length+',minmax(0,1fr))'}}>{results.map(r=>{const ex=db.exams.find(e=>e.id===r.examId)!,v=calculatePercentage(r.marks,ex.subjects);return <button className={'chart-column'+(r.examId===result.examId?' selected':'')} key={r.examId} aria-pressed={r.examId===result.examId} aria-label={examName(ex,t)+': '+(v===null?'—':formatScore(v)+'%')} onClick={()=>{setAssessment(r.examId);setSubject(null)}}><div className="bar-space"><div className="chart-bar" style={{height:(v??0)+'%'}}><span>{v===null?'—':formatScore(v)}</span></div></div><span className="bar-label">{examName(ex,t)}</span></button>})}</div></div></div></section>
    <section className="panel subjects-panel"><div className="panel-heading"><div><h2>{t.subjects}</h2><p>{t.subjectHint}</p></div></div><div className="subject-list">{scores.map((s,i)=><button key={s.id} className={'subject-row'+(subject===s.id?' chosen':'')} aria-pressed={subject===s.id} onClick={()=>setSubject(s.id)}><span className={'subject-icon '+colors[i%5]}>{subjectName(s,t).slice(0,1)}</span><span className="subject-info"><span>{subjectName(s,t)}</span><span className="subject-track"><i className={colors[i%5]} style={{width:(s.score??0)+'%'}}/></span></span><strong>{markText(result.marks[s.id],s.max)}</strong><span aria-hidden="true" className="chevron">›</span></button>)}</div></section></div>
    {selected&&<section className="panel detail-panel"><div className="panel-heading"><div><h2>{subjectName(selected,t)} {t.details}</h2><p>{examName(exam,t)}</p></div><button className="secondary-button" onClick={()=>setSubject(null)}>{t.close}</button></div><div className="detail-grid"><div><p>{examName(exam,t)}</p><strong>{markText(result.marks[selected.id],selected.max)}</strong></div>{prior&&previousSubject&&<><div><p>{t.previous}</p><strong data-testid="previous-score">{markText(prior.marks[selected.id],previousSubject.max)}</strong></div><div><p>{t.change}</p><strong className="positive">{typeof result.marks[selected.id]==='number'&&typeof prior.marks[selected.id]==='number'?delta(Number(result.marks[selected.id])/selected.max*100-Number(prior.marks[selected.id])/previousSubject.max*100,t):'—'}</strong></div></>}</div></section>}
    {lowest&&<div className="insight"><div className="metric-icon amber">!</div><p>{subjectName(lowest,t)} · {l('Lowest scored subject in this assessment.','இந்த தேர்வில் குறைந்த மதிப்பெண் பெற்ற பாடம்.')}</p></div>}
  </>
}
function AdminDashboard({db,t,lang}:PageProps){
 const [grade,setGrade]=useState('all'),l=(e:string,a:string)=>local(lang,e,a)
 const grades=db.school.grades.filter(g=>db.students.some(s=>s.grade===g)&&(grade==='all'||grade===g))
 const rows=grades.map(g=>{const students=db.students.filter(s=>s.grade===g);const scores=students.flatMap(s=>{const r=db.results.filter(r=>r.studentId===s.id).sort((a,b)=>(db.exams.find(e=>e.id===a.examId)?.date??'').localeCompare(db.exams.find(e=>e.id===b.examId)?.date??'')).at(-1);const ex=db.exams.find(e=>e.id===r?.examId);const n=r&&ex?calculatePercentage(r.marks,ex.subjects):null;return n===null?[]:[n]});return {grade:g,students:students.length,scores,average:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null}})
 const values=rows.flatMap(r=>r.scores)
 return <><section className="welcome-card"><div className="student-profile"><span className="avatar large">S</span><div><p>{t.schoolSummary}</p><h2>{db.school.name}</h2><span>{db.school.year}</span></div></div><div className="exam-control"><label htmlFor="class-filter">{t.classFilter}</label><select id="class-filter" value={grade} onChange={e=>setGrade(e.target.value)}><option value="all">{t.allClasses}</option>{db.school.grades.map(g=><option key={g} value={g}>{t.classLabel} {g}</option>)}</select></div></section>
 <div className="metric-grid"><section className="metric featured"><div><p>{t.students}</p><strong>{rows.reduce((sum,r)=>sum+r.students,0)}</strong></div><span className="metric-icon mint">●</span></section><section className="metric"><span className="metric-icon lavender">↗</span><p>{t.average}</p><strong>{values.length?formatScore(values.reduce((a,b)=>a+b,0)/values.length)+'%':'—'}</strong></section><section className="metric"><span className="metric-icon mint">✓</span><p>{t.published}</p><strong>{new Set(db.results.filter(r=>db.students.some(s=>s.id===r.studentId&&(grade==='all'||s.grade===grade))).map(r=>r.examId)).size}</strong></section></div>
 <section className="panel"><div className="panel-heading"><div><h2>{t.classPerformance}</h2><p>{l('Most recent published results','சமீபத்திய வெளியிடப்பட்ட முடிவுகள்')}</p></div><Link className="text-button" to="/admin/analytics">{l('View analytics','அறிக்கைகள்')} →</Link></div><div className="table-scroll"><table><thead><tr><th>{t.classLabel}</th><th>{t.students}</th><th>{t.average}</th><th>{t.status}</th></tr></thead><tbody>{rows.map(c=><tr key={c.grade}><td>{t.classLabel} {c.grade}</td><td>{c.students}</td><td><div className="table-score"><div className="subject-track"><i className="violet" style={{width:(c.average??0)+'%'}}/></div><strong>{c.average===null?'—':formatScore(c.average)+'%'}</strong></div></td><td><span className="status-pill">{c.average===null?'—':t.publishedLabel}</span></td></tr>)}</tbody></table></div></section>
 <section className="panel quick-actions"><h2>{l('Quick actions','விரைவு செயல்கள்')}</h2><div><Link className="secondary-button" to="/admin/students">+ {l('Add students','மாணவர்களை சேர்')}</Link><Link className="secondary-button" to="/admin/assessments">+ {l('Create assessment','தேர்வை உருவாக்கு')}</Link><Link className="primary-button" to="/admin/imports">⇧ {l('Import marks','மதிப்பெண்களை பதிவேற்று')}</Link></div></section></>
}
function Dashboard({role,onSignOut,...props}:{role:Role;onSignOut:()=>void}&PageProps){
 const {db,t,lang}=props,location=useLocation(),[selectedChild,setSelectedChild]=useState('A001')
 const children=db.students.filter(s=>db.guardians.find(g=>g.id===(db.viewer??demoGuardianId))?.children.includes(s.id))
 const child=children.find(s=>s.id===selectedChild)?.id??children[0]?.id??''
 const root=location.pathname==='/'+role
 return <div className="portal-layout"><PortalNav role={role} lang={lang} t={t}/><main className="dashboard-shell workspace-shell"><div className="workspace-top"><p className="dashboard-demo"><span/>{t.preview}</p><button className="secondary-button signout" onClick={onSignOut}>{t.signOut}<span aria-hidden="true">↗</span></button></div>
 {role==='parent'&&<div className="child-selector"><label htmlFor="child-select">{local(lang,'Select child','குழந்தையைத் தேர்ந்தெடு')}</label><select id="child-select" value={child} onChange={e=>setSelectedChild(e.target.value)}>{children.length?children.map(s=><option key={s.id} value={s.id}>{s.name}</option>):<option value="">—</option>}</select></div>}
 {root&&<div className="dashboard-top"><div><p className="eyebrow">{role==='parent'?t.parent:t.admin}</p><h1>{role==='parent'?t.progress:t.overview}</h1></div></div>}
 {role==='admin'?<Routes><Route index element={<AdminDashboard {...props}/>}/><Route path="students" element={<StudentsPage {...props}/>}/><Route path="parents" element={<ParentsPage {...props}/>}/><Route path="setup" element={<SetupPage {...props}/>}/><Route path="assessments" element={<AssessmentsPage {...props}/>}/><Route path="imports" element={<ImportsPage {...props} initialExam={(location.state as {examId?:string}|null)?.examId}/>}/><Route path="analytics" element={<AnalyticsPage {...props}/>}/><Route path="*" element={<Navigate to="/admin" replace/>}/></Routes>:<Routes><Route index element={<ParentDashboard key={child} {...props} child={child}/>}/><Route path="reports" element={<ReportsPage key={child} {...props} child={child}/>}/><Route path="notifications" element={<NotificationsPage key={child} {...props} child={child}/>}/><Route path="profile" element={<ChildrenPage {...props} child={child} setChild={setSelectedChild}/>}/><Route path="*" element={<Navigate to="/parent" replace/>}/></Routes>}
 </main></div>
}
export function App() {
  const [db,update]=useState<Workspace>(seed)
  const auth=useRef<{token:string;revision:number;expires:number}|null>(null)
  const [saving,setSaving]=useState(false)
  const [failed,setFailed]=useState(false)

  const [language, setLanguage] = useState<Language>('en')
  const [session, setSession] = useState<Role | null>(null)
  const navigate = useNavigate()
  const t = (live?{...messages[language],...(language==='en'?{students:'Students',demo:'School portal',error:'Check your account, password and workspace.',preview:'School portal',noRealData:'Use your school-issued account. Contact your school for password resets.',adminDescription:'Manage your school’s academic records.'}:{students:'மாணவர்கள்',demo:'பள்ளி தளம்',error:'கணக்கு மற்றும் கடவுச்சொல்லை சரிபார்க்கவும்.',preview:'பள்ளி தளம்',noRealData:'பள்ளி வழங்கிய கணக்கைப் பயன்படுத்தவும்.',adminDescription:'பள்ளியின் கல்விப் பதிவுகளை நிர்வகிக்கவும்.'})}:messages[language]) as Translation
  useEffect(() => { document.documentElement.lang = language }, [language])
  async function signIn(role:Role,id:string,password:string){
    if(live){const result=await connect(role,id,password);auth.current={token:result.token,revision:result.revision,expires:result.expires};update(result.data)}
    setFailed(false);setSession(role);navigate('/'+role,{replace:true})
  }
  async function revealCode(ticket:string){
    const a=auth.current
    if(!a||session!=='admin'||failed)throw Error('Unavailable')
    const code=await activationCode(a.token,ticket)
    if(a!==auth.current)throw Error('Stale')
    return code
  }
  async function createFamily(name:string,children:string[],phone?:string,mode?:'direct'){
    const a=auth.current
    if(!a||session!=='admin'||saving||failed)throw Error('Unavailable')
    setSaving(true)
    try{
      const result=await issueFamily(a.token,a.revision,name,children,phone,mode)
      if(auth.current!==a||result.revision!==a.revision+1)throw Error('Stale')
      a.revision=result.revision
      if('invitation' in result){
        const i=result.invitation
        update(d=>({...d,invitations:[...d.invitations??[],i]}))
        return {login:i.login,password:i.login.slice(0,4)+'school',code:await revealCode(i.id)}
      }
      update(d=>({...d,guardians:[...d.guardians,result.guardian]}))
      return {login:result.guardian.login,password:result.password}
    }finally{setSaving(false)}
  }
  const setDb:PageProps['setDb']=action=>{
    if(!live){update(action);return}
    const a=auth.current
    if(!a||session!=='admin'||saving||failed)return
    const next=typeof action==='function'?action(db):action
    setSaving(true)
    save(a.token,a.revision,next).then(v=>{if(auth.current===a){a.revision=v;update(next)}}).catch(()=>{if(auth.current===a)setFailed(true)}).finally(()=>setSaving(false))
  }
  useEffect(()=>{
    if(!live||!session)return
    const a=auth.current!
    let active=true
    const timer=setInterval(async()=>{
      if(Date.now()>=a.expires){signOut();return}
      if(session==='parent'&&document.visibilityState==='visible'){
        try{const r=await read(a.token);if(active&&auth.current===a){if(r.role!=='parent')return signOut();update(r.data)}}
        catch{if(active&&auth.current===a)signOut()}
      }
    },30000)
    return ()=>{active=false;clearInterval(timer)}
  },[session])
  function signOut() { const role = session; if(auth.current){void revoke(auth.current.token);auth.current=null;update(seed());setFailed(false)}setSession(null); navigate('/login/' + (role ?? 'parent'), { replace: true }) }
  return <>
    <header className="app-header"><div className="header-inner"><Link to="/" className="brand"><Mark/>{t.brand}</Link><div className="language-switch"><button className={language === 'en' ? 'language-active' : 'language-button'} aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button><button className={language === 'ta' ? 'language-active' : 'language-button'} aria-pressed={language === 'ta'} onClick={() => setLanguage('ta')}>தமிழ்</button></div></div></header>
    {(failed||saving)&&<div className="save-mask" role="alert"><div className="panel">{failed?<><p>{local(language,'Save could not be confirmed. Sign in again to check the latest records before retrying.','சேமிப்பை உறுதி செய்ய முடியவில்லை. மீண்டும் உள்நுழையவும்.')}</p><button className="secondary-button" onClick={signOut}>{t.signOut}</button></>:local(language,'Saving…','சேமிக்கிறது…')}</div></div>}
    <Routes>
      <Route path="/"  element={<Navigate to={session ? '/' + session : '/login/parent'} replace />} />
      {(['parent', 'admin'] as const).map(role => <Route key={role} path={'/login/' + role} element={<Login key={role} role={role} t={t} onSignIn={signIn} />} />)}
      {(['parent', 'admin'] as const).map(role => <Route key={role} path={'/' + role + '/*'} element={session === role ? <Dashboard revealCode={live&&role==='admin'?revealCode:undefined} createFamily={live&&role==='admin'?createFamily:undefined} role={role} t={t} lang={language} db={db} setDb={setDb} onSignOut={signOut} /> : <Navigate to={'/login/' + role} replace />} />)}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>
}
