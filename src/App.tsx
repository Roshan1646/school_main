import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { messages, type Language, type Translation } from './locales'
import { assessments, averageFor, demoClasses, demoSubjects, scoreFor, type Assessment } from './demo-data'

type Role = 'parent' | 'admin'
type Subject = typeof demoSubjects[number]
const demoPassword = 'demo-only'
const demoId = (role: Role) => role + '-demo'
const formatScore = (n: number) => Number(n.toFixed(1)).toString()
const delta = (n: number, t: Translation) => (n > 0 ? '+' : '') + formatScore(n) + ' ' + t.percentagePoints

function Mark({ small = false }: { small?: boolean }) {
  return <span className={'brand-mark' + (small ? ' small' : '')} aria-hidden="true"><i/><i/><i/><i/></span>
}

function Login({ role, t, onSignIn }: { role: Role; t: Translation; onSignIn: (role: Role) => void }) {
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const [show, setShow] = useState(false)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (id.trim() !== demoId(role) || password !== demoPassword) { setError(true); return }
    onSignIn(role)
  }
  return (
    <main className="login-layout">
      <section className="login-visual">
        <div className="login-copy"><div className="demo-pill"><span/>{t.demo}</div>
          <p className="hero-title">{t.hero}</p><p className="hero-description">{t.heroBody}</p>
        </div>
        <div className="preview-stack" aria-hidden="true">
          <div className="preview-card">
            <div className="preview-head"><div className="avatar">A</div><div><strong>{t.student}</strong><small>{t.class}</small></div><span className="mini-tag">{t.half}</span></div>
            <div className="preview-chart"><div><small>{t.overall}</small><div className="preview-score">84<span>%</span></div><span className="positive">↗ +8 {t.percentagePoints}</span></div>
              <div className="mini-chart">{assessments.map(a => <div key={a}><b style={{height: averageFor(a) + '%'}}/><small>{t[a]}</small></div>)}</div>
            </div>
            <div className="preview-subject"><span>{t.science}</span><div className="track"><i style={{width:'92%'}}/></div><b>92</b></div>
            <div className="preview-subject"><span>{t.tamil}</span><div className="track"><i style={{width:'90%'}}/></div><b>90</b></div>
          </div>
          <div className="floating-card"><span>↗</span><div><strong>+8 {t.percentagePoints}</strong><small>{t.change}</small></div></div>
        </div>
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
          <div><label htmlFor="login-id">{t.loginId}</label><input id="login-id" value={id} onChange={e => { setId(e.target.value); setError(false) }} autoComplete="off" required placeholder={demoId(role)}/></div>
          <div><label htmlFor="password">{t.password}</label><div className="password-field"><input id="password" type={show ? 'text' : 'password'} value={password} onChange={e => { setPassword(e.target.value); setError(false) }} autoComplete="off" required placeholder="••••••••"/><button type="button" onClick={() => setShow(!show)} aria-label={show ? t.hidePassword : t.showPassword} className="password-toggle">{show ? '−' : '◉'}</button></div></div>
          {error && <p role="alert" className="error">{t.error}</p>}
          <button type="submit" className="primary-button">{t.signIn}<span aria-hidden="true">→</span></button>
          <button type="button" className="secondary-button" onClick={() => { setId(demoId(role)); setPassword(demoPassword); setError(false) }}>{t.fill}</button>
        </form>
        <p className="safe-note">{t.noRealData}</p>
      </section>
    </main>
  )
}

function Trend({ t, assessment, onSelect }: { t: Translation; assessment: Assessment; onSelect: (a: Assessment) => void }) {
  return <section className="panel trend-panel">
    <div className="panel-heading"><div><h2>{t.trend}</h2><p>{t.trendDescription}</p></div><span className="chart-legend"><i/> {t.average}</span></div>
    <div className="chart">
      <div className="chart-grid" aria-hidden="true">{[100,75,50,25,0].map(n => <div key={n}><span>{n}</span><i/></div>)}</div>
      <div className="chart-columns">{assessments.map(a => <button className={'chart-column' + (a === assessment ? ' selected' : '')} key={a} aria-pressed={assessment === a} aria-label={t[a] + ': ' + formatScore(averageFor(a)) + '%'} onClick={() => onSelect(a)}><div className="bar-space"><div className="chart-bar" style={{height: averageFor(a) + '%'}}><span>{formatScore(averageFor(a))}</span></div></div><span className="bar-label">{t[a]}</span></button>)}</div>
    </div>
  </section>
}
function ParentDashboard({ t }: { t: Translation }) {
  const [assessment, setAssessment] = useState<Assessment>('half')
  const [subject, setSubject] = useState<Subject | null>(null)
  const overall = averageFor(assessment)
  const previous = assessments[assessments.indexOf(assessment)-1]
  const strongest = demoSubjects.reduce((a,b) => scoreFor(a, assessment) > scoreFor(b, assessment) ? a : b)
  return <>
    <section className="welcome-card">
      <div className="student-profile"><span className="avatar large">A</span><div><p>{t.class}</p><h2>{t.student}</h2><span>{t.publishedLabel}</span></div></div>
      <div className="exam-control"><label htmlFor="assessment">{t.assessmentFilter}</label><select id="assessment" value={assessment} onChange={e => setAssessment(e.target.value as Assessment)}>{assessments.map(a => <option value={a} key={a}>{t[a]}</option>)}</select></div>
    </section>
    <div className="metric-grid">
      <section className="metric featured"><div><p>{t.overall}</p><strong data-testid="overall-score">{formatScore(overall)}%</strong><small className="positive">{previous ? '↑ ' + delta(overall-averageFor(previous),t) : t.baseline}</small></div><div className="score-ring" style={{background: 'conic-gradient(#b5f2ce '+overall+'%, #ffffff25 0)'}} aria-hidden="true"><span>✓</span></div></section>
      <section className="metric"><span className="metric-icon lavender">∑</span><p>{t.total}</p><strong>{formatScore(overall*5)}<small> / 500</small></strong></section>
      <section className="metric"><span className="metric-icon mint">★</span><p>{t.best}</p><strong className="subject-metric">{t[strongest.subject]}</strong><small>{scoreFor(strongest, assessment)}/100</small></section>
    </div>
    <div className="dashboard-grid">
      <Trend t={t} assessment={assessment} onSelect={setAssessment}/>
      <section className="panel subjects-panel"><div className="panel-heading"><div><h2>{t.subjects}</h2><p>{t.subjectHint}</p></div></div>
        <div className="subject-list">{demoSubjects.map(s => <button key={s.subject} className={'subject-row' + (subject?.subject === s.subject ? ' chosen' : '')} aria-pressed={subject?.subject === s.subject} onClick={() => setSubject(s)}><span className={'subject-icon '+s.color}>{t[s.subject].slice(0,1)}</span><span className="subject-info"><span>{t[s.subject]}</span><span className="subject-track"><i className={s.color} style={{width: scoreFor(s,assessment)+'%'}}/></span></span><strong>{scoreFor(s,assessment)}/100</strong><span aria-hidden="true" className="chevron">›</span></button>)}</div>
      </section>
    </div>
    {subject && <section className="panel detail-panel" aria-live="polite"><div className="panel-heading"><div><h2>{t[subject.subject]} {t.details}</h2><p>{t[assessment]}</p></div><button className="secondary-button" onClick={() => setSubject(null)}>{t.close}</button></div><div className="detail-grid"><div><p>{t[assessment]}</p><strong>{scoreFor(subject,assessment)}/100</strong></div>{previous && <><div><p>{t.previous}</p><strong data-testid="previous-score">{scoreFor(subject,previous)}/100</strong></div><div><p>{t.change}</p><strong className="positive">{delta(scoreFor(subject,assessment)-scoreFor(subject,previous),t)}</strong></div></>}</div></section>}
    <div className="insight"><div className="metric-icon amber">!</div><p>{t.attention}</p></div>
  </>
}
function AdminDashboard({ t }: { t: Translation }) {
  const [grade, setGrade] = useState('all')
  const rows: readonly (typeof demoClasses[number])[] = grade === 'all' ? demoClasses : demoClasses.filter(c => c.grade === grade)
  const studentCount = rows.reduce<number>((total,c) => total+c.students,0)
  const avg = rows.reduce<number>((total,c) => total+c.average*c.students,0)/studentCount
  return <>
    <section className="welcome-card"><div className="student-profile"><span className="avatar large">S</span><div><p>{t.schoolSummary}</p><h2>{t.sampleSchool}</h2><span>{t.demo}</span></div></div><div className="exam-control"><label htmlFor="class-filter">{t.classFilter}</label><select id="class-filter" value={grade} onChange={e => setGrade(e.target.value)}><option value="all">{t.allClasses}</option>{demoClasses.map(c => <option key={c.grade} value={c.grade}>{t.classLabel} {c.grade}</option>)}</select></div></section>
    <div className="metric-grid"><section className="metric featured"><div><p>{t.students}</p><strong>{studentCount}</strong></div><span className="metric-icon mint">●</span></section><section className="metric"><span className="metric-icon lavender">↗</span><p>{t.average}</p><strong>{formatScore(avg)}%</strong></section><section className="metric"><span className="metric-icon mint">✓</span><p>{t.published}</p><strong>3</strong></section></div>
    <section className="panel admin-table"><div className="panel-heading"><div><h2>{t.classPerformance}</h2><p>{t.schoolSummary}</p></div></div><div className="table-scroll"><table><thead><tr><th>{t.classLabel}</th><th>{t.students}</th><th>{t.average}</th><th>{t.status}</th></tr></thead><tbody>{rows.map(c => <tr key={c.grade}><td>{t.classLabel} {c.grade}</td><td>{c.students}</td><td><div className="table-score"><div className="subject-track"><i className="violet" style={{width:c.average+'%'}}/></div><strong>{c.average}%</strong></div></td><td><span className="status-pill">{t.publishedLabel}</span></td></tr>)}</tbody></table></div></section>
    <section className="panel next-panel"><span className="metric-icon lavender">→</span><div><h2>{t.setup}</h2><p>{t.next}</p></div></section>
  </>
}
function Dashboard({ role, t, onSignOut }: { role: Role; t: Translation; onSignOut: () => void }) {
  return <main className="dashboard-shell"><div className="dashboard-top"><div><p className="eyebrow">{role === 'parent' ? t.parent : t.admin}</p><h1>{role === 'parent' ? t.progress : t.overview}</h1></div><button className="secondary-button signout" onClick={onSignOut}>{t.signOut}<span aria-hidden="true">↗</span></button></div><p className="dashboard-demo"><span/>{t.preview}</p>{role === 'parent' ? <ParentDashboard t={t}/> : <AdminDashboard t={t}/>}</main>
}
export function App() {
  const [language, setLanguage] = useState<Language>('en')
  const [session, setSession] = useState<Role | null>(null)
  const navigate = useNavigate()
  const t = messages[language]
  useEffect(() => { document.documentElement.lang = language }, [language])
  function signIn(role: Role) { setSession(role); navigate('/' + role, { replace: true }) }
  function signOut() { const role = session; setSession(null); navigate('/login/' + (role ?? 'parent'), { replace: true }) }
  return <>
    <header className="app-header"><div className="header-inner"><Link to="/" className="brand"><Mark/>{t.brand}</Link><div className="language-switch"><button className={language === 'en' ? 'language-active' : 'language-button'} aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button><button className={language === 'ta' ? 'language-active' : 'language-button'} aria-pressed={language === 'ta'} onClick={() => setLanguage('ta')}>தமிழ்</button></div></div></header>
    <Routes>
      <Route path="/" element={<Navigate to={session ? '/' + session : '/login/parent'} replace />} />
      {(['parent', 'admin'] as const).map(role => <Route key={role} path={'/login/' + role} element={<Login key={role} role={role} t={t} onSignIn={signIn} />} />)}
      {(['parent', 'admin'] as const).map(role => <Route key={role} path={'/' + role} element={session === role ? <Dashboard role={role} t={t} onSignOut={signOut} /> : <Navigate to={'/login/' + role} replace />} />)}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>
}
