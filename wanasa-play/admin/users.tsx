import { ArrowRight, Ban, Coins, Flag, Gift, Minus, Plus, ScrollText, Star } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { ITEMS, levelStart, RANKS, rankAt } from '../shared/catalog.ts'
import { Avatar, Field, Price, RankBadge } from '../src/ui.tsx'
import { dateOf, KINDS, LEVEL, type Report, type Role, type Status, STATUS, useList, whenOf } from './api.ts'
import { Bar, Btn, Card, Filter, inputLook, Num, Problem, Rows, State, Switch, values, Who } from './parts.tsx'
import { BanSheet, TONE } from './reports.tsx'

type Row = { pid: string; name: string; avatar: number; frame: string | null; coins: number; gems: number; hearts: number; level: number; online: boolean; created: number; bannedUntil: number; banReason: string }
type Person = Omit<Row, never> & {
  rank: string; bio: string; xp: number; wins: number; items: string[]
  reports: Pick<Report, 'id' | 'kind' | 'note' | 'status' | 'created'>[]
  actions: { id: number; staff: string; action: string; detail: string; created: number }[]
}
type Money = { id: number; currency: 'coins' | 'gems'; amount: number; reason: string; created: number }

export function Users({ role, q, open }: { role: Role; q: string; open: (page: string) => void }) {
  const { data, error, act } = useList<Row[]>(`/users?q=${encodeURIComponent(q)}`)
  const [show, setShow] = useState<'all' | 'online' | 'banned'>('all')
  const [ban, setBan] = useState<Row | null>(null)
  const banned = (user: Row) => user.bannedUntil > Date.now()
  const rows = data?.filter((user) => show === 'all' || (show === 'online' ? user.online : banned(user)))
  return (
    <>
      <Bar>
        <form key={q} className="flex w-full max-w-md gap-2" onSubmit={(event) => open(`users?${encodeURIComponent(values(event).q ?? '')}`)}><input type="search" name="q" defaultValue={q} aria-label="ابحث بالاسم أو رقم الحساب" placeholder="الاسم أو رقم الحساب" className={inputLook} /><Btn type="submit" look="gold">ابحث</Btn></form>
        <Filter label="الحالة" value={show} onChange={setShow} options={[['all', 'الكل'], ['online', 'متصل الآن'], ['banned', 'موقوف']]} />
      </Bar>
      <Problem text={error} />
      <Rows title={q ? `نتائج "${q}"` : 'أحدث الحسابات'} side={<span className="text-sm text-soft">يظهر أول 50 حساب</span>} head={['الحساب', 'المستوى', 'الرصيد', 'التسجيل', 'الحالة', 'الإجراء']} empty={rows?.length === 0 && 'ما فيه نتائج.'}>
        {rows?.map((user) => (
          <tr key={user.pid}>
            <td><Who user={user} note={user.pid} onClick={() => open(`users/${user.pid}`)} /></td>
            <td className="tabular-nums">{user.level}</td>
            <td><span className="flex gap-3"><Price currency="coins" amount={user.coins} /><Price currency="gems" amount={user.gems} /></span></td>
            <td className="text-soft">{dateOf(user.created)}</td>
            <td>{banned(user) ? <State tone="bad">موقوف</State> : user.online ? <State tone="mint">متصل</State> : <State tone="soft">غير متصل</State>}</td>
            <td><span className="flex gap-2"><Btn look="gold" onClick={() => open(`users/${user.pid}`)}>افتح الملف</Btn>
              {LEVEL[role] >= 1 && (banned(user) ? <Btn onClick={() => void act('POST', `/users/${user.pid}/unban`)}>ارفع الإيقاف</Btn> : <Btn look="red" onClick={() => setBan(user)}>أوقف</Btn>)}</span></td>
          </tr>
        ))}
      </Rows>
      {ban && <BanSheet name={ban.name} onClose={() => setBan(null)} onBan={(body) => (setBan(null), void act('POST', `/users/${ban.pid}/ban`, body))} />}
    </>
  )
}

/** All that the staff can do for one account. */
export function PersonPage({ role, pid, open }: { role: Role; pid: string; open: (page: string) => void }) {
  const { data: user, error, act } = useList<Person>(`/users/${pid}`)
  const { data: money, load } = useList<Money[]>(`/users/${pid}/ledger`)
  const [ban, setBan] = useState(false)
  const [level, setLevel] = useState<number | null>(null)
  useEffect(() => setLevel(null), [user?.level])
  if (!user) return <Problem text={error} />
  const owner = role === 'owner'
  const banned = user.bannedUntil > Date.now()
  const next = level ?? user.level
  const step = (by: number) => setLevel(Math.min(100, Math.max(1, next + by)))
  const facts: [string, ReactNode][] = [['المستوى', user.level], ['عملة', <Num key="c" value={user.coins} />], ['جوهرة', <Num key="g" value={user.gems} />], ['قلب', <Num key="h" value={user.hearts} />], ['فوز', <Num key="w" value={user.wins} />]]
  return (
    <>
      <Btn className="mb-4" onClick={() => open('users')}><ArrowRight size={18} aria-hidden />كل الحسابات</Btn>
      <Problem text={error} />
      <section className={`mb-4 flex flex-wrap items-center gap-5 rounded-xl border bg-card p-5 ${banned ? 'border-bad' : 'border-gold/60'}`}>
        <Avatar user={user} size={92} />
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="truncate text-2xl font-extrabold">{user.name}</h2>
          <p className="text-soft">رقم الحساب <span className="select-all">{user.pid}</span>، مسجل من {dateOf(user.created)}</p>
          <p className="mt-2 flex flex-wrap gap-2">{banned ? <State tone="bad">موقوف حتى {dateOf(user.bannedUntil)}: {user.banReason}</State> : <State tone={user.online ? 'mint' : 'soft'}>{user.online ? 'متصل الآن' : 'غير متصل'}</State>}</p>
          {user.bio && <p className="mt-2 break-words">{user.bio}</p>}
        </div>
        <dl className="grid w-full grid-cols-3 gap-2 text-center sm:grid-cols-5 lg:w-auto">{facts.map(([name, value]) => <div key={name} className="flex min-w-20 flex-col-reverse rounded-lg border border-line bg-raised/50 px-3 py-2"><dt className="text-sm text-soft">{name}</dt><dd className="text-xl font-extrabold text-gold tabular-nums">{value}</dd></div>)}</dl>
      </section>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Card title="الإيقاف" icon={Ban}>
          {banned ? <><p className="mb-4">السبب: <strong>{user.banReason}</strong>. ينتهي في {dateOf(user.bannedUntil)}.</p>{LEVEL[role] >= 1 && <Btn look="green" onClick={() => void act('POST', `/users/${pid}/unban`)}>ارفع الإيقاف وفعّل الحساب</Btn>}</>
            : <><p className="mb-4 text-soft">الحساب شغال. إذا أوقفته يطلع من التطبيق فوراً.</p>{LEVEL[role] >= 1 && <Btn look="red" onClick={() => setBan(true)}>أوقف الحساب</Btn>}</>}
        </Card>
        <Card title="المستوى" icon={Star}>
          <div className="flex items-center gap-4"><RankBadge level={next} className="size-16" /><p className="flex-1"><strong className="block text-xl">المستوى {next}، {RANKS[rankAt(next)]!.name}</strong><span className="text-soft">{level === null ? `${user.xp.toLocaleString('en')} نقطة` : `يبدأ من ${levelStart(next).toLocaleString('en')} نقطة`}</span></p></div>
          {owner && <div className="mt-4 flex flex-wrap items-center gap-2">
            <Btn aria-label="أنقص مستوى" onClick={() => step(-1)}><Minus size={18} aria-hidden /></Btn>
            <input type="range" min={1} max={100} value={next} aria-label="المستوى" onChange={(event) => setLevel(Number(event.target.value))} className="h-11 min-w-32 flex-1 accent-gold" />
            <Btn aria-label="زد مستوى" onClick={() => step(1)}><Plus size={18} aria-hidden /></Btn><Btn onClick={() => step(5)}>+5</Btn>
            <Btn look="gold" disabled={level === null || level === user.level} onClick={() => void act('POST', `/users/${pid}/level`, { level: next })}>احفظ المستوى</Btn>
          </div>}
        </Card>
        {owner && <Card title="الرصيد" icon={Coins}><Grant onGrant={async (body) => {
          const done = await act('POST', `/users/${pid}/grant`, body)
          void load()
          return done
        }} /></Card>}
        <Card title="منتجات المتجر" icon={Gift}>
          <div className="grid gap-x-8 sm:grid-cols-2">{ITEMS.map((item) => { const on = user.items.includes(item.id); return <Switch key={item.id} label={item.name} note={on ? 'مفتوح عنده' : 'مقفل'} on={on} disabled={!owner} onChange={(next) => void act('POST', `/users/${pid}/item`, { item: item.id, on: next })} /> })}</div>
        </Card>
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
        <Card title="حركات الرصيد" icon={ScrollText}>
          {money?.length === 0 && <p className="text-soft">ما فيه حركات.</p>}
          <ul tabIndex={0} aria-label="حركات الرصيد" className="max-h-80 divide-y divide-line/50 overflow-y-auto">{money?.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2.5"><span className="min-w-0"><span className="block break-words">{row.reason}</span><span className="block text-sm text-soft">{whenOf(row.created)}</span></span><span dir="ltr" className={`shrink-0 font-bold ${row.amount > 0 ? 'text-mint' : 'text-bad'}`}>{row.amount > 0 ? '+' : '-'}<Price currency={row.currency} amount={Math.abs(row.amount)} /></span></li>)}</ul>
        </Card>
        <Card title="البلاغات وإجراءات الإدارة" icon={Flag}>
          {user.reports.length + user.actions.length === 0 && <p className="text-soft">سجله نظيف. ما فيه بلاغات ولا إجراءات.</p>}
          <ul tabIndex={0} aria-label="البلاغات والإجراءات" className="max-h-80 divide-y divide-line/50 overflow-y-auto">
            {[...user.reports.map((row) => ({ key: `r${row.id}`, at: row.created, title: `بلاغ: ${KINDS[row.kind]}`, text: row.note, status: row.status as Status | null })), ...user.actions.map((row) => ({ key: `a${row.id}`, at: row.created, title: row.action, text: `${row.detail} (${row.staff})`, status: null }))]
              .sort((a, b) => b.at - a.at).map((row) => <li key={row.key} className="flex items-start justify-between gap-3 py-2.5"><span className="min-w-0"><strong className="block">{row.title}</strong><span className="block text-sm break-words text-soft">{whenOf(row.at)}{row.text && `، ${row.text}`}</span></span>{row.status && <State tone={TONE[row.status]}>{STATUS[row.status]}</State>}</li>)}
          </ul>
        </Card>
      </div>
      {ban && <BanSheet name={user.name} onClose={() => setBan(false)} onBan={(body) => (setBan(false), void act('POST', `/users/${pid}/ban`, body))} />}
    </>
  )
}

function Grant({ onGrant }: { onGrant: (body: { currency: string; amount: number; reason: string }) => Promise<boolean> }) {
  const [currency, setCurrency] = useState<'coins' | 'gems'>('coins')
  const [amount, setAmount] = useState('')
  const [sign, setSign] = useState<1 | -1>(1)
  const [busy, setBusy] = useState(false)
  return (
    <form className="flex flex-col gap-3" onSubmit={async (event) => {
      const form = event.currentTarget
      const { reason } = values(event)
      setBusy(true)
      if (await onGrant({ currency, amount: Number(amount) * sign, reason: reason! })) (form.reset(), setAmount(''))
      setBusy(false)
    }}>
      <div className="flex flex-wrap gap-2"><Filter label="العملة" value={currency} onChange={setCurrency} options={[['coins', 'عملات'], ['gems', 'جواهر']]} /><Filter label="العملية" value={sign === 1 ? 'add' : 'take'} onChange={(id) => setSign(id === 'add' ? 1 : -1)} options={[['add', 'إضافة'], ['take', 'خصم']]} /></div>
      <div className="flex flex-wrap items-end gap-2"><div className="min-w-32 flex-1"><Field label="المبلغ" name="amount" type="number" dir="ltr" required min={1} max={100000} value={amount} onChange={(event) => setAmount(event.target.value)} /></div>{[100, 500, 1000].map((n) => <Btn key={n} className="min-h-12!" onClick={() => setAmount(String(Number(amount) + n))}>+{n}</Btn>)}</div>
      <Field label="السبب" name="reason" required minLength={3} maxLength={200} hint="يظهر للمستخدم، وينحفظ في سجل الإدارة." />
      <Btn type="submit" look={sign === 1 ? 'gold' : 'red'} disabled={busy} className="min-h-12">{sign === 1 ? 'أضف الرصيد' : 'اخصم الرصيد'}</Btn>
    </form>
  )
}
