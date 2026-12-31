import { Copy, Plus, Share2 } from 'lucide-react'
import { motion } from 'motion/react'
import type { TableView } from '../../shared/protocol.ts'
import { SEAT_COLORS } from '../board.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button } from '../ui.tsx'
import { useCountdown } from './countdown.ts'

/** The cushion of each place in the picture of the majlis, in percent. You are at the bottom and your partner is at the top. */
const CUSHIONS = [[50, 87], [10.5, 64], [50, 24], [89.5, 66]]

/** The table before the match starts. Each person sits on a cushion around the board. */
export function Waiting({ view }: { view: TableView }) {
  const { table, say, skew } = useApp()
  const left = useCountdown(view.deadline, skew)
  const team = view.mode === 'team'
  const places = team ? [0, 1, 2, 3] : [0, 2]
  const free = places.filter((place) => !view.seats[place]).length
  const copy = () => void navigator.clipboard.writeText(view.code).then(() => say('نسخنا الرمز.'), () => say('ما قدرنا ننسخ. اضغط مطولاً على الرمز.', true))
  /** The share panel of the phone. A browser that has none copies the code. */
  const share = () => {
    if (!navigator.share) return copy()
    navigator.share({ text: `تعال نلعب جاكارو في وناسة بلاي. رمز الطاولة: ${view.code}` }).catch((error: Error) => error.name !== 'AbortError' && copy())
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      {view.open ? (
        <div role="status" className="px-5 pt-4 text-center">
          <p className="text-xl font-bold">ندور لك لاعبين</p>
          <p className="mt-1 text-soft">إذا ما اكتملوا، نكمل بروبوتات بعد <strong className="text-ink tabular-nums">{left}</strong> ثانية.</p>
        </div>
      ) : (
        <div className="mx-4 mt-3 rounded-2xl bg-violet-deep px-4 pt-3 pb-4 text-center">
          <p className="text-soft">رمز الطاولة</p>
          <p dir="ltr" className="my-1 text-[2.5rem] leading-tight font-extrabold tracking-wider text-brass select-all">{view.code}</p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Button look="line" onClick={copy}><Copy size={18} aria-hidden />انسخ</Button>
            <Button look="line" onClick={share}><Share2 size={18} aria-hidden />شارك</Button>
          </div>
        </div>
      )}
      <div className="relative my-auto w-full shrink-0">
        <img src={art('majlis')} alt="" className="w-full [mask-image:linear-gradient(transparent,#000_16%,#000_92%,transparent)]" />
        <ul>
          {places.map((place) => {
            const seat = view.seats[place]
            const side = (place - view.me + 4) % 4
            const [x, y] = CUSHIONS[side]!
            const role = side === 0 ? 'أنت' : team && side === 2 ? 'شريكك' : 'منافسك'
            return (
              <li key={place} className="absolute flex w-22 -translate-1/2 flex-col items-center" style={{ left: `${x}%`, top: `${y}%` }}>
                {seat ? (
                  <motion.span key={seat.pid} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 18 }} className="rounded-full p-1" style={{ background: SEAT_COLORS[place] }}><Avatar user={seat} size={54} /></motion.span>
                ) : view.open ? (
                  <span className="size-15 animate-pulse rounded-full border-2 border-dashed border-white/80 bg-black/55 motion-reduce:animate-none" />
                ) : (
                  <button type="button" aria-label={`ادع صديق يلعب: ${role}`} onClick={share} className="grid size-15 place-items-center rounded-full border-2 border-dashed border-white/80 bg-black/55 active:scale-95"><Plus size={28} aria-hidden /></button>
                )}
                <span className="-mt-1.5 max-w-full rounded-lg bg-violet-deep px-2 py-0.5 text-center leading-tight">
                  <span className="block truncate text-sm font-bold">{seat ? seat.name : 'فارغ'}</span>
                  <span className="block text-xs text-soft">{role}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
      {!view.open && (
        <div className="px-4 pt-2">
          {view.host
            ? <Button className="min-h-14 w-full text-lg" onClick={() => table?.send('start')}>{free ? 'ابدأ، والباقي روبوتات' : 'ابدأ'}</Button>
            : <p className="py-3 text-center text-soft">ننتظر صاحب الطاولة يبدأ.</p>}
        </div>
      )}
    </div>
  )
}
