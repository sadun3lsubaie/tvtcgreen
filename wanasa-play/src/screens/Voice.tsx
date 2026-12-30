import { ChevronDown, Crown, Gift, Lock, Mic, MicOff, PhoneOff, Plus, Send, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { GIFTS } from '../../shared/catalog.ts'
import { MICS, type VoiceGuest } from '../../shared/protocol.ts'
import { useApp } from '../store.ts'
import { Avatar, Button, GIFT_ICONS, IconButton, Price, Sheet } from '../ui.tsx'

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
    <main className="mx-auto flex h-dvh max-w-md flex-col pt-[env(safe-area-inset-top)] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-1 px-2">
        <IconButton label="صغّر الغرفة" onClick={() => useApp.setState({ voiceOpen: false })}><ChevronDown aria-hidden /></IconButton>
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{view.name}</h1>
        <button type="button" className="flex min-h-11 items-center gap-1.5 px-2 tabular-nums" onClick={() => setPeople(true)}><Users size={18} aria-label="الحضور" />{view.guests.length}</button>
        <IconButton label="اخرج من الغرفة" className="text-bad" onClick={leaveVoice}><PhoneOff aria-hidden /></IconButton>
      </header>
      {view.notice && <p className="px-5 text-soft">{view.notice}</p>}
      {blocked && <Button look="second" className="mx-4 mt-2" onClick={() => (link?.unblock(), setBlocked(false))}>اضغط لتشغيل الصوت</Button>}

      <div aria-hidden className="sadu mt-2" />
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 bg-lavender px-4 py-5">
        {Array.from({ length: MICS }, (_, mic) => {
          const seated = view.guests.find((other) => other.mic === mic)
          const shut = view.locked.includes(mic)
          return (
            <li key={mic} className="flex flex-col items-center gap-1.5">
              {seated ? (
                <button type="button" onClick={() => setGuest(seated.pid)} className="flex flex-col items-center gap-1.5">
                  <span className={`relative rounded-full transition-shadow ${speaking.has(seated.session) ? 'shadow-[0_0_0_4px_#67d9a8]' : ''}`}>
                    <Avatar user={seated} size={58} />
                    {(seated.muted || seated.silenced) && <span className="absolute -end-1 -bottom-1 rounded-full bg-night p-1"><MicOff size={14} aria-label="المايك مغلق" className="text-bad" /></span>}
                  </span>
                  <span className="flex max-w-20 items-center gap-1 text-sm font-bold">{seated.owner && <Crown size={13} aria-label="صاحب الغرفة" className="shrink-0 text-gold" />}<span className="truncate">{seated.name}</span></span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    aria-label={shut ? `مقعد ${mic + 1} مقفل` : `اجلس على مقعد ${mic + 1}`}
                    disabled={shut && !view.owner}
                    onClick={() => (view.owner && (shut || me?.mic !== -1) ? voice.send('lockMic', { mic }) : void sit(mic))}
                    className="grid size-[58px] place-items-center rounded-full border-2 border-dashed border-ink/50 text-ink"
                  >{shut ? <Lock size={20} aria-hidden /> : <Plus aria-hidden />}</button>
                  <span className="text-sm">{shut ? 'مقفل' : mic + 1}</span>
                </>
              )}
            </li>
          )
        })}
      </ul>
      <div aria-hidden className="sadu mb-3" />

      <div className="min-h-0 flex-1 overflow-y-auto px-4" role="log" aria-label="دردشة الغرفة" tabIndex={0}>
        <p className="mb-2 text-sm text-soft">الصوت مباشر ولا يُسجَّل. احترم الموجودين، وبلّغ عن أي مخالفة.</p>
        {voiceChat.map((message, index) => (
          <p key={index} className={`mb-1.5 break-words ${message.kind === 'gift' ? 'font-bold text-gold' : ''}`}>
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
            <IconButton label={me.muted ? 'افتح المايك' : 'أغلق المايك'} disabled={me.silenced} className={me.muted || me.silenced ? 'bg-raised text-bad' : 'bg-mint text-night'} onClick={() => voice.send('mute', { on: !me.muted })}>
              {me.muted || me.silenced ? <MicOff aria-hidden /> : <Mic aria-hidden />}
            </IconButton>
            <Button look="line" className="min-h-11 px-3" onClick={() => voice.send('mic', { mic: -1 })}>انزل</Button>
          </>
        ) : null}
        <input aria-label="اكتب رسالة" placeholder="اكتب رسالة" value={text} maxLength={300} onChange={(event) => setText(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-xl bg-card px-4 placeholder:text-soft" />
        {text.trim() ? <IconButton type="submit" label="أرسل" className="bg-brass text-night"><Send size={20} aria-hidden className="-scale-x-100" /></IconButton>
          : <IconButton label="أرسل هدية" className="bg-raised text-gold" onClick={() => setPeople(true)}><Gift aria-hidden /></IconButton>}
      </form>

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
          const Icon = GIFT_ICONS[gift.icon]!
          return (
            <button key={gift.id} type="button" disabled={me[gift.currency] < gift.amount} onClick={() => (onSend(gift.id), onClose())} className="flex flex-col items-center gap-1.5 rounded-2xl bg-raised p-3 disabled:opacity-45">
              <Icon size={34} aria-hidden className={gift.currency === 'coins' ? 'text-brass' : 'text-sky'} /><span className="font-bold">{gift.name}</span><Price currency={gift.currency} amount={gift.amount} />
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
