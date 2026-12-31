import { Check } from 'lucide-react'
import { useState } from 'react'
import { ITEMS, type ItemKind } from '../../shared/catalog.ts'
import { api, type Me } from '../api.ts'
import { SEAT_COLORS, starPath } from '../board.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button, Price, Sheet, Tabs } from '../ui.tsx'

/** The shop. The person sees each item on their own picture or board before they pay. */
export function Shop({ onClose }: { onClose: () => void }) {
  const me = useApp((app) => app.me)!
  const { run, busy, say } = useApp()
  const [kind, setKind] = useState<ItemKind>('frame')
  const items = ITEMS.filter((item) => item.kind === kind)
  const [picked, setPicked] = useState<Record<ItemKind, string>>({ frame: me.frame ?? 'frame-rose', board: me.board ?? 'board-night' })
  const item = items.find((other) => other.id === picked[kind]) ?? items[0]!
  const owned = me.items.includes(item.id)
  const worn = me[kind] === item.id
  const missing = owned ? 0 : Math.max(0, item.amount - me[item.currency])
  const send = (path: string, body: object, text: string) => void run(async () => {
    useApp.setState({ me: await api<Me>('POST', path, body) })
    say(text)
  })
  return (
    <Sheet title="المتجر" onClose={onClose}>
      <Tabs label="نوع الأغراض" value={kind} onChange={setKind} options={[['frame', 'إطارات الصورة'], ['board', 'ألوان اللوح']]} />
      <div className="relative mt-3 grid h-52 place-items-center overflow-hidden rounded-2xl bg-room text-white">
        <img src={art(kind === 'frame' ? 'room' : 'majlis')} alt="" className={`absolute inset-0 size-full object-cover ${kind === 'frame' ? 'object-[50%_62%]' : 'object-center'}`} />
        <span aria-hidden className={`absolute inset-0 ${kind === 'frame' ? 'bg-black/40' : 'bg-black/55'}`} />
        <div className="relative flex flex-col items-center gap-2">
          {kind === 'frame' ? <><Avatar user={{ avatar: me.avatar, frame: item.id }} size={118} /><strong className="max-w-64 truncate rounded-lg bg-black/55 px-3 py-0.5">{me.name}</strong></> : <MiniBoard color={item.color} className="size-44" />}
        </div>
      </div>
      <p className="mt-2 text-center text-sm text-soft">{kind === 'frame' ? 'كذا يشوفك الناس في الغرف والألعاب.' : 'كذا يطلع لوح جاكارو عندك.'}</p>
      <ul className="my-3 grid grid-cols-3 gap-2">
        {items.map((other) => {
          const on = other.id === item.id
          return (
            <li key={other.id}>
              <button type="button" aria-pressed={on} onClick={() => setPicked({ ...picked, [kind]: other.id })}
                className={`relative flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-3 ${on ? 'border-brass bg-raised' : 'border-transparent bg-raised/50'}`}>
                {kind === 'frame' ? <Avatar user={{ avatar: me.avatar, frame: other.id }} size={52} /> : <MiniBoard color={other.color} className="size-14" />}
                <span className="text-sm font-bold">{other.name}</span>
                {me[kind] === other.id ? <span className="flex items-center gap-1 text-sm font-bold text-mint"><Check size={15} aria-hidden />تستخدمه</span>
                  : me.items.includes(other.id) ? <span className="text-sm text-soft">عندك</span> : <Price currency={other.currency} amount={other.amount} className="text-sm" />}
              </button>
            </li>
          )
        })}
      </ul>
      {owned
        ? <Button look={worn ? 'line' : 'main'} className="min-h-14 w-full text-lg" disabled={busy} onClick={() => send('/wear', { kind, id: worn ? null : item.id }, worn ? 'شلناه.' : `صار عندك ${item.name}.`)}>{worn ? 'شيله' : 'استخدمه'}</Button>
        : <Button className="min-h-14 w-full text-lg" disabled={busy || missing > 0} onClick={() => send('/buy', { id: item.id }, `اشتريت ${item.name}. اضغط استخدمه.`)}>{missing > 0 ? `ينقصك ${missing.toLocaleString('en')} ${item.currency === 'coins' ? 'عملة' : 'جوهرة'}` : <>اشتر <Price currency={item.currency} amount={item.amount} /></>}</Button>}
      <p className="mt-3 text-sm text-soft">العملات من اللعب والحضور. الجواهر من حضور الأسبوع وترتيب الأسبوع. ما فيه شراء بفلوس حقيقية.</p>
    </Sheet>
  )
}

/** A small board of Jackaroo in the color of the item. */
const MiniBoard = ({ color, className }: { color: string; className: string }) => (
  <svg aria-hidden viewBox="0 0 60 60" className={`shrink-0 ${className}`}>
    <rect x="2" y="4" width="56" height="55" rx="15" fill="#2a1106" /><rect x="2" y="1" width="56" height="55" rx="15" fill="#5c3015" stroke="#e8bb62" /><rect x="5" y="4" width="50" height="49" rx="12" fill={color} />
    {Array.from({ length: 24 }, (_, i) => {
      const side = Math.floor(i / 6), at = 12 + (i % 6) * 6
      return <circle key={i} r="1.7" fill="#160a08" stroke="#e2b769" strokeWidth="0.5" cx={[at, 48, 60 - at, 12][side]} cy={[10.5, at - 1.5, 46.5, 58.5 - at][side]} />
    })}
    <path d={starPath(30, 28.5, 11)} fill="#4a2070" stroke="#e8bb62" />
    {SEAT_COLORS.map((seat, i) => <circle key={seat} cx={i % 2 ? 41 : 19} cy={i < 2 ? 18 : 39} r="3.2" fill={seat} />)}
  </svg>
)
