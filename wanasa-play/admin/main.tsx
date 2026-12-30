import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/700.css'
import '@fontsource/tajawal/800.css'
import './style.css'
import { type FormEvent, type ReactNode, StrictMode, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Empty, Field, Price, Sheet, timeOf } from '../src/ui.tsx'

// The token stays in this tab only. A new tab must sign in again.
const KEY = 'wanasa-staff'
let token = sessionStorage.getItem(KEY)
async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const reply = await fetch(`/api${path}`, {
    method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null)
  const data = await reply?.json().catch(() => null)
  if (reply?.status === 401 && token) signOut()
  if (!reply?.ok) throw new Error(data?.error ?? 'ما قدرنا نتصل بالخادم.')
  return data
}
function signOut() {
  token = null
  sessionStorage.removeItem(KEY)
  location.reload()
}

type Role = 'owner' | 'moderator' | 'support'
type Overview = { staff: { username: string; role: Role }; users: number; online: number; newUsers: number; matches: number; reports: number; coins: number; gems: number; mismatches: number }
type Report = { id: number; kind: string; note: string; evidence: string; status: 'open' | 'resolved' | 'rejected'; created: number; pid: string; name: string; bannedUntil: number; reporter: string | null }
type UserRow = { pid: string; name: string; coins: number; gems: number; hearts: number; created: number; bannedUntil: number; banReason: string }
type RoomRow = { id: number; name: string; notice: string; closed: number; pid: string; owner: string; people: number }
type Post = { id: number; kind: string; title: string; body: string; ends: number | null; created: number }

const ROLES: Record<Role, string> = { owner: 'المالك', moderator: 'مشرف', support: 'دعم' }
const KINDS: Record<string, string> = { abuse: 'إساءة أو تحرش', content: 'محتوى غير لائق', cheat: 'غش', spam: 'إزعاج', other: 'سبب آخر' }
const STATUS = { open: 'مفتوح', resolved: 'تم الحل', rejected: 'مرفوض' }
const level: Record<Role, number> = { support: 0, moderator: 1, owner: 2 }

/** Loads a list, and gives a function that runs a change and loads the list again. */
function useList<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => api<T>('GET', path).then(setData, (problem: Error) => setError(problem.message)), [path])
  useEffect(() => void load(), [load])
  const act = async (method: string, target: string, body?: unknown) => {
    setError('')
    try {
      await api(method, target, body)
      await load()
      return true
    } catch (problem) {
      setError((problem as Error).message)
      return false
    }
  }
  return { data, error, act }
}
const Problem = ({ text }: { text: string }) => (text ? <p role="alert" className="mb-3 rounded-xl bg-bad px-4 py-3 font-bold text-night">{text}</p> : null)
const values = (event: FormEvent<HTMLFormElement>) => (event.preventDefault(), Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>)
function Rows({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-card" tabIndex={0} role="region" aria-label="جدول">
      <table className="w-full min-w-[44rem] text-start">
        <thead><tr className="border-b border-line text-soft">{head.map((name) => <th key={name} scope="col" className="px-4 py-3 text-start font-medium">{name}</th>)}</tr></thead>
        <tbody className="[&_td]:px-4 [&_td]:py-3 [&_tr]:border-b [&_tr]:border-line/40 [&_tr]:align-top">{children}</tbody>
      </table>
    </div>
  )
}

function Home({ overview }: { overview: Overview }) {
  const rows: [string, number][] = [
    ['متصل الآن', overview.online], ['كل الحسابات', overview.users], ['جديد هذا الأسبوع', overview.newUsers], ['مشاركات في مباريات اليوم', overview.matches], ['بلاغات مفتوحة', overview.reports],
    ['عملات عند اللاعبين', overview.coins], ['جواهر عند اللاعبين', overview.gems],
  ]
  return (
    <>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line/50 md:grid-cols-4">
        {rows.map(([name, value]) => <div key={name} className="bg-card p-5"><dt className="text-soft">{name}</dt><dd className="text-3xl font-extrabold tabular-nums">{value.toLocaleString('en')}</dd></div>)}
      </dl>
      <p className={`mt-4 rounded-xl px-4 py-3 font-bold ${overview.mismatches ? 'bg-bad text-night' : 'bg-card text-mint'}`}>
        {overview.mismatches ? `انتبه: ${overview.mismatches} حساب رصيده لا يطابق سجله.` : 'كل الأرصدة تطابق السجل.'}
      </p>
    </>
  )
}

function Reports({ role }: { role: Role }) {
  const { data, error, act } = useList<Report[]>('/reports')
  const [ban, setBan] = useState<Report | null>(null)
  return (
    <>
      <Problem text={error} />
      {data?.length === 0 ? <Empty>ما فيه بلاغات.</Empty> : (
        <Rows head={['البلاغ', 'عن', 'التفاصيل', 'الحالة', 'الإجراء']}>
          {data?.map((report) => (
            <tr key={report.id}>
              <td><strong>{KINDS[report.kind]}</strong><br /><span className="text-sm text-soft">{timeOf(report.created)}، من {report.reporter ?? 'حساب محذوف'}</span></td>
              <td>{report.name}<br /><span className="text-sm text-soft">{report.pid}</span>{report.bannedUntil > Date.now() && <><br /><span className="text-sm text-bad">موقوف</span></>}</td>
              <td className="max-w-80 break-words">{report.note || 'بدون شرح'}{report.evidence && <span className="mt-1 block text-sm text-soft">من الدردشة: {report.evidence}</span>}</td>
              <td className={report.status === 'open' ? 'text-gold' : 'text-soft'}>{STATUS[report.status]}</td>
              <td>{level[role] >= 1 && report.status === 'open' && (
                <span className="flex flex-wrap gap-2">
                  <Button look="bad" className="min-h-11" onClick={() => setBan(report)}>أوقف الحساب</Button>
                  <Button look="second" className="min-h-11" onClick={() => void act('POST', `/reports/${report.id}`, { status: 'resolved' })}>تم الحل</Button>
                  <Button look="line" className="min-h-11" onClick={() => void act('POST', `/reports/${report.id}`, { status: 'rejected' })}>ارفض</Button>
                </span>
              )}</td>
            </tr>
          ))}
        </Rows>
      )}
      {ban && <BanSheet name={ban.name} onClose={() => setBan(null)} onBan={async (body) => {
        if (await act('POST', `/users/${ban.pid}/ban`, body)) await act('POST', `/reports/${ban.id}`, { status: 'resolved' })
        setBan(null)
      }} />}
    </>
  )
}
function BanSheet({ name, onClose, onBan }: { name: string; onClose: () => void; onBan: (body: { days: number; reason: string }) => void }) {
  return (
    <Sheet title={`إيقاف ${name}`} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={(event) => {
        const { days, reason } = values(event)
        onBan({ days: Number(days), reason: reason! })
      }}>
        <Field label="عدد الأيام" name="days" type="number" min={1} max={3650} defaultValue={3} required />
        <Field label="السبب" name="reason" required minLength={3} maxLength={200} hint="يظهر للمستخدم عند الدخول." />
        <Button type="submit" look="bad">أوقف الحساب</Button>
      </form>
    </Sheet>
  )
}

function Users({ role }: { role: Role }) {
  const [q, setQ] = useState('')
  const { data, error, act } = useList<UserRow[]>(`/users?q=${encodeURIComponent(q)}`)
  const [ban, setBan] = useState<UserRow | null>(null)
  const [grant, setGrant] = useState<UserRow | null>(null)
  const [ledger, setLedger] = useState<UserRow | null>(null)
  return (
    <>
      <form className="mb-4 flex max-w-md items-end gap-2" onSubmit={(event) => setQ(values(event).q ?? '')}>
        <div className="flex-1"><Field label="ابحث بالاسم أو رقم الحساب" name="q" type="search" /></div><Button type="submit">ابحث</Button>
      </form>
      <Problem text={error} />
      {data?.length === 0 ? <Empty>ما فيه نتائج.</Empty> : (
        <Rows head={['الحساب', 'الرصيد', 'التسجيل', 'الحالة', 'الإجراء']}>
          {data?.map((user) => {
            const banned = user.bannedUntil > Date.now()
            return (
              <tr key={user.pid}>
                <td><strong>{user.name}</strong><br /><span className="text-sm text-soft">{user.pid}</span></td>
                <td><span className="flex gap-3"><Price currency="coins" amount={user.coins} /><Price currency="gems" amount={user.gems} /></span></td>
                <td className="text-soft">{timeOf(user.created)}</td>
                <td>{banned ? <span className="text-bad">موقوف حتى {timeOf(user.bannedUntil)}<br /><span className="text-sm">{user.banReason}</span></span> : <span className="text-mint">نشط</span>}</td>
                <td><span className="flex flex-wrap gap-2">
                  <Button look="second" className="min-h-11" onClick={() => setLedger(user)}>السجل</Button>
                  {level[role] >= 1 && (banned ? <Button look="line" className="min-h-11" onClick={() => void act('POST', `/users/${user.pid}/unban`)}>ارفع الإيقاف</Button> : <Button look="bad" className="min-h-11" onClick={() => setBan(user)}>أوقف</Button>)}
                  {role === 'owner' && <Button look="line" className="min-h-11" onClick={() => setGrant(user)}>عدّل الرصيد</Button>}
                </span></td>
              </tr>
            )
          })}
        </Rows>
      )}
      {ban && <BanSheet name={ban.name} onClose={() => setBan(null)} onBan={(body) => (setBan(null), void act('POST', `/users/${ban.pid}/ban`, body))} />}
      {ledger && <LedgerSheet user={ledger} onClose={() => setLedger(null)} />}
      {grant && (
        <Sheet title={`رصيد ${grant.name}`} onClose={() => setGrant(null)}>
          <form className="flex flex-col gap-4" onSubmit={(event) => {
            const { currency, amount, reason } = values(event)
            setGrant(null)
            void act('POST', `/users/${grant.pid}/grant`, { currency, amount: Number(amount), reason })
          }}>
            <Choice name="currency" label="النوع" options={[['coins', 'عملات'], ['gems', 'جواهر']]} />
            <Field label="المبلغ" name="amount" type="number" dir="ltr" required hint="اكتب رقماً سالباً للخصم." />
            <Field label="السبب" name="reason" required minLength={3} maxLength={200} hint="يظهر للمستخدم ويُحفظ في سجل الإدارة." />
            <Button type="submit">نفّذ</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
function LedgerSheet({ user, onClose }: { user: UserRow; onClose: () => void }) {
  const { data, error } = useList<{ id: number; currency: 'coins' | 'gems'; amount: number; reason: string; created: number }[]>(`/users/${user.pid}/ledger`)
  return (
    <Sheet title={`سجل ${user.name}`} onClose={onClose}>
      <Problem text={error} />
      <ul className="divide-y divide-line/60">{data?.map((row) => (
        <li key={row.id} className="flex justify-between gap-3 py-2"><span>{row.reason}<span className="block text-sm text-soft">{timeOf(row.created)}</span></span><span dir="ltr" className={row.amount > 0 ? 'text-mint' : ''}>{row.amount > 0 ? '+' : '-'}<Price currency={row.currency} amount={Math.abs(row.amount)} /></span></li>
      ))}</ul>
    </Sheet>
  )
}
const Choice = ({ name, label, options }: { name: string; label: string; options: [string, string][] }) => (
  <label className="font-medium">{label}
    <select name={name} className="mt-1 block min-h-12 w-full rounded-xl border border-line bg-night px-4">{options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>
  </label>
)

function RoomsPage({ role }: { role: Role }) {
  const { data, error, act } = useList<RoomRow[]>('/rooms')
  return (
    <>
      <Problem text={error} />
      {data?.length === 0 ? <Empty>ما فيه غرف.</Empty> : (
        <Rows head={['الغرفة', 'صاحبها', 'الحضور', 'الحالة', 'الإجراء']}>
          {data?.map((room) => (
            <tr key={room.id}>
              <td><strong>{room.name}</strong><br /><span className="text-sm text-soft">{room.notice}</span></td><td>{room.owner}<br /><span className="text-sm text-soft">{room.pid}</span></td><td className="tabular-nums">{room.people}</td>
              <td className={room.closed ? 'text-bad' : 'text-mint'}>{room.closed ? 'مغلقة' : 'مفتوحة'}</td>
              <td>{level[role] >= 1 && <Button look={room.closed ? 'line' : 'bad'} className="min-h-11" onClick={() => void act('POST', `/rooms/${room.id}`, { closed: !room.closed })}>{room.closed ? 'افتحها' : 'أغلقها'}</Button>}</td>
            </tr>
          ))}
        </Rows>
      )}
    </>
  )
}

function Posts({ role }: { role: Role }) {
  const { data, error, act } = useList<Post[]>('/posts')
  return (
    <div className="grid items-start gap-6 md:grid-cols-[20rem_1fr]">
      {level[role] >= 1 && (
        <form className="flex flex-col gap-4 rounded-2xl bg-card p-5" onSubmit={(event) => {
          const form = event.currentTarget
          const { kind, title, body, days } = values(event)
          void act('POST', '/posts', { kind, title, body, days: days ? Number(days) : null }).then((done) => done && form.reset())
        }}>
          <Choice name="kind" label="النوع" options={[['news', 'خبر'], ['event', 'فعالية']]} />
          <Field label="العنوان" name="title" required minLength={3} maxLength={60} />
          <label className="font-medium">النص<textarea name="body" required minLength={3} maxLength={600} rows={4} className="mt-1 w-full rounded-xl border border-line bg-night p-3 font-normal" /></label>
          <Field label="ينتهي بعد كم يوم؟" name="days" type="number" min={1} max={365} hint="اتركه فارغاً إذا ما ينتهي." />
          <Button type="submit">انشر</Button>
        </form>
      )}
      <div><Problem text={error} />
        {data?.length === 0 ? <Empty>ما فيه منشورات.</Empty> : <ul className="flex flex-col gap-3">{data?.map((post) => (
          <li key={post.id} className="flex items-start justify-between gap-3 rounded-2xl bg-card p-4">
            <div><p className="text-sm text-soft">{post.kind === 'event' ? 'فعالية' : 'خبر'}{post.ends && (post.ends < Date.now() ? '، انتهت' : `، حتى ${timeOf(post.ends)}`)}</p><h2 className="font-bold">{post.title}</h2><p className="whitespace-pre-line text-soft">{post.body}</p></div>
            {level[role] >= 1 && <Button look="bad" className="min-h-11" onClick={() => void act('DELETE', `/posts/${post.id}`)}>احذف</Button>}
          </li>
        ))}</ul>}
      </div>
    </div>
  )
}

function Words() {
  const { data, error, act } = useList<string[]>('/words')
  return (
    <>
      <p className="mb-4 max-w-prose text-soft">الكلمة الممنوعة تظهر *** في الدردشة، ولا تُقبل في الأسماء.</p>
      <form className="mb-4 flex max-w-md items-end gap-2" onSubmit={(event) => {
        const form = event.currentTarget
        void act('POST', '/words', { word: values(event).word, on: true }).then((done) => done && form.reset())
      }}><div className="flex-1"><Field label="كلمة جديدة" name="word" required minLength={2} maxLength={30} autoComplete="off" /></div><Button type="submit">امنعها</Button></form>
      <Problem text={error} />
      {data?.length === 0 ? <Empty>القائمة فارغة. أضف الكلمات قبل الإطلاق.</Empty> : <ul className="flex flex-wrap gap-2">{data?.map((word) => <li key={word}><Button look="second" className="min-h-11" aria-label={`اسمح بكلمة ${word}`} onClick={() => void act('POST', '/words', { word, on: false })}>{word} ×</Button></li>)}</ul>}
    </>
  )
}

function StaffPage() {
  const { data, error, act } = useList<{ id: number; username: string; role: Role }[]>('/staff')
  return (
    <div className="grid items-start gap-6 md:grid-cols-[20rem_1fr]">
      <form className="flex flex-col gap-4 rounded-2xl bg-card p-5" onSubmit={(event) => {
        const form = event.currentTarget
        void act('POST', '/staff', values(event)).then((done) => done && form.reset())
      }}>
        <Field label="اسم الدخول" name="username" dir="ltr" required autoComplete="off" /><Field label="كلمة المرور" name="password" type="password" dir="ltr" required minLength={12} autoComplete="new-password" hint="12 حرفاً على الأقل." />
        <Choice name="role" label="الصلاحية" options={[['moderator', 'مشرف: يوقف ويغلق وينشر'], ['support', 'دعم: يشوف فقط']]} /><Button type="submit">أضف</Button>
      </form>
      <div><Problem text={error} /><Rows head={['الاسم', 'الصلاحية', 'الإجراء']}>{data?.map((person) => <tr key={person.id}><td dir="ltr" className="text-end">{person.username}</td><td>{ROLES[person.role]}</td><td>{person.role !== 'owner' && <Button look="bad" className="min-h-11" onClick={() => void act('DELETE', `/staff/${person.id}`)}>احذف</Button>}</td></tr>)}</Rows></div>
    </div>
  )
}
function Audit() {
  const { data, error } = useList<{ id: number; staff: string; action: string; detail: string; created: number }[]>('/audit')
  return <><Problem text={error} />{data?.length === 0 ? <Empty>ما فيه إجراءات بعد.</Empty> : <Rows head={['الوقت', 'الموظف', 'الإجراء', 'التفاصيل']}>{data?.map((row) => <tr key={row.id}><td className="text-soft">{timeOf(row.created)}</td><td>{row.staff}</td><td className="font-bold">{row.action}</td><td>{row.detail}</td></tr>)}</Rows>}</>
}

const PAGES: [string, string, Role][] = [['home', 'نظرة عامة', 'support'], ['reports', 'البلاغات', 'support'], ['users', 'المستخدمون', 'support'], ['rooms', 'الغرف', 'support'], ['posts', 'الأخبار والفعاليات', 'support'], ['words', 'الكلمات الممنوعة', 'moderator'], ['staff', 'الموظفون', 'owner'], ['audit', 'سجل الإدارة', 'owner']]

function Panel() {
  const [page, setPage] = useState('home')
  const [overview, setOverview] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  useEffect(() => void api<Overview>('GET', '/overview').then(setOverview, (problem: Error) => setError(problem.message)), [page])
  if (!overview) return <main className="p-6"><Problem text={error} /></main>
  const { username, role } = overview.staff
  return (
    <div className="mx-auto grid min-h-dvh max-w-7xl md:grid-cols-[15rem_1fr]">
      <header className="border-line/60 p-4 md:border-e">
        <p className="text-xl font-extrabold">وناسة بلاي</p><p className="mb-4 text-soft">{username}، {ROLES[role]}</p>
        <nav aria-label="الأقسام" className="flex gap-1 overflow-x-auto md:flex-col">
          {PAGES.filter(([, , needs]) => level[role] >= level[needs]).map(([id, name]) => (
            <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)} className={`flex min-h-11 shrink-0 items-center justify-between gap-2 rounded-xl px-3 text-start ${page === id ? 'bg-raised font-bold' : 'text-soft'}`}>
              {name}{id === 'reports' && overview.reports > 0 && <span className="rounded-full bg-gold px-2 text-sm font-bold text-night">{overview.reports}</span>}
            </button>
          ))}
          <button type="button" className="min-h-11 shrink-0 px-3 text-start text-bad" onClick={() => void api('POST', '/logout').finally(signOut)}>خروج</button>
        </nav>
      </header>
      <main className="min-w-0 p-4 md:p-8">
        <h1 className="mb-5 text-3xl font-extrabold">{PAGES.find(([id]) => id === page)![1]}</h1>
        {page === 'home' && <Home overview={overview} />}
        {page === 'reports' && <Reports role={role} />}
        {page === 'users' && <Users role={role} />}
        {page === 'rooms' && <RoomsPage role={role} />}
        {page === 'posts' && <Posts role={role} />}
        {page === 'words' && <Words />}
        {page === 'staff' && <StaffPage />}
        {page === 'audit' && <Audit />}
      </main>
    </div>
  )
}

function Login() {
  const [error, setError] = useState('')
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 p-5">
      <h1 className="text-3xl font-extrabold">إدارة وناسة بلاي</h1>
      <Problem text={error} />
      <form className="flex flex-col gap-4" onSubmit={(event) => void api<{ token: string }>('POST', '/login', values(event)).then((reply) => {
        sessionStorage.setItem(KEY, reply.token)
        location.reload()
      }, (problem: Error) => setError(problem.message))}>
        <Field label="اسم الدخول" name="username" dir="ltr" autoComplete="username" required /><Field label="كلمة المرور" name="password" type="password" dir="ltr" autoComplete="current-password" required /><Button type="submit">ادخل</Button>
      </form>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode>{token ? <Panel /> : <Login />}</StrictMode>)
