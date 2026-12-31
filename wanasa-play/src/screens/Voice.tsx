import { ChevronDown, Gift, PhoneOff, Send, Users } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { GIFTS } from '../../shared/catalog.ts'
import { MICS, REACTS, type VoiceGuest } from '../../shared/protocol.ts'
import { GiftIcon, HouseIcon, LockIcon, MicIcon, SeatRing } from '../icons.tsx'
import { useApp } from '../store.ts'
import { Avatar, Button, art, GIFT_ART, IconButton, Price, reactPhoto, Sheet } from '../ui.tsx'

/** The place of each lantern in the picture of the room, in percent. */
const LANTERNS = [[10.8, 54.2], [35.7, 54.6], [83.4, 54.2]]

export function VoiceScreen() {
  const { voice, voiceView: view, voiceChat, leaveVoice, link, say, reacts } = useApp()
  const [speaking, setSpeaking] = useState(new Set<string>())
  const [blocked, setBlocked] = useState(false)
  const [guest, setGuest] = useState<string | null>(null)
  const [gift, setGift] = useState<string | null>(null)
  /** The last gift, for the button that sends it again. */
  const [again, setAgain] = useState<{ pid: string; gift: string; n: number } | null>(null)
  const [people, setPeople] = useState(false)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!link) return
    link.onSpeaking = setSpeaking
    link.onBlocked = () => setBlocked(true)
    return () => {
      link.onSpeaking = () => {}
    }
  }, [link])
  useEffect(() => void end.current?.scrollIntoView({ block: 'end' }), [voiceChat.length])
  useEffect(() => {
    if (!again) return
    const timer = setTimeout(() => setAgain(null), 5000)
    return () => clearTimeout(timer)
  }, [again])
  if (!view || !voice) return <main role="status" className="grid min-h-dvh place-items-center text-soft">ندخل الغرفة</main>

  const me = view.guests.find((other) => other.session === view.me)
  const host = view.guests.find((other) => other.owner)
  const chosen = view.guests.find((other) => other.pid === guest)
  async function sit(mic: number) {
    try {
      await link!.openMic()
      voice!.send('mic', { mic })
    } catch {
      say('اسمح بالمايك من إعدادات الجوال، ثم حاول مرة أخرى.', true)
    }
  }
  function give(pid: string, id: string) {
    voice!.send('gift', { pid, gift: id })
    setAgain((old) => ({ pid, gift: id, n: (old?.n ?? 0) + 1 }))
  }
  return (
    <main className="relative isolate mx-auto flex h-dvh max-w-md flex-col bg-room pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {/* The box keeps the shape of the picture, so each light stays on its lantern. */}
        <div className="absolute bottom-0 left-1/2 aspect-9/16 h-full min-w-full -translate-x-1/2">
          <img src={art('room')} alt="" className="size-full object-cover" />
          {LANTERNS.map(([left, top], index) => <span key={left} className="lantern absolute" style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${index * -1.3}s` }} />)}
        </div>
        <div className="absolute inset-0 bg-linear-to-b from-black/50 via-black/10 to-black/55" />
      </div>
      <header className="flex items-center gap-2 px-3">
        <div className="flex min-w-0 items-center gap-2 rounded-full bg-black/40 py-1 ps-1 pe-4">
          {host ? <Avatar user={host} size={40} /> : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pink"><MicIcon size={20} /></span>}
          <span className="min-w-0"><h1 className="truncate leading-tight font-bold">{view.name}</h1><span className="block text-xs text-soft">رقم الغرفة {view.id}</span></span>
        </div>
        <span className="ms-auto flex shrink-0 gap-1">
          <button type="button" className="flex min-h-11 items-center gap-1.5 rounded-full bg-black/40 px-3 tabular-nums" onClick={() => setPeople(true)}><Users size={18} aria-label="الحضور" />{view.guests.length}</button>
          <IconButton label="صغّر الغرفة" className="rounded-full bg-black/40" onClick={() => useApp.setState({ voiceOpen: false })}><ChevronDown aria-hidden /></IconButton>
          <IconButton label="اخرج من الغرفة" className="rounded-full bg-black/40 text-bad" onClick={leaveVoice}><PhoneOff size={20} aria-hidden /></IconButton>
        </span>
      </header>
      {blocked && <Button look="second" className="mx-4 mt-2" onClick={() => (link?.unblock(), setBlocked(false))}>اضغط لتشغيل الصوت</Button>}

      <ul className="grid grid-cols-4 gap-x-2 gap-y-5 px-4 pt-6 pb-5">
        {Array.from({ length: MICS }, (_, mic) => {
          const seated = view.guests.find((other) => other.mic === mic)
          const shut = view.locked.includes(mic)
          return (
            <li key={mic} data-seat={seated?.pid} className="relative flex flex-col items-center gap-1.5">
              {seated && <Floating reacts={reacts.filter((item) => item.pid === seated.pid)} />}
              {seated ? (
                <button type="button" onClick={() => setGuest(seated.pid)} className="flex flex-col items-center gap-1.5">
                  <span className={`relative rounded-full transition-shadow ${speaking.has(seated.session) ? 'talking shadow-[0_0_0_4px_#67d9a8]' : ''}`}>
                    <Avatar user={seated} size={68} />
                    <span className={`absolute -end-1 -bottom-0.5 grid size-6 place-items-center rounded-full bg-mic/85 ${seated.muted || seated.silenced ? 'text-mic-off' : 'text-mic-on'}`}>
                      {seated.muted || seated.silenced ? <MicIcon off size={15} label="المايك مغلق" /> : <MicIcon size={15} label="المايك مفتوح" />}
                    </span>
                  </span>
                  <span className="flex max-w-20 items-center gap-1 text-sm font-bold">{seated.owner && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-host"><HouseIcon label="صاحب الغرفة" /></span>}<span className="truncate">{seated.name}</span></span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    aria-label={shut ? `مقعد ${mic + 1} مقفل` : `اجلس على مقعد ${mic + 1}`}
                    disabled={shut && !view.owner}
                    onClick={() => (view.owner && (shut || me?.mic !== -1) ? voice.send('lockMic', { mic }) : void sit(mic))}
                    className={`grid size-[68px] place-items-center rounded-full text-white transition-[scale] active:scale-95 ${shut ? 'bg-white/12 text-white/45' : 'bg-black/30'}`}
                  >{shut ? <LockIcon /> : <SeatRing />}</button>
                  <span className="text-sm text-soft">{shut ? 'مقفل' : `مقعد ${mic + 1}`}</span>
                </>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex min-h-0 flex-1 flex-col items-start gap-1.5 overflow-y-auto px-3" role="log" aria-label="دردشة الغرفة" tabIndex={0}>
        {view.notice && <p className="max-w-[88%] rounded-xl bg-black/45 px-3 py-2"><strong className="block text-sm text-soft">إعلان الغرفة</strong>{view.notice}</p>}
        <p className="max-w-[88%] rounded-xl bg-black/45 px-3 py-2 text-sm text-soft">الصوت مباشر ولا يُسجَّل. احترم الموجودين، وبلّغ عن أي مخالفة.</p>
        {voiceChat.map((message, index) => (
          <p key={index} className={`max-w-[88%] rounded-xl bg-black/45 px-3 py-1.5 break-words ${message.kind === 'gift' ? 'font-bold text-gold' : ''}`}>
            <button type="button" className="font-bold text-brass" onClick={() => setGuest(message.from.pid)}>{message.from.name}</button>
            {message.kind === 'gift' ? ` أهدى ${message.to} ${GIFTS.find((item) => item.id === message.gift)?.name}` : `: ${message.text}`}
          </p>
        ))}
        <div ref={end} />
      </div>

      <div className="relative flex justify-between px-3 pt-1.5" role="group" aria-label="تفاعل">
        <Floating reacts={reacts.filter((item) => !view.guests.some((other) => other.pid === item.pid && other.mic >= 0))} />
        {REACTS.map((react) => (
          <motion.button key={react} type="button" aria-label={REACT_NAMES[react]} whileTap={{ scale: 1.45, rotate: -12 }} className="grid size-11 place-items-center" onClick={() => voice.send('react', { react })}><img src={reactPhoto(react)} alt="" className="size-8" /></motion.button>
        ))}
      </div>
      <form className="flex items-center gap-2 px-3 pt-1" onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return
        voice.send('chat', { text })
        setText('')
      }}>
        {me && me.mic >= 0 ? (
          <>
            <IconButton label={me.muted ? 'افتح المايك' : 'أغلق المايك'} disabled={me.silenced} className={me.muted || me.silenced ? 'rounded-full bg-black/50 text-bad' : 'rounded-full bg-mint text-night'} onClick={() => voice.send('mute', { on: !me.muted })}>
              {me.muted || me.silenced ? <MicIcon off /> : <MicIcon />}
            </IconButton>
            <Button look="line" className="min-h-11 border-white/50 bg-black/30 px-3" onClick={() => voice.send('mic', { mic: -1 })}>انزل</Button>
          </>
        ) : null}
        <input aria-label="اكتب رسالة" placeholder="اكتب رسالة" value={text} maxLength={300} onChange={(event) => setText(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-full bg-white/20 px-5 placeholder:text-soft" />
        {text.trim() ? <IconButton type="submit" label="أرسل" className="rounded-full bg-brass text-night"><Send size={20} aria-hidden className="-scale-x-100" /></IconButton>
          : <IconButton label="أرسل هدية" className="rounded-full bg-pink" onClick={() => setPeople(true)}><GiftIcon /></IconButton>}
      </form>

      <AnimatePresence>{again && !gift && !people && view.guests.some((other) => other.pid === again.pid) && <Again gift={again.gift} n={again.n} onClick={() => give(again.pid, again.gift)} />}</AnimatePresence>
      {people && (
        <Sheet title="الحضور" onClose={() => setPeople(false)}>
          <ul>{view.guests.map((other) => (
            <li key={other.session} className="flex min-h-14 items-center gap-3">
              <Avatar user={other} size={40} /><span className="flex-1 truncate font-bold">{other.name}{other.session === view.me && ' (أنت)'}</span>
              {other.session !== view.me && <><IconButton label={`أهدِ ${other.name}`} className="text-gold" onClick={() => (setPeople(false), setGift(other.pid))}><Gift aria-hidden /></IconButton>
                <Button look="second" className="min-h-11" onClick={() => (setPeople(false), setGuest(other.pid))}>الملف</Button></>}
            </li>
          ))}</ul>
        </Sheet>
      )}
      {chosen && chosen.session !== view.me && !gift && (
        <GuestSheet guest={chosen} owner={view.owner} onClose={() => setGuest(null)} onGift={() => (setGuest(null), setGift(chosen.pid))} />
      )}
      {gift && <GiftSheet to={view.guests.find((other) => other.pid === gift)?.name ?? ''} onClose={() => setGift(null)} onSend={(id) => give(gift, id)} />}
    </main>
  )
}

const REACT_NAMES = { heart: 'قلب', fire: 'نار', clap: 'تصفيق', laugh: 'ضحك', wow: 'إعجاب', party: 'احتفال' }
/** The quick pictures go up from the person who sent them. */
const Floating = ({ reacts }: { reacts: { id: number; react: string }[] }) => (
  <span aria-hidden className="pointer-events-none absolute inset-x-0 top-4 z-10 grid justify-items-center">
    {reacts.map(({ id, react }) => (
      <motion.img key={id} src={reactPhoto(react)} alt="" className="col-start-1 row-start-1 size-12"
        initial={{ y: 0, scale: 0.2, opacity: 0 }} animate={{ y: [0, -40, -120], x: [0, (id % 5) * 9 - 18, (id % 3) * 16 - 16], scale: [0.2, 1.3, 0.9], opacity: [0, 1, 0], rotate: [0, (id % 2 ? 14 : -14), 0] }} transition={{ duration: 2.2, ease: 'easeOut' }} />
    ))}
  </span>
)

function GuestSheet({ guest, owner, onClose, onGift }: { guest: VoiceGuest; owner: boolean; onClose: () => void; onGift: () => void }) {
  const voice = useApp((app) => app.voice)!
  return (
    <Sheet title={guest.name} onClose={onClose}>
      <div className="flex flex-col gap-2">
        <Button onClick={onGift}><Gift size={20} aria-hidden />أرسل هدية</Button>
        <Button look="second" onClick={() => (onClose(), useApp.setState({ person: guest.pid }))}>افتح الملف أو بلّغ</Button>
        {owner && (
          <div className="grid grid-cols-2 gap-2">
            <Button look="line" onClick={() => voice.send('silence', { pid: guest.pid, on: !guest.silenced })}>{guest.silenced ? 'اسمح بالكلام' : 'اكتم المايك'}</Button>
            <Button look="bad" onClick={() => (voice.send('remove', { pid: guest.pid }), onClose())}>أخرجه من الغرفة</Button>
          </div>
        )}
      </div>
    </Sheet>
  )
}

/** What each gift does in its show. */
const ABOUT_GIFT: Record<string, string> = {
  dates: 'الدلة تصب القهوة قدام الجميع.', rose: 'تتمايل الوردة وينزل الورد.', oud: 'يطلع البخور ويعطر المجلس.',
  falcon: 'وسام الصقر يطير ثم ينزل.', tent: 'تنصب الخيمة تحت النجوم.', palace: 'يطلع القصر من الرمل، ومعه ألعاب نارية.',
}

/** The person chooses a gift, looks at it, then sends it. */
export function GiftSheet({ to, onClose, onSend }: { to: string; onClose: () => void; onSend: (gift: string) => void }) {
  const me = useApp((app) => app.me)!
  const [id, setId] = useState<string>(GIFTS[1].id)
  const chosen = GIFTS.find((gift) => gift.id === id)!
  const missing = chosen.amount - me[chosen.currency]
  return (
    <Sheet title={`هدية إلى ${to}`} onClose={onClose}>
      <div className="relative -mx-5 -mt-1 mb-3 flex h-40 items-center gap-2 overflow-hidden bg-linear-to-l from-room to-violet-deep px-4 text-white">
        <span aria-hidden className="rays absolute -end-16 -top-20 size-80" />
        <motion.img key={id} src={art(GIFT_ART[id]!)} alt="" className="relative order-2 ms-auto size-36" initial={{ scale: 0.5, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} />
        <div className="relative min-w-0"><p className="text-xl font-extrabold">{chosen.name}</p><p className="text-pretty text-white/85">{ABOUT_GIFT[id]}</p></div>
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="الهدايا">
        {GIFTS.map((gift) => (
          <button key={gift.id} type="button" aria-pressed={gift.id === id} onClick={() => setId(gift.id)} className={`flex flex-col items-center gap-1 rounded-2xl bg-raised px-1 py-2 transition-[scale,box-shadow] active:scale-95 ${gift.id === id ? 'ring-3 ring-brass' : ''}`}>
            <img src={art(GIFT_ART[gift.id]!)} alt="" className={`size-16 ${gift.id === id ? 'floaty' : ''}`} /><span className="text-sm font-bold">{gift.name}</span><Price currency={gift.currency} amount={gift.amount} />
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="flex flex-col text-sm text-soft">رصيدك<span className="flex gap-3 text-base text-ink"><Price currency="coins" amount={me.coins} /><Price currency="gems" amount={me.gems} /></span></p>
        <Button className="min-w-44" disabled={missing > 0} onClick={() => (onSend(id), onClose())}>{missing > 0 ? `ينقصك ${missing.toLocaleString('en')}` : 'أرسل الهدية'}</Button>
      </div>
    </Sheet>
  )
}

/** A large button that sends the same gift again. It goes away after 5 seconds. */
function Again({ gift, n, onClick }: { gift: string; n: number; onClick: () => void }) {
  return (
    <motion.button type="button" aria-label={`كرر ${GIFTS.find((item) => item.id === gift)?.name}`} onClick={onClick} whileTap={{ scale: 0.86 }}
      initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}
      className="absolute end-3 bottom-32 z-10 grid size-24 place-items-center rounded-full bg-pink shadow-[0_6px_24px_#0009]">
      <svg key={n} aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="46" fill="none" stroke="#ffd37a" strokeWidth="6" pathLength="1" strokeDasharray="1" className="drain" /></svg>
      <img src={art(GIFT_ART[gift]!)} alt="" className="size-12" /><span className="-mt-4 font-extrabold">كرر</span>
    </motion.button>
  )
}
