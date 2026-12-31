import { Check, ChevronLeft, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { CHALLENGES, CHECKIN, CHECKIN_GEMS, WEEKLY_GEMS } from '../../shared/catalog.ts'
import type { UserCard } from '../../shared/protocol.ts'
import { api, type Me, type Post, type RoomRow } from '../api.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button, Empty, PictureButton, Price, Section, Sheet, Tabs, type Tile, tileStyle, Top } from '../ui.tsx'

/** Only Jackaroo is ready. The other games are in the plan, and the tile says so. */
const GAMES: [name: string, picture: string, tile: Tile][] = [
  ['جاكارو', 'jackarooGame', 'blue'], ['كيرم', 'carrom', 'gold'], ['لودو', 'ludo', 'green'], ['بلوت', 'baloot', 'orange'], ['ألوان', 'colors', 'pink'],
  ['دومينو', 'domino', 'gold'], ['بلياردو', 'billiard', 'green'], ['سباق الهجن', 'camelRace', 'orange'], ['ألغاز', 'riddles', 'purple'], ['مين الجاسوس', 'spy', 'pink'],
]

export function Games() {
  const me = useApp((app) => app.me)!
  const { say, run, busy, joinVoice } = useApp()
  const [posts, setPosts] = useState<Post[]>([])
  const [rooms, setRooms] = useState<RoomRow[]>([])
  const [best, setBest] = useState<RankRow[]>([])
  const [open, setOpen] = useState<'ranks' | 'daily' | 'challenges' | 'more' | null>(null)
  useEffect(() => {
    void api<Post[]>('GET', '/posts').then(setPosts, () => {})
    void api<RoomRow[]>('GET', '/rooms').then(setRooms, () => {})
    void api<{ wins: RankRow[] }>('GET', '/ranks').then(({ wins }) => setBest(wins.slice(0, 3)), () => {})
  }, [])
  const close = () => setOpen(null)
  const event = posts.find((post) => post.kind === 'event')
  const news = posts.filter((post) => post !== event)
  const ready = CHALLENGES.some((challenge) => { const state = me.challenges.find(({ id }) => id === challenge.id); return state && !state.claimed && state.n >= challenge.goal })
  const tile = ([name, picture, color]: (typeof GAMES)[number], small = false) => (
    <GameTile key={name} name={name} picture={picture} color={color} small={small} soon={name !== 'جاكارو'}
      onClick={() => (name === 'جاكارو' ? (useApp.setState({ lobby: true }), scrollTo(0, 0)) : say(`${name} قريباً.`))} />
  )
  return (
    <>
      <Top side={<>
        <PictureButton picture="giftBox" label="التحديات" dot={ready} onClick={() => setOpen('challenges')} />
        <PictureButton picture="trophy" label="الترتيب" onClick={() => setOpen('ranks')} />
        <PictureButton picture="calendar" label="الحضور اليومي" dot={!me.checkin.done} onClick={() => setOpen('daily')} />
      </>}>
        <h1 className="sr-only">وناسة بلاي</h1>
        <Balance />
      </Top>
      <div className="flex flex-col gap-6 px-4 pt-3 pb-6">
        <section aria-label="ألعاب">
          <h2 className="mb-2 text-lg font-bold">ألعاب</h2>
          <div className="grid grid-cols-3 gap-x-3 gap-y-4">
            {GAMES.slice(0, 5).map((game) => tile(game))}
            <button type="button" onClick={() => setOpen('more')} className="relative grid aspect-[5/6] content-end overflow-hidden rounded-2xl p-2 active:translate-y-0.5" style={tileStyle('purple')}>
              <span aria-hidden className="absolute inset-x-2 top-2 grid grid-cols-2 place-items-center gap-1.5">
                {['camelRace', 'spy', 'riddles', 'domino'].map((name) => <span key={name} className="grid size-10 place-items-center rounded-full bg-white/75"><img src={art(name)} alt="" className="size-9" /></span>)}
              </span>
              <span className="outlined relative text-center text-[1.35rem] leading-tight">المزيد</span>
            </button>
          </div>
        </section>
        {event && (
          <article className="paper flex items-center gap-3 rounded-2xl p-4 shadow-[0_3px_0_#8a5a80]">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-brass">فعالية{event.ends && `، تنتهي ${dayOf(event.ends)}`}</p>
              <h2 className="text-lg font-bold">{event.title}</h2>
              <p className="whitespace-pre-line text-soft">{event.body}</p>
            </div>
            <img src={art('tent')} alt="" className="size-24 shrink-0" />
          </article>
        )}
        <Podium best={best} onOpen={() => setOpen('ranks')} />
        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">الدردشة واللعب</h2>
            <button type="button" className="flex min-h-11 items-center text-soft" onClick={() => useApp.setState({ tab: 'rooms' })}>المزيد<ChevronLeft size={16} aria-hidden /></button>
          </div>
          {rooms.length === 0 && <p className="rounded-xl bg-black/15 px-4 py-5 text-center text-soft">ما فيه غرف الآن. افتح غرفتك من قسم الغرف.</p>}
          <ul className="flex flex-col gap-3">
            {rooms.slice(0, 5).map((room) => (
              <li key={room.id}>
                <button type="button" disabled={busy} onClick={() => (room.secret && !room.mine ? useApp.setState({ tab: 'rooms' }) : void run(() => joinVoice(room.id)))}
                  className="paper relative flex w-full items-center gap-4 rounded-xl px-4 py-3 text-start shadow-[0_3px_0_#8a5a80] active:translate-y-0.5">
                  <Avatar user={room.owner} size={58} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-bold">{room.name}</span><span className="block truncate text-sm text-soft">تفاعل الغرفة: <strong className="text-brass">{room.heat}</strong></span></span>
                  <span className="absolute end-0 top-0 flex items-center gap-1 rounded-ss-none rounded-se-xl rounded-es-xl bg-raised px-3 py-0.5 text-sm font-bold tabular-nums"><Users size={13} aria-label="الحضور" />{room.people}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        {news.length > 0 && (
          <Section title="الأخبار والفعاليات">
            <ul className="flex flex-col gap-3">
              {news.map((post) => (
                <li key={post.id} className="paper rounded-xl p-4">
                  <p className="text-sm text-soft">{post.kind === 'event' ? 'فعالية' : 'خبر'}{post.ends && `، تنتهي ${dayOf(post.ends)}`}</p>
                  <h3 className="font-bold">{post.title}</h3>
                  <p className="whitespace-pre-line text-soft">{post.body}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
      {open === 'ranks' && <Ranks onClose={close} />}
      {open === 'daily' && <Daily onClose={close} />}
      {open === 'challenges' && <Sheet title="تحديات اليوم" onClose={close}><Challenges /></Sheet>}
      {open === 'more' && <Sheet title="المزيد من الألعاب" onClose={close}><div className="grid grid-cols-3 gap-x-3 gap-y-4 pb-2">{GAMES.slice(5).map((game) => tile(game, true))}</div></Sheet>}
    </>
  )
}

const dayOf = (time: number) => new Date(time).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long' })
/** The week ends when Sunday starts in Riyadh. */
function weekLeft() {
  const days = 7 - new Date(Date.now() + 3 * 3_600_000).getUTCDay()
  return days === 1 ? 'آخر يوم' : days === 2 ? 'باقي يومين' : `باقي ${days} أيام`
}

/** The best 3 of the week on a wooden podium. An empty step invites the person. */
function Podium({ best, onOpen }: { best: RankRow[]; onOpen: () => void }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">أبطال الأسبوع</h2><span className="text-soft">{weekLeft()}</span></div>
      <button type="button" onClick={onOpen} className="relative block w-full overflow-hidden rounded-2xl bg-cover bg-center shadow-[0_3px_0_#2a1408] active:translate-y-0.5" style={{ backgroundImage: `linear-gradient(#1c0c0466, #1c0c0499), url(${art('plank')})` }}>
        <span aria-hidden className="sadu block h-4 w-full" />
        <span className="grid grid-cols-3 items-end gap-2 px-3 pt-4">
          {[1, 0, 2].map((place) => {
            const row = best[place]
            return (
              <span key={place} className="flex min-w-0 flex-col items-center">
                {row ? <Avatar user={row} size={place ? 52 : 66} /> : <span className={`grid place-items-center rounded-full border-2 border-dashed border-white/60 font-bold ${place ? 'size-13' : 'size-16.5'}`}>؟</span>}
                <span className="mt-1 w-full truncate font-bold">{row?.name ?? 'مكانك هنا'}</span>
                <span className="text-sm text-white/85">{row ? `${row.score} فوز` : 'العب وفز'}</span>
                <span className={`paper mt-2 flex w-full flex-col items-center justify-center rounded-t-lg bg-heat text-heat-ink ${['h-22', 'h-16', 'h-13'][place]}`}>
                  <span className="sr-only">المركز</span><strong className={`leading-none ${place ? 'text-xl' : 'text-3xl'}`}>{place + 1}</strong>
                  <Price currency="gems" amount={WEEKLY_GEMS[place]!} className="mt-1 text-sm" />
                </span>
              </span>
            )
          })}
        </span>
      </button>
    </section>
  )
}

export function Balance() {
  const me = useApp((app) => app.me)!
  return (
    <p className="flex gap-2 text-sm">
      <Price currency="coins" amount={me.coins} className="rounded-full bg-black/25 py-0.5 ps-1 pe-3" />
      <Price currency="gems" amount={me.gems} className="rounded-full bg-black/25 py-0.5 ps-1 pe-3" />
    </p>
  )
}

function GameTile({ name, picture, color, soon, small, onClick }: { name: string; picture: string; color: Tile; soon: boolean; small: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="relative grid aspect-[5/6] content-end overflow-hidden rounded-2xl p-1.5 active:translate-y-0.5" style={tileStyle(color)}>
      <svg aria-hidden viewBox="0 0 100 120" className="absolute inset-0 size-full fill-white/35"><path d="M16 14l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1zM86 62l2.500 5.500 6 1-4.500 4 1 6-5-3-5 3 1-6-4.500-4 6-1z" /><circle cx="86" cy="16" r="2.500" /><circle cx="10" cy="66" r="2" /></svg>
      <span aria-hidden className="shine" />
      <img src={art(picture)} alt="" className="floaty absolute inset-x-0 top-0 w-full" style={{ animationDelay: `${name.length * -0.6}s` }} />
      <span className={`outlined relative text-center leading-tight ${small ? 'text-base' : name.length > 6 ? 'text-lg' : 'text-[1.5rem]'}`}>{name}</span>
      {soon && <span className="absolute end-0 top-0 rounded-es-xl bg-plum-ink/85 px-2 py-0.5 text-xs font-bold text-white">قريباً</span>}
    </button>
  )
}

/** The check-in of 7 days. */
export function Daily({ onClose }: { onClose: () => void }) {
  const { me, run, busy } = useApp()
  const { done, streak } = me!.checkin
  return (
    <Sheet title="مكافأة الحضور اليومي" onClose={onClose}>
      <p className="mb-3 text-soft">احضر 7 أيام متتالية. اليوم السابع معه {CHECKIN_GEMS} جواهر.</p>
      <ol className="grid grid-cols-3 gap-2.5">
        {CHECKIN.map((coins, day) => {
          const got = day < streak
          const next = day === streak && !done
          return (
            <li key={day} className={`relative flex flex-col items-center gap-1 overflow-hidden rounded-xl bg-raised/70 pt-7 pb-2 ${day === 6 ? 'col-span-3' : ''} ${next ? 'ring-2 ring-brass' : ''}`}>
              <span className="absolute end-0 top-0 rounded-es-lg bg-day px-2 text-sm font-bold text-day-ink">يوم {day + 1}</span>
              <span className="relative">
                <Coins n={day + 1} dim={got} />
                {got && <Check size={26} strokeWidth={3} aria-label="حضرت" className="absolute inset-x-0 bottom-2 mx-auto rounded-full bg-white p-1 text-brass" />}
              </span>
              <strong className="tabular-nums">{coins} عملة{day === 6 && ` و${CHECKIN_GEMS} جواهر`}</strong>
            </li>
          )
        })}
      </ol>
      <Button className="mt-4 w-full" disabled={done || busy} onClick={() => void run(async () => {
        useApp.setState({ me: await api<Me>('POST', '/checkin') })
      })}>{done ? 'حضرت اليوم' : 'احضر'}</Button>
    </Sheet>
  )
}

/** The stack of coins grows each day. Day 7 also has a gem. */
const Coins = ({ n, dim }: { n: number; dim: boolean }) => (
  <span aria-hidden className={`relative block h-16 ${n === 7 ? 'w-44' : 'w-16'} ${dim ? 'opacity-35' : ''}`}>
    {Array.from({ length: n }, (_, i) => {
      const column = n === 7 ? Math.floor(i / 3) : n > 3 ? i % 2 : 0
      const row = n === 7 ? i % 3 : n > 3 ? Math.floor(i / 2) : i
      return <img key={i} src={art('coin')} alt="" className="absolute size-10" style={{ bottom: row * 9, left: n === 7 ? 8 + column * 34 : n > 3 ? column * 24 : 12 }} />
    })}
    {n === 7 && <img src={art('gem')} alt="" className="absolute right-0 bottom-1 size-14" />}
  </span>
)

export function Challenges() {
  const { me, run, busy } = useApp()
  return (
    <ul className="divide-y divide-line/60 rounded-xl bg-card px-4">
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
              })}>خذها</Button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export type RankRow = Omit<UserCard, 'level' | 'rank'> & { score: number }
export function Ranks({ onClose, first = 'wins' }: { onClose: () => void; first?: 'wins' | 'hearts' }) {
  const { run, me } = useApp()
  const [kind, setKind] = useState<'wins' | 'hearts'>(first)
  const [data, setData] = useState<Record<'wins' | 'hearts', RankRow[]> | null>(null)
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
