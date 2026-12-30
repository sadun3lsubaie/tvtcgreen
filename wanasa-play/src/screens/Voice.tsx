import { ChevronDown, Gift, PhoneOff, Send, Users } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { GIFTS } from '../../shared/catalog.ts'
import { MICS, type VoiceGuest, type VoiceMessage } from '../../shared/protocol.ts'
import { GiftIcon, HouseIcon, LockIcon, MicIcon, SeatRing } from '../icons.tsx'
import { useApp } from '../store.ts'
import { Avatar, Button, art, GIFT_ART, IconButton, Price, Sheet } from '../ui.tsx'

export function VoiceScreen() {
  const { voice, voiceView: view, voiceChat, leaveVoice, link, say } = useApp()
  const [speaking, setSpeaking] = useState(new Set<string>())
  const [blocked, setBlocked] = useState(false)
  const [guest, setGuest] = useState<string | null>(null)
  const [gift, setGift] = useState<string | null>(null)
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
  return (
    <main className="relative isolate mx-auto flex h-dvh max-w-md flex-col bg-room pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <img src={art('night')} alt="" className="pointer-events-none absolute inset-0 -z-10 size-full object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-black/25 via-black/35 to-black/70" />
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
            <li key={mic} className="flex flex-col items-center gap-1.5">
              {seated ? (
                <button type="button" onClick={() => setGuest(seated.pid)} className="flex flex-col items-center gap-1.5">
                  <span className={`relative rounded-full transition-shadow ${speaking.has(seated.session) ? 'shadow-[0_0_0_4px_#67d9a8]' : ''}`}>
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

      <form className="flex items-center gap-2 px-3 pt-2" onSubmit={(event) => {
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

      <GiftShow message={voiceChat.at(-1)} />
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
      {gift && <GiftSheet to={view.guests.find((other) => other.pid === gift)?.name ?? ''} onClose={() => setGift(null)} onSend={(id) => voice.send('gift', { pid: gift, gift: id })} />}
    </main>
  )
}

/** Shows a new gift large, for a short time. */
function GiftShow({ message }: { message?: VoiceMessage }) {
  const [shown, setShown] = useState<VoiceMessage | null>(null)
  useEffect(() => {
    if (message?.kind !== 'gift' || Date.now() - message.at > 5000) return
    setShown(message)
    const timer = setTimeout(() => setShown(null), 2600)
    return () => clearTimeout(timer)
  }, [message])
  return (
    <AnimatePresence>
      {shown?.kind === 'gift' && (
        <motion.div key={shown.at} aria-hidden className="pointer-events-none fixed inset-x-0 top-1/3 z-20 grid justify-items-center"
          initial={{ opacity: 0, scale: 0.4, y: 80 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, y: -60 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
          <img src={art(GIFT_ART[shown.gift]!)} alt="" className="size-64 drop-shadow-[0_12px_30px_#180b22]" />
          <p className="rounded-xl bg-brass px-5 py-2 text-lg font-bold text-night">{shown.from.name} أهدى {shown.to}</p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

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

export function GiftSheet({ to, onClose, onSend }: { to: string; onClose: () => void; onSend: (gift: string) => void }) {
  const me = useApp((app) => app.me)!
  return (
    <Sheet title={`هدية إلى ${to}`} onClose={onClose}>
      <p className="mb-3 flex gap-4 text-soft">رصيدك <Price currency="coins" amount={me.coins} /><Price currency="gems" amount={me.gems} /></p>
      <div className="grid grid-cols-3 gap-2">
        {GIFTS.map((gift) => {
          const missing = gift.amount - me[gift.currency]
          return (
            <button key={gift.id} type="button" disabled={missing > 0} onClick={() => (onSend(gift.id), onClose())} className="flex flex-col items-center gap-1.5 rounded-2xl bg-raised px-2 py-3 disabled:cursor-not-allowed">
              <img src={art(GIFT_ART[gift.id]!)} alt="" className={`size-20 ${missing > 0 ? 'opacity-50 grayscale-50' : ''}`} /><span className="font-bold">{gift.name}</span><Price currency={gift.currency} amount={gift.amount} />
              {missing > 0 && <span className="text-sm text-soft">ينقصك {missing.toLocaleString('en')}</span>}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
