import { Bot, Copy, LogOut, MessageSquareText, WifiOff } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ITEMS } from '../../shared/catalog.ts'
import { DONE, HOME, type Move, rank, suit, TRACK } from '../../shared/jackaroo.ts'
import { PHRASES, type TableView } from '../../shared/protocol.ts'
import { CELLS, H, homeOf, SEAT_COLORS, spotAt, starPath, W } from '../board.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button, cardPhoto, IconButton, Price, Sheet } from '../ui.tsx'

const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
/** The file of a card in the deck, for example 'KH'. */
const photoOf = (card: number) => cardPhoto(`${RANKS[rank(card)]}${'SHDC'[suit(card)]}`)
const ABOUT = ['', 'خرّج حجر، أو امش 1 أو 11', 'امش 2', 'امش 3', 'ارجع 4', 'امش 5، أو قدّم حجر لاعب آخر 5', 'امش 6', 'امش 7، أو قسمها على حجرين', 'امش 8', 'امش 9', 'امش 10، أو احرق ورقة للاعب بعدك', 'بدّل حجرك مع حجر لاعب آخر', 'امش 12', 'خرّج حجر، أو امش 13 وكل من في الطريق يرجع']
const DID: Record<Move['kind'], string> = { out: 'خرّج حجر', walk: 'مشى', back: 'رجع 4', split: 'قسم السبعة', swap: 'بدّل حجرين', push: 'قدّم حجر 5', burn: 'حرق ورقة', discard: 'رمى ورقة' }
const keyOf = (seat: number, marble: number) => `${seat}-${marble}`

export function Table() {
  const { tableView: view, leaveTable } = useApp()
  const [leaving, setLeaving] = useState(false)
  if (!view) return <main role="status" className="grid min-h-dvh place-items-center text-soft">ندخل الطاولة</main>
  const playing = view.game && !view.result
  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col bg-linear-to-b from-violet-top via-violet to-violet-end pt-[env(safe-area-inset-top)] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between px-3">
        <IconButton label="اخرج من الطاولة" onClick={() => (playing ? setLeaving(true) : leaveTable())}><LogOut aria-hidden /></IconButton>
        <h1 className="font-bold">جاكارو<span className="font-normal text-soft">{view.mode === 'team' ? '، فريقين' : '، واحد ضد واحد'}</span></h1>
        <Talk />
      </header>
      {view.game ? <Match key={view.result ? 'end' : 'live'} view={view} /> : <Lobby view={view} />}
      {view.result && <Result view={view} />}
      {leaving && (
        <Sheet title="تخرج من المباراة؟" onClose={() => setLeaving(false)}>
          <p className="mb-4 text-soft">روبوت يكمل مكانك، ولا تحصل على جائزة.</p>
          <div className="flex gap-3">
            <Button className="flex-1" onClick={() => setLeaving(false)}>أكمل اللعب</Button>
            <Button className="flex-1" look="bad" onClick={leaveTable}>اخرج</Button>
          </div>
        </Sheet>
      )}
    </main>
  )
}

function Talk() {
  const table = useApp((app) => app.table)
  const [open, setOpen] = useState(false)
  return (
    <>
      <IconButton label="أرسل عبارة" onClick={() => setOpen(true)}><MessageSquareText aria-hidden /></IconButton>
      {open && (
        <Sheet title="قل شي" onClose={() => setOpen(false)}>
          <div className="grid grid-cols-2 gap-2">
            {PHRASES.map((text, phrase) => (
              <Button key={text} look="second" onClick={() => (table?.send('say', { phrase }), setOpen(false))}>{text}</Button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  )
}

function Lobby({ view }: { view: TableView }) {
  const { table, say, skew } = useApp()
  const left = useCountdown(view.deadline, skew)
  const places = view.mode === 'team' ? [0, 1, 2, 3] : [0, 2]
  return (
    <div className="flex flex-1 flex-col justify-center gap-6 px-5">
      {view.open ? (
        <p role="status" className="text-center text-lg">ندور لك لاعبين. إذا ما اكتملوا، نكمل بروبوتات بعد <strong className="tabular-nums">{left}</strong> ثانية.</p>
      ) : (
        <div className="text-center">
          <p className="text-soft">أرسل هذا الرمز لأصدقائك</p>
          <p dir="ltr" className="my-1 text-3xl font-extrabold tracking-wider text-brass select-all">{view.code}</p>
          <Button look="line" className="mx-auto" onClick={() => void navigator.clipboard.writeText(view.code).then(() => say('نسخنا الرمز.'), () => say('ما قدرنا ننسخ. اضغط مطولاً على الرمز.', true))}>
            <Copy size={18} aria-hidden />انسخ الرمز
          </Button>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3">
        {places.map((place) => {
          const seat = view.seats[place]
          return (
            <li key={place} className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl bg-violet-deep/70 p-3" style={{ borderBottom: `4px solid ${SEAT_COLORS[place]}` }}>
              {seat ? <><Avatar user={seat} /><span className="font-bold">{seat.name}</span></> : <span className="text-soft">مقعد فارغ</span>}
              {view.mode === 'team' && <span className="text-sm text-soft">الفريق {(place % 2) + 1}</span>}
            </li>
          )
        })}
      </ul>
      {!view.open && (view.host
        ? <Button onClick={() => table?.send('start')}>{view.seats.filter(Boolean).length === places.length ? 'ابدأ' : 'ابدأ، والباقي روبوتات'}</Button>
        : <p className="text-center text-soft">ننتظر صاحب الطاولة يبدأ.</p>)}
    </div>
  )
}

function useCountdown(deadline: number, skew: number) {
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(timer)
  }, [])
  return Math.max(0, Math.ceil((deadline - Date.now() - skew) / 1000))
}

function Match({ view }: { view: TableView }) {
  const { table, skew } = useApp()
  const game = view.game!
  const [card, setCard] = useState<number | null>(null)
  const [first, setFirst] = useState<string | null>(null)
  const [steps, setSteps] = useState<number | null>(null)
  const [second, setSecond] = useState<string | null>(null)
  const left = useCountdown(view.deadline, skew)
  const clear = () => (setFirst(null), setSteps(null), setSecond(null))
  useEffect(() => (setCard(null), clear()), [game.turnNo])

  const mine = game.turn === view.me && !view.result
  const spots = (move: Move) => move.to.map((spot) => keyOf(spot.seat, spot.marble))
  const stepsOf = (move: Move, key: string | null) => move.steps?.[spots(move).indexOf(key ?? '')]
  const ofCard = view.moves.filter((move) => move.card === card)
  // Each choice makes the list shorter, until one move stays.
  const plain = ofCard.filter((move) => move.to.length === 0)
  const withFirst = first ? ofCard.filter((move) => spots(move).includes(first)) : ofCard.filter((move) => move.to.length > 0)
  const lengths = first ? [...new Set(withFirst.map((move) => stepsOf(move, first)))].filter((n) => n !== undefined).sort((a, b) => a - b) : []
  const withSteps = steps !== null ? withFirst.filter((move) => stepsOf(move, first) === steps) : withFirst
  const rest = second ? withSteps.filter((move) => spots(move).includes(second)) : withSteps
  const needsSteps = first !== null && lengths.length > 1 && steps === null
  const chosen = rest.length === 1 && !needsSteps ? rest[0]! : null
  const pick = new Set(needsSteps ? [] : rest.flatMap(spots).filter((key) => rest.length > 1 && key !== first))
  const send = (move: Move) => table?.send('move', { turnNo: game.turnNo, index: view.moves.indexOf(move) })

  const turnName = view.seats[game.turn]?.name
  let hint = mine ? 'دورك. اختر ورقة.' : view.result ? '' : `دور ${turnName}`
  if (mine && card !== null) {
    if (plain[0]?.kind === 'discard') hint = 'ما عندك حركة. ارم ورقة.'
    else if (needsSteps) hint = 'كم خطوة لهذا الحجر؟'
    else if (chosen) hint = chosen.hits.length ? 'ترجّع حجر منافس أو شريك. أكيد؟' : ABOUT[rank(card)]!
    else if (first) hint = 'اختر الحجر الثاني.'
    else if (rest.length) hint = 'اختر الحجر من اللوح.'
    else hint = ABOUT[rank(card)]!
    if (card !== null && ofCard.length === 0) hint = 'هذه الورقة ما لها حركة الآن.'
  }

  return (
    <>
      <div className="min-h-0 flex-1 px-1">
        <Board
          view={view}
          left={left}
          pick={mine ? pick : new Set()}
          picked={[first, second].filter((key) => key !== null)}
          target={chosen}
          onPick={(key) => (first ? setSecond(key) : setFirst(key))}
        />
      </div>
      <div className="px-3">
        <p role="status" className={`flex min-h-10 items-center justify-center text-center font-bold ${mine ? 'text-brass' : 'text-soft'}`}>{hint}</p>
        <div dir="ltr" className="flex h-33 items-end justify-center pb-1">
          {view.hand.map((value, index) => (
            <PlayingCard key={value} card={value} place={index - (view.hand.length - 1) / 2} on={card === value} dim={!mine || !view.moves.some((move) => move.card === value)}
              onClick={() => mine && (clear(), setCard(card === value ? null : value))} />
          ))}
        </div>
        <div className="mt-2 flex min-h-12 justify-center gap-2">
          {needsSteps && lengths.map((n) => (
            <Button key={n} look="second" className="min-w-11 px-3" onClick={() => setSteps(n)}>{n}</Button>
          ))}
          {chosen && <Button className="flex-1" onClick={() => send(chosen)}>العب</Button>}
          {!first && plain.map((move) => (
            <Button key={move.kind} className="flex-1" look={rest.length ? 'second' : 'main'} onClick={() => send(move)}>
              {move.kind === 'burn' ? `احرق ورقة ${view.seats[nextOf(view, game.turn)]?.name}` : 'ارم الورقة'}
            </Button>
          ))}
          {first && !chosen && <Button look="line" onClick={clear}>غيّر الحجر</Button>}
        </div>
      </div>
    </>
  )
}
function nextOf(view: TableView, seat: number) {
  const places = view.mode === 'team' ? [0, 1, 2, 3] : [0, 2]
  return places[(places.indexOf(seat) + 1) % places.length]!
}

/** One card of the hand. `place` is its distance from the middle, so the hand opens like a fan. */
function PlayingCard({ card, place, on, dim, onClick }: { card: number; place: number; on: boolean; dim: boolean; onClick: () => void }) {
  const name = `${RANKS[rank(card)]} ${['سبيت', 'هارت', 'ديمن', 'كلفس'][suit(card)]}`
  return (
    <motion.button
      type="button"
      aria-label={`${name}. ${ABOUT[rank(card)]}`}
      aria-pressed={on}
      onClick={onClick}
      dir="ltr"
      layout="position"
      initial={{ y: -260, rotate: -40, opacity: 0 }}
      animate={{ y: on ? -14 : Math.abs(place) * 3, rotate: on ? 0 : place * 3, scale: on ? 1.06 : 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26, delay: on ? 0 : (place + 2) * 0.05 }}
      style={{ zIndex: on ? 1 : 0 }}
      className={`relative -mx-0.5 aspect-[264/383] w-20 shrink-0 rounded-[5px] bg-white shadow-[0_3px_10px_#0007] transition-[filter] ${on ? 'ring-3 ring-brass' : ''} ${dim ? 'brightness-60' : ''}`}
    >
      <img src={photoOf(card)} alt="" draggable={false} className="size-full" />
    </motion.button>
  )
}

function Board({ view, left, pick, picked, target, onPick }: {
  view: TableView; left: number; pick: Set<string>; picked: string[]; target: Move | null; onPick: (key: string) => void
}) {
  const { me, said } = useApp()
  const game = view.game!
  const placeOf = (seat: number) => (seat - view.me + 4) % 4
  const surface = ITEMS.find((item) => item.id === me?.board)?.color
  const { last } = view
  return (
    <svg viewBox={`-11 -12 ${W + 22} ${H + 28}`} className="mx-auto block h-full w-full" role="group" aria-label="لوح جاكارو">
      <defs>
        <radialGradient id="hole" cy="0.7"><stop offset="0.35" stopColor="#2a1208" /><stop offset="1" stopColor="#0c0403" /></radialGradient>
        <linearGradient id="light" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0.16" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.22" /></linearGradient>
        <clipPath id="edge"><rect x="-5" y="-5" width={W + 10} height={H + 10} rx="64" /></clipPath>
      </defs>
      {/* A thick wooden board, with a brass line. */}
      <rect x="-9" y="-5" width={W + 18} height={H + 18} rx="68" fill="#2a1106" />
      <rect x="-9" y="-9" width={W + 18} height={H + 18} rx="68" fill="#5c3015" stroke="#e8bb62" strokeWidth="1.5" />
      <g clipPath="url(#edge)">
        {surface ? <rect x="-5" y="-5" width={W + 10} height={H + 10} fill={surface} /> : <image href={art('plank')} x="-5" y="-5" width={W + 10} height={H + 10} preserveAspectRatio="none" />}
        <rect x="-5" y="-5" width={W + 10} height={H + 10} fill="url(#light)" />
      </g>
      <path d={starPath(W / 2, H / 2 - 4, 72)} fill="#4a2070" stroke="#e8bb62" strokeWidth="2.5" />
      {CELLS.map(({ x, y }, cell) => {
        const start = cell % (TRACK / 4) === 0
        return <circle key={cell} cx={x} cy={y} r={start ? 8.5 : 6.5} fill="url(#hole)" stroke={start ? SEAT_COLORS[(cell / (TRACK / 4) + view.me) % 4] : '#e2b76999'} strokeWidth={start ? 2.5 : 1} />
      })}
      {view.seats.map((seat, index) => {
        if (!seat) return null
        const place = placeOf(index)
        const color = SEAT_COLORS[index]!
        const { x, y } = homeOf(place)
        const turn = game.turn === index && !view.result
        const label = `${seat.name}${index === view.me ? ' (أنت)' : ''}`
        return (
          <g key={index}>
            {[0, 1, 2, 3].map((n) => {
              const lane = spotAt(place, DONE + n, n)
              const home = spotAt(place, HOME, n)
              return (
                <g key={n} fill="url(#hole)" stroke={color}>
                  <circle cx={lane.x} cy={lane.y} r="7.5" strokeWidth="1.5" />
                  <circle cx={home.x} cy={home.y} r="8.5" strokeOpacity="0.55" />
                </g>
              )
            })}
            <g transform={`translate(${x - 17} ${y - 63})`}><Avatar user={seat} size={34} /></g>
            {turn && <rect x={x - 26} y={y - 26} width="52" height="52" rx="18" fill="none" stroke={color} strokeWidth="2.5" />}
            <text x={x} y={y + 41} textAnchor="middle" fontSize="13" fontWeight="700" fill={turn ? color : '#f8efdf'}>{label.length > 15 ? `${label.slice(0, 14)}..` : label}</text>
            <text x={x} y={y + 56} textAnchor="middle" fontSize="11.5" fill="#ffeedd">
              {turn ? `${left} ث` : `${game.cards[index]} ورق`}{view.mode === 'team' && place === 2 ? '، شريكك' : ''}
            </text>
            {(seat.bot || !seat.online) && (seat.bot
              ? <Bot x={x + 28} y={y - 26} size={15} color="#eadff2" aria-label="روبوت" />
              : <WifiOff x={x + 28} y={y - 26} size={15} color="#ff9c9c" aria-label="غير متصل" />)}
          </g>
        )
      })}

      {last && (
        <g>
          {/* The card flies from the player to the middle. */}
          <motion.g key={last.id} initial={{ x: homeOf(placeOf(last.seat)).x - W / 2, y: homeOf(placeOf(last.seat)).y - H / 2, scale: 0.5, rotate: -160, opacity: 0 }} animate={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 20 }} style={{ transformOrigin: `${W / 2}px ${H / 2 - 12}px` }}>
            <rect x={W / 2 - 27.5} y={H / 2 - 51.5} width="55" height="78" rx="5" fill={SEAT_COLORS[last.seat]} />
            <image href={photoOf(last.move.card)} x={W / 2 - 25} y={H / 2 - 49} width="50" height="72.5" />
          </motion.g>
          <text x={W / 2} y={H / 2 + 42} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#f8efdf">
            {last.burned !== null ? `حرق ورقة ${RANKS[rank(last.burned)]}` : last.move.hits.length ? 'رجّع حجر للبيت' : last.move.kind === 'walk' ? `مشى ${last.move.steps?.[0] ?? ''}` : DID[last.move.kind]}
          </text>
        </g>
      )}

      {game.marbles.map((row, seat) => view.seats[seat] && row.map((p, marble) => {
        const key = keyOf(seat, marble)
        return (
          <Marble key={key} place={placeOf(seat)} p={p} marble={marble} look={seat} name={`حجر ${view.seats[seat]!.name}`}
            on={picked.includes(key)} onPick={pick.has(key) ? () => onPick(key) : undefined} />
        )
      }))}
      {target?.to.map((spot) => {
        const { x, y } = spotAt(placeOf(spot.seat), spot.p, spot.marble)
        return <circle key={keyOf(spot.seat, spot.marble)} cx={x} cy={y} r="11" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="4 3" pointerEvents="none" />
      })}
      {Object.entries(said).map(([seat, { text, id }]) => {
        const { x, y } = homeOf(placeOf(Number(seat)))
        return (
          <motion.g key={id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            <rect x={x - 52} y={y - 92} width="104" height="28" rx="14" fill="#e2b769" />
            <text x={x} y={y - 73} textAnchor="middle" fontSize="14" fontWeight="700" fill="#180b22">{PHRASES[text]}</text>
          </motion.g>
        )
      })}
    </svg>
  )
}

function Marble({ place, p, marble, look, name, on, onPick }: {
  place: number; p: number; marble: number; look: number; name: string; on: boolean; onPick?: () => void
}) {
  const before = useRef(p)
  const old = before.current
  useEffect(() => {
    before.current = p
  }, [p])
  // A normal walk goes cell by cell. Other moves go straight.
  const walks = old !== HOME && p > old && p - old <= 13
  const way = walks ? Array.from({ length: p - old + 1 }, (_, i) => spotAt(place, old + i, marble)) : [spotAt(place, p, marble)]
  const act = onPick && {
    role: 'button', tabIndex: 0, 'aria-label': name, style: { cursor: 'pointer' }, onClick: onPick,
    onKeyDown: (event: React.KeyboardEvent) => (event.key === 'Enter' || event.key === ' ') && onPick(),
  }
  return (
    <motion.g initial={false} animate={{ x: way.map((point) => point.x), y: way.map((point) => point.y) }} transition={{ duration: walks ? Math.min(0.9, way.length * 0.09) : 0.4, ease: walks ? 'linear' : 'easeInOut' }}>
      <g {...act}>
        {onPick && <><circle r="17" fill="transparent" /><motion.circle r="12" fill="none" stroke="#fff" strokeWidth="2" animate={{ scale: [0.85, 1.1, 0.85] }} transition={{ duration: 1.2, repeat: Infinity }} /></>}
        <ellipse cx="1.5" cy="3" rx="8.5" ry="8" fillOpacity="0.4" />
        {on && <circle r="10.5" fill="none" stroke="#fff" strokeWidth="2.5" />}
        <image href={art(`marble${look}`)} x="-9.5" y="-9.5" width="19" height="19" />
      </g>
    </motion.g>
  )
}

function Result({ view }: { view: TableView }) {
  const { table, leaveTable, joinTable } = useApp()
  const { winners, rewards } = view.result!
  const won = winners.includes(view.me)
  const reward = rewards[view.me]
  return (
    <Sheet title={won ? 'فزت! كفو' : 'خسرت هذه المرة'} onClose={leaveTable}>
      <p className="text-soft">الفائز: {winners.map((seat) => view.seats[seat]?.name).filter(Boolean).join(' و') || 'روبوت'}</p>
      {reward && (reward.coins || reward.xp)
        ? <p className="my-5 flex items-center justify-center gap-6 text-2xl"><Price currency="coins" amount={reward.coins} /><strong>{reward.xp} خبرة</strong></p>
        : <p className="my-5 text-center">ما فيه جائزة لهذه المباراة.</p>}
      <div className="flex gap-3">
        {view.open
          ? <Button className="flex-1" onClick={() => (leaveTable(), void joinTable({ mode: view.mode, quick: view.quick, open: true }))}>مباراة جديدة</Button>
          : view.host
            ? <Button className="flex-1" onClick={() => table?.send('again')}>نعيدها</Button>
            : <p className="flex flex-1 items-center text-soft">ننتظر صاحب الطاولة.</p>}
        <Button className="flex-1" look="line" onClick={leaveTable}>الرئيسية</Button>
      </div>
    </Sheet>
  )
}
