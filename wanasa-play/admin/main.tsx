import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/700.css'
import '@fontsource/tajawal/800.css'
import './style.css'
import { Ban, Bell, CalendarDays, Flag, LayoutGrid, LogOut, type LucideIcon, Megaphone, Mic, ScrollText, Search, Settings, ShieldCheck, UserCog, Users as UsersIcon } from 'lucide-react'
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import icon from '../public/icon-180.png'
import { Field } from '../src/ui.tsx'
import { api, isIn, LEVEL, type Overview, type Role, ROLES, signIn, signOut, useList } from './api.ts'
import { Posts, RoomsPage, Words } from './content.tsx'
import { Home } from './home.tsx'
import { Btn, inputLook, Problem, values } from './parts.tsx'
import { Reports } from './reports.tsx'
import { Safety } from './safety.tsx'
import { Audit, SettingsPage, StaffPage } from './team.tsx'
import { PersonPage, Users } from './users.tsx'

const PAGES: [id: string, name: string, needs: Role, icon: LucideIcon][] = [
  ['home', 'نظرة عامة', 'support', LayoutGrid], ['reports', 'البلاغات', 'support', Flag], ['users', 'المستخدمون', 'support', UsersIcon], ['rooms', 'الغرف الصوتية', 'support', Mic],
  ['posts', 'الأخبار والفعاليات', 'support', Megaphone], ['words', 'الكلمات الممنوعة', 'moderator', Ban], ['staff', 'الموظفون', 'owner', UserCog], ['audit', 'سجل الإدارة', 'owner', ScrollText],
  ['settings', 'الإعدادات', 'owner', Settings], ['safety', 'أمان حسابي', 'support', ShieldCheck],
]
/** The address after # is the page, for example #users/12345678 or #users?name. So the back button works. */
function usePlace() {
  const read = () => {
    const [path = '', q = ''] = location.hash.slice(1).split('?')
    const [page = '', target = ''] = path.split('/')
    let text = ''
    try { text = decodeURIComponent(q) } catch { /* A broken address gives an empty search. */ }
    return { page: page || 'home', target, q: text }
  }
  const [place, setPlace] = useState(read)
  useEffect(() => {
    const move = () => setPlace(read())
    addEventListener('hashchange', move)
    return () => removeEventListener('hashchange', move)
  }, [])
  return place
}
const open = (page: string) => {
  const inSame = location.hash.slice(1).split(/[/?]/)[0] === page.split(/[/?]/)[0]
  location.hash = page
  if (!inSame || page.startsWith('users')) scrollTo(0, 0)
}

function Panel() {
  const place = usePlace()
  // On a phone the open section must be in view in the row.
  const row = useRef<HTMLElement>(null)
  useEffect(() => {
    // Some browsers return a promise here, and React must not get it as a cleanup.
    void row.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [place.page])
  const { data: overview, error, load } = useList<Overview>('/overview', 3)
  const [fresh, setFresh] = useState(0)
  const before = useRef<number | null>(null)
  const refresh = () => void load()
  const waiting = overview?.reports ?? 0
  useEffect(() => {
    if (!overview) return
    document.title = `${waiting ? `(${waiting}) ` : ''}إدارة وناسة بلاي`
    if (before.current !== null && waiting > before.current) setFresh(waiting - before.current)
    before.current = waiting
  }, [overview, waiting])
  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(0), 8000)
    return () => clearTimeout(timer)
  }, [fresh])
  if (!overview) return <main className="p-6"><Problem text={error} /></main>
  const { username, role, safe } = overview.staff
  const pages = PAGES.filter(([, , needs]) => LEVEL[role] >= LEVEL[needs])
  const [page, title] = pages.find(([id]) => id === place.page) ?? pages[0]!
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] content-start lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:content-stretch">
      <aside className="min-w-0 border-line bg-side lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-e">
        <p className="flex items-center gap-3 px-4 pt-4 lg:border-b lg:border-line lg:pb-4"><img src={icon} alt="" className="size-11 rounded-xl" /><span><strong className="block text-xl leading-tight font-extrabold">وناسة بلاي</strong><span className="text-sm text-soft">لوحة الإدارة</span></span><span className="ms-auto lg:hidden"><Out /></span></p>
        <nav ref={row} aria-label="الأقسام" className="flex gap-1 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:overflow-y-auto">
          {pages.map(([id, name, , Icon]) => (
            <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined} className={`flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 ${page === id ? 'bg-gold font-bold text-onGold' : 'text-soft'}`}>
              <Icon size={19} aria-hidden className="shrink-0" />{name}{id === 'reports' && waiting > 0 && <span className="ms-auto rounded-full bg-red px-2 text-sm font-bold text-white tabular-nums">{waiting}</span>}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 border-t border-line p-4 lg:flex"><span aria-hidden className="grid size-10 place-items-center rounded-full bg-raised font-bold text-gold uppercase">{username[0]}</span><span className="min-w-0 flex-1"><strong className="block truncate text-end" dir="ltr">{username}</strong><span className="text-sm text-soft">{ROLES[role]}</span></span><Out /></div>
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line px-4 py-3 md:px-7">
          <h1 className="me-auto text-2xl font-extrabold">{title}</h1>
          <form role="search" className="relative order-last w-full md:order-none md:w-72" onSubmit={(event) => { const form = event.currentTarget; open(`users?${encodeURIComponent(values(event).find ?? '')}`); form.reset() }}><Search size={18} aria-hidden className="absolute start-3 top-3 text-soft" /><input name="find" type="search" aria-label="ابحث عن لاعب" placeholder="ابحث عن لاعب بالاسم أو الرقم" className={`${inputLook} ps-10!`} /></form>
          <span role="status" className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-bold ${error ? 'bg-bad/15 text-bad' : 'bg-mint/12 text-mint'}`}><span className="pulse-dot" />{error ? 'انقطع الاتصال' : 'مباشر'}</span>
          <span className="hidden items-center gap-2 text-sm text-soft xl:flex"><CalendarDays size={17} aria-hidden />{new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <a href="#reports" aria-label={`البلاغات المفتوحة: ${waiting}`} className="relative grid size-11 place-items-center rounded-lg border border-line"><Bell size={20} aria-hidden className={fresh ? 'ringing' : ''} />{waiting > 0 && <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red px-1 text-xs font-bold text-white">{waiting}</span>}</a>
        </header>
        <main className="p-4 md:p-7">
          {page === 'home' && <Home overview={overview} open={open} />}
          {page === 'reports' && <Reports role={role} overview={overview} target={place.target} open={open} refresh={refresh} />}
          {page === 'users' && (place.target ? <PersonPage key={place.target} role={role} pid={place.target} open={open} /> : <Users role={role} q={place.q} open={open} />)}
          {page === 'rooms' && <RoomsPage role={role} open={open} />}
          {page === 'posts' && <Posts role={role} />}
          {page === 'words' && <Words />}
          {page === 'staff' && <StaffPage open={open} />}
          {page === 'audit' && <Audit q={place.q} open={open} />}
          {page === 'settings' && <SettingsPage />}
          {page === 'safety' && <Safety on={safe} username={username} onDone={refresh} />}
        </main>
      </div>
      <div role="status" className="fixed inset-x-4 bottom-4 z-10 mx-auto w-fit">{fresh > 0 && page !== 'reports' && <a href="#reports" className="arrive flex min-h-12 items-center gap-3 rounded-xl border border-gold bg-side px-5 font-bold"><Flag size={19} aria-hidden className="text-gold" />{fresh === 1 ? 'وصل بلاغ جديد' : `وصلت ${fresh} بلاغات جديدة`}<span className="text-gold underline underline-offset-4">راجعه</span></a>}</div>
    </div>
  )
}
const Out = () => <button type="button" aria-label="خروج" title="خروج" onClick={() => void api('POST', '/logout').catch(() => {}).finally(signOut)} className="grid size-11 shrink-0 place-items-center rounded-lg border border-line text-bad"><LogOut size={19} aria-hidden /></button>

function Login() {
  const [error, setError] = useState('')
  const [step, setStep] = useState(false)
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 p-5">
      <img src={icon} alt="" className="size-20 rounded-2xl" />
      <h1 className="text-3xl font-extrabold">إدارة وناسة بلاي</h1>
      <Problem text={error} />
      <form className="flex flex-col gap-4" onSubmit={(event) => void api<{ token: string | null }>('POST', '/login', values(event)).then((reply) => (setError(''), reply.token ? signIn(reply.token) : setStep(true)), (problem: Error) => setError(problem.message))}>
        <Field label="اسم الدخول" name="username" dir="ltr" autoComplete="username" required /><Field label="كلمة المرور" name="password" type="password" dir="ltr" autoComplete="current-password" required />
        {step && <Field label="رمز الجوال" name="code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus hint="6 أرقام من تطبيق الرموز." />}
        <Btn type="submit" look="gold" className="min-h-12">ادخل</Btn>
      </form>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode>{isIn() ? <Panel /> : <Login />}</StrictMode>)
