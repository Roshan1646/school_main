import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { messages, type Language, type Translation } from './locales'
import { demoPreviousScore, demoSubjects } from './demo-data'

type Role = 'parent' | 'admin'
const demoPassword = 'demo-only'
const demoId = (role: Role) => role + '-demo'

function Login({ role, t, onSignIn }: { role: Role; t: Translation; onSignIn: (role: Role) => void }) {
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (id.trim() !== demoId(role) || password !== demoPassword) {
      setError(true)
      return
    }
    onSignIn(role)
  }
  return (
    <main className="mx-auto grid min-h-[calc(100dvh-80px)] max-w-6xl items-center gap-8 px-5 py-10 lg:grid-cols-[1fr_440px] lg:px-10">
      <section className="hero-panel flex min-h-72 flex-col justify-between rounded-3xl p-8 text-white lg:min-h-[520px] lg:p-12">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-100"><span className="h-2 w-2 rounded-full bg-emerald-300" />{t.demo}</div>
        <div>
          <p className="max-w-lg text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">{t.hero}</p>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-teal-50">{t.heroBody}</p>
        </div>
        <div className="mt-10 grid grid-cols-3 gap-3" aria-hidden="true">
          {[70, 76, 84].map((value) => <div key={value} className="rounded-xl bg-white/10 p-3"><div className="flex h-16 items-end"><div className="w-full rounded-t-md bg-emerald-200" style={{height: value + '%'}} /></div><div className="mt-2 text-sm font-medium">{value}%</div></div>)}
        </div>
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-semibold text-teal-800">{t.access}</p>
        <nav aria-label={t.access} className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-center text-sm font-semibold">
          <Link to="/login/parent" aria-current={role === 'parent' ? 'page' : undefined} className={role === 'parent' ? 'active-tab' : 'tab'}>{t.parent}</Link>
          <Link to="/login/admin" aria-current={role === 'admin' ? 'page' : undefined} className={role === 'admin' ? 'active-tab' : 'tab'}>{t.admin}</Link>
        </nav>
        <h1 className="mt-8 text-3xl font-bold tracking-tight">{role === 'parent' ? t.parentLogin : t.adminLogin}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{role === 'parent' ? t.parentDescription : t.adminDescription}</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <div><label htmlFor="login-id">{t.loginId}</label><input id="login-id" value={id} onChange={e => { setId(e.target.value); setError(false) }} autoComplete="off" required /></div>
          <div><label htmlFor="password">{t.password}</label><input id="password" type="password" value={password} onChange={e => { setPassword(e.target.value); setError(false) }} autoComplete="off" required /></div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{t.error}</p>}
          <button type="submit" className="primary-button w-full">{t.signIn}</button>
          <button type="button" className="secondary-button w-full" onClick={() => { setId(demoId(role)); setPassword(demoPassword); setError(false) }}>{t.fill}</button>
        </form>
        <p className="mt-6 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">{t.noRealData}</p>
      </section>
    </main>
  )
}

function Dashboard({ role, t, onSignOut }: { role: Role; t: Translation; onSignOut: () => void }) {
  const overall = demoSubjects.reduce((total, subject) => total + subject.marks, 0) / demoSubjects.length
  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-medium text-teal-800">{role === 'parent' ? t.student : t.sampleSchool}</p><h1 className="mt-1 text-3xl font-bold">{role === 'parent' ? t.progress : t.overview}</h1></div>
        <button className="secondary-button" onClick={onSignOut}>{t.signOut}</button>
      </div>
      <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t.preview}</p>
      {role === 'parent' ? <>
        <section className="mt-6 rounded-2xl bg-teal-900 p-6 text-white"><p className="text-sm text-teal-100">{t.class} · {t.latest}</p><h2 className="mt-2 text-xl font-semibold">{t.assessment}</h2>
          <div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-xl bg-white/10 p-4"><p className="text-sm">{t.overall}</p><p className="mt-2 text-4xl font-bold">{overall}%</p></div><div className="rounded-xl bg-white/10 p-4"><p className="text-sm">{t.change}</p><p className="mt-2 text-3xl font-bold">{'+' + (overall - demoPreviousScore) + ' ' + t.percentagePoints}</p></div></div>
        </section>
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">{t.subjects}</h2>
          <ul className="mt-5 space-y-5">{demoSubjects.map(({subject, marks}) => <li key={subject}><div className="mb-2 flex justify-between gap-2 text-sm"><span>{t[subject]}</span><strong>{marks}/100</strong></div><div className="h-2 rounded-full bg-slate-100"><div className={'h-full rounded-full ' + (marks < 70 ? 'bg-amber-500' : 'bg-teal-600')} style={{width: marks + '%'}} /></div></li>)}</ul>
          <p className="mt-6 text-sm text-slate-600">{t.attention}</p>
        </section>
      </> : <>
        <div className="mt-6 grid grid-cols-2 gap-4"><section className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-slate-600">{t.students}</p><strong className="mt-2 block text-3xl">120</strong></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-slate-600">{t.published}</p><strong className="mt-2 block text-3xl">3</strong></section></div>
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">{t.setup}</h2><p className="mt-3 text-slate-600">{t.next}</p></section>
      </>}
    </main>
  )
}

export function App() {
  const [language, setLanguage] = useState<Language>('en')
  const [session, setSession] = useState<Role | null>(null)
  const navigate = useNavigate()
  const t = messages[language]
  useEffect(() => { document.documentElement.lang = language }, [language])
  function signIn(role: Role) { setSession(role); navigate('/' + role, { replace: true }) }
  function signOut() { const role = session; setSession(null); navigate('/login/' + (role ?? 'parent'), { replace: true }) }
  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-20 max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 lg:px-10">
          <Link to="/" className="flex items-center gap-3 text-lg font-bold text-teal-950"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-900 text-xl text-white" aria-hidden="true">✳</span>{t.brand}</Link>
          <div className="flex gap-1 rounded-lg border border-slate-200 p-1 text-sm">
            <button className={language === 'en' ? 'language-active' : 'language-button'} aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
            <button className={language === 'ta' ? 'language-active' : 'language-button'} aria-pressed={language === 'ta'} onClick={() => setLanguage('ta')}>தமிழ்</button>
          </div>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Navigate to={session ? '/' + session : '/login/parent'} replace />} />
        {(['parent', 'admin'] as const).map(role => <Route key={role} path={'/login/' + role} element={<Login key={role} role={role} t={t} onSignIn={signIn} />} />)}
        {(['parent', 'admin'] as const).map(role => <Route key={role} path={'/' + role} element={session === role ? <Dashboard role={role} t={t} onSignOut={signOut} /> : <Navigate to={'/login/' + role} replace />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
