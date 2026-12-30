import { Bot, Check, KeyRound, Trophy, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { CHALLENGES, CHECKIN, CHECKIN_GEMS, WEEKLY_GEMS } from '../../shared/catalog.ts'
import type { Mode } from '../../shared/jackaroo.ts'
import type { UserCard } from '../../shared/protocol.ts'
import { api, type Me, type Post } from '../api.ts'
import { CELLS, H, SEAT_COLORS, W } from '../board.ts'
import { useApp } from '../store.ts'
import { Avatar, Button, Empty, Field, Price, Section, Sheet, Tabs } from '../ui.tsx'
import { Wordmark } from './Auth.tsx'

export function Games() {
  const me = useApp((app) => app.me)!
  const [posts, setPosts] = useState<Post[]>([])
  const [ranks, setRanks] = useState(false)
  useEffect(() => void api<Post[]>('GET', '/posts').then(setPosts, () => {}), [])
  return (
    <div className="flex flex-col gap-7">
      <header className="flex items-center justify-between gap-3">
        <h1><Wordmark className="text-xl text-brass" /></h1>
        <p className="flex gap-4"><Price currency="coins" amount={me.coins} /><Price currency="gems" amount={me.gems} /></p>
      </header>
      <Jackaroo />
      <Daily />
      <Section title="تحديات اليوم" side={<button type="button" className="flex min-h-11 items-center gap-1.5 font-bold text-brass" onClick={() => setRanks(true)}><Trophy size={18} aria-hidden />الترتيب</button>}>
        <Challenges />
      </Section>
      <Section title="الأخبار والفعاليات">
        {posts.length === 0 ? <Empty>ما فيه فعاليات الآن.</Empty> : (
          <ul className="flex flex-col gap-3">
            {posts.map((post) => (
              <li key={post.id} className="rounded-2xl bg-card p-4">
                <p className="text-sm text-soft">{post.kind === 'event' ? 'فعالية' : 'خبر'}{post.ends && `، تنتهي ${new Date(post.ends).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long' })}`}</p>
                <h3 className="font-bold">{post.title}</h3>
                <p className="whitespace-pre-line text-soft">{post.body}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
      {ranks && <Ranks onClose={() => setRanks(false)} />}
    </div>
  )
}

function Jackaroo() {
  const { joinTable, busy } = useApp()
  const [mode, setMode] = useState<Mode>('team')
  const [length, setLength] = useState<'quick' | 'full'>('quick')
  const [code, setCode] = useState<string | null>(null)
  const [help, setHelp] = useState(false)
  const quick = length === 'quick'
  return (
    <section className="relative -mx-4 overflow-hidden bg-lavender">
      <div aria-hidden className="sadu" />
      <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="absolute -end-20 -top-10 w-64 -rotate-12">
        {CELLS.map(({ x, y }, cell) => <circle key={cell} cx={x} cy={y} r="7" fill={cell % 5 === 0 ? SEAT_COLORS[(cell / 5) % 4] : '#2a1539'} />)}
      </svg>
      <div className="relative px-4 pt-6 pb-6">
        <h2 className="font-kufi text-6xl leading-tight font-bold">جاكارو</h2>
        <button type="button" className="min-h-11 font-bold text-brass underline underline-offset-4" onClick={() => setHelp(true)}>كيف ألعب؟</button>
        <div className="mt-6 flex flex-col gap-2">
          <Tabs label="عدد اللاعبين" value={mode} onChange={setMode} options={[['team', 'فريقين، 4'], ['solo', 'واحد ضد واحد']]} />
          <Tabs label="طول المباراة" value={length} onChange={setLength} options={[['quick', 'سريعة'], ['full', 'كاملة']]} />
        </div>
        <Button className="mt-4 w-full text-lg" disabled={busy} onClick={() => void joinTable({ mode, quick, open: true })}>العب الآن</Button>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Button look="second" className="flex-col gap-1 px-1 py-2 text-sm" disabled={busy} onClick={() => void joinTable({ mode, quick, open: false })}><Users size={20} aria-hidden />مع أصدقاء</Button>
          <Button look="second" className="flex-col gap-1 px-1 py-2 text-sm" disabled={busy} onClick={() => setCode('')}><KeyRound size={20} aria-hidden />عندي رمز</Button>
          <Button look="second" className="flex-col gap-1 px-1 py-2 text-sm" disabled={busy} onClick={() => void joinTable({ mode, quick, open: false, bots: true })}><Bot size={20} aria-hidden />تدريب</Button>
        </div>
      </div>
      <div aria-hidden className="sadu" />
      {code !== null && (
        <Sheet title="ادخل برمز" onClose={() => setCode(null)}>
          <form className="flex flex-col gap-4" onSubmit={(event) => (event.preventDefault(), void joinTable(code.trim()))}>
            <Field label="رمز الطاولة" dir="ltr" autoCapitalize="none" autoCorrect="off" autoComplete="off" required maxLength={20} value={code} onChange={(event) => setCode(event.target.value)} />
            <Button type="submit" disabled={busy}>ادخل</Button>
          </form>
        </Sheet>
      )}
      {help && <Sheet title="كيف ألعب جاكارو؟" onClose={() => setHelp(false)}><Help /></Sheet>}
    </section>
  )
}

const CARDS = [
  ['A', 'خرّج حجر، أو امش 1 أو 11'], ['K', 'خرّج حجر، أو امش 13. كل حجر في طريقه يرجع للبيت'], ['Q', 'امش 12'], ['J', 'بدّل حجرك مع حجر لاعب آخر'],
  ['10', 'امش 10، أو احرق ورقة للاعب بعدك ويضيع دوره'], ['7', 'امش 7، أو قسمها على حجرين'], ['5', 'امش 5، أو قدّم حجر لاعب آخر 5'], ['4', 'ارجع 4'], ['غيرها', 'امش بعدد الورقة'],
]
function Help() {
  return (
    <div className="flex flex-col gap-4 leading-relaxed">
      <p>وصّل كل أحجارك لممر الأمان قبل منافسك. في الفريقين، لازم أحجارك وأحجار شريكك.</p>
      <dl className="flex flex-col divide-y divide-line">
        {CARDS.map(([name, text]) => <div key={name} className="flex gap-4 py-2"><dt className="w-12 shrink-0 font-extrabold text-brass">{name}</dt><dd>{text}</dd></div>)}
      </dl>
      <ul className="flex list-disc flex-col gap-2 ps-5">
        <li>إذا وقفت على حجر، يرجع لبيته.</li>
        <li>الحجر على خانة بدايته محمي، وما أحد يعديه.</li>
        <li>ما تقدر تعدي حجرك أنت.</li>
        <li>الممر يحتاج العدد بالضبط.</li>
        <li>إذا ما عندك أي حركة، ترمي ورقة.</li>
        <li>إذا خلصت أحجارك، تلعب بأحجار شريكك.</li>
        <li>في المباراة السريعة، حجران من أحجارك واصلين من البداية.</li>
      </ul>
    </div>
  )
}

function Daily() {
  const { me, run, say, busy } = useApp()
  const { done, streak } = me!.checkin
  return (
    <Section title="حضورك اليومي" side={
      <Button className="min-h-11" look={done ? 'line' : 'main'} disabled={done || busy} onClick={() => void run(async () => {
        useApp.setState({ me: await api<Me>('POST', '/checkin') })
        say('أخذت مكافأة اليوم.')
      })}>{done ? 'حضرت اليوم' : 'احضر'}</Button>
    }>
      <ol className="grid grid-cols-7 gap-1.5">
        {CHECKIN.map((coins, day) => {
          const got = day < streak
          return (
            <li key={day} className={`flex flex-col items-center gap-1 rounded-xl py-2 text-sm ${got ? 'bg-brass text-night' : day === streak && !done ? 'bg-raised ring-2 ring-brass' : 'bg-card'}`}>
              <span>{day + 1}</span>
              {got ? <Check size={18} aria-label="حضرت" /> : <strong className="tabular-nums">{coins}</strong>}
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-sm text-soft">اليوم السابع معه {CHECKIN_GEMS} جواهر.</p>
    </Section>
  )
}

function Challenges() {
  const { me, run, say, busy } = useApp()
  return (
    <ul className="divide-y divide-line/60 rounded-2xl bg-card px-4">
      {CHALLENGES.map((challenge) => {
        const { n, claimed } = me!.challenges.find((state) => state.id === challenge.id)!
        const full = n >= challenge.goal
        return (
          <li key={challenge.id} className="flex min-h-16 items-center gap-3 py-2">
            <div className="flex-1">
              <p className="font-bold">{challenge.name}</p>
              <p className="flex items-center gap-3 text-sm text-soft"><span className="tabular-nums">{n} من {challenge.goal}</span><Price currency="coins" amount={challenge.coins} /></p>
            </div>
            {claimed ? <span className="text-mint">أخذتها</span> : full && (
              <Button className="min-h-11" disabled={busy} onClick={() => void run(async () => {
                useApp.setState({ me: await api<Me>('POST', '/challenge', { id: challenge.id }) })
                say(`أخذت ${challenge.coins} عملة.`)
              })}>خذها</Button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

type Row = Omit<UserCard, 'level' | 'rank'> & { score: number }
function Ranks({ onClose }: { onClose: () => void }) {
  const { run, me } = useApp()
  const [kind, setKind] = useState<'wins' | 'hearts'>('wins')
  const [data, setData] = useState<Record<'wins' | 'hearts', Row[]> | null>(null)
  useEffect(() => void run(async () => setData(await api('GET', '/ranks'))), [run])
  return (
    <Sheet title="الترتيب" onClose={onClose}>
      <Tabs label="نوع الترتيب" value={kind} onChange={setKind} options={[['wins', 'فوز الأسبوع'], ['hearts', 'القلوب']]} />
      <p className="my-3 text-sm text-soft">{kind === 'wins' ? `جوائز الأسبوع: ${WEEKLY_GEMS.join(' و')} جوهرة لأول 3. الأسبوع يبدأ الأحد.` : 'القلوب تجي من الهدايا.'}</p>
      {data && (data[kind].length === 0 ? <Empty>ما فيه أحد هنا. كن الأول!</Empty> : (
        <ol className="flex flex-col">
          {data[kind].map((row, index) => (
            <li key={row.pid}>
              <button type="button" disabled={row.pid === me!.pid} onClick={() => useApp.setState({ person: row.pid })} className="flex min-h-14 w-full items-center gap-3 text-start">
                <span className={`w-7 text-center font-extrabold tabular-nums ${index < 3 ? 'text-gold' : 'text-soft'}`}>{index + 1}</span>
                <Avatar user={row} size={38} /><span className="flex-1 truncate font-bold">{row.name}</span><span className="tabular-nums">{row.score.toLocaleString('en')}</span>
              </button>
            </li>
          ))}
        </ol>
      ))}
    </Sheet>
  )
}
