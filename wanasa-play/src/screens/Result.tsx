import { animate, motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { TableView } from '../../shared/protocol.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button } from '../ui.tsx'

/** The end of a match. A win has the cup and falling coins. A loss is quiet, and invites the person to play again. */
export function Result({ view }: { view: TableView }) {
  const { table, leaveTable, joinTable } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const { winners, rewards } = view.result!
  const won = winners.includes(view.me)
  const reward = rewards[view.me]
  const team = view.mode === 'team'
  const title = won ? (team ? 'كفو! فزتوا' : 'كفو! فزت') : 'قريبة! الجاية لك'
  return (
    <dialog ref={dialog} aria-label={title} onCancel={(event) => (event.preventDefault(), leaveTable())}
      className={`m-0 mx-auto h-dvh max-h-none w-full max-w-md overflow-hidden text-white ${won ? 'bg-win' : 'bg-lose'}`}>
      {won && <Coins />}
      <div className="relative flex h-full flex-col items-center overflow-y-auto px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <div className="relative my-auto flex w-full flex-col items-center">
          {won && <span aria-hidden className="rays absolute top-24 size-[34rem] -translate-y-1/2" />}
          <motion.img src={art(won ? 'trophy' : 'jackarooGame')} alt="" className="relative size-44"
            initial={won ? { scale: 0, rotate: -25 } : { y: -24, opacity: 0 }} animate={won ? { scale: 1, rotate: 0 } : { y: 0, opacity: 1 }}
            transition={won ? { type: 'spring', stiffness: 190, damping: 11 } : { duration: 0.5 }} />
          <motion.h2 className="outlined relative mt-3 text-[2.6rem] leading-tight [--edge:#5a1530]" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 16 }}>{title}</motion.h2>
          <p className="relative mt-1 text-soft">{won ? (team ? 'وصلت كل أحجاركم قبل الكل.' : 'وصلت كل أحجارك قبل منافسك.') : team ? 'الفريق الثاني وصل قبلكم.' : 'منافسك وصل قبلك.'}</p>
          <div aria-hidden className="sadu relative my-6 h-5 w-full" />
          <h3 className={won ? 'sr-only' : 'relative mb-3 text-soft'}>{team ? 'الفريق الفائز' : 'الفائز'}</h3>
          <ul className="relative flex justify-center gap-7">
            {winners.map((seat, index) => {
              const user = view.seats[seat]
              return (
                <motion.li key={seat} className="flex w-28 flex-col items-center gap-1.5" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 + index * 0.12 }}>
                  {user ? <Avatar user={user} size={won ? 76 : 60} /> : <span className="size-15 rounded-full bg-white/15" />}
                  <span className="w-full truncate font-bold">{user?.name ?? 'روبوت'}{seat === view.me && ' (أنت)'}</span>
                </motion.li>
              )
            })}
          </ul>
          {reward && (reward.coins || reward.xp) ? (
            <dl className="relative mt-7 grid w-full grid-cols-2 divide-x divide-white/20 rounded-2xl bg-black/30 py-3">
              <div className="flex flex-col-reverse items-center"><dt className="text-sm text-soft">عملة</dt><dd className="flex items-center gap-2 text-3xl font-extrabold tabular-nums"><img src={art('coin')} alt="" className="size-8" /><Count to={reward.coins} /></dd></div>
              <div className="flex flex-col-reverse items-center"><dt className="text-sm text-soft">خبرة</dt><dd className="text-3xl font-extrabold tabular-nums"><Count to={reward.xp} /></dd></div>
            </dl>
          ) : <p className="relative mt-7 text-soft">ما فيه جائزة لهذه المباراة.</p>}
        </div>
        <div className="relative mt-6 flex w-full flex-col gap-2.5">
          {view.open
            ? <Button className="min-h-14 bg-gilt-end! text-lg text-gilt-ink!" onClick={() => (leaveTable(), void joinTable({ mode: view.mode, quick: view.quick, open: true }))}>مباراة جديدة</Button>
            : view.host
              ? <Button className="min-h-14 bg-gilt-end! text-lg text-gilt-ink!" onClick={() => table?.send('again')}>نعيدها</Button>
              : <p className="py-3 text-soft">ننتظر صاحب الطاولة يعيد المباراة.</p>}
          <Button look="line" className="border-white/40" onClick={leaveTable}>الرئيسية</Button>
        </div>
      </div>
    </dialog>
  )
}

/** The number goes up from 0. */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const run = animate(0, to, { delay: still ? 0 : 0.8, duration: still ? 0 : 0.9, ease: 'easeOut', onUpdate: (n) => { if (ref.current) ref.current.textContent = String(Math.round(n)) } })
    return () => run.stop()
  }, [to])
  return <span ref={ref}>{to}</span>
}

const Coins = () => (
  <span aria-hidden className="absolute inset-0 [mask-image:linear-gradient(#000_24%,transparent_36%)] motion-reduce:hidden">
    {Array.from({ length: 16 }, (_, i) => (
      <img key={i} src={art('coin')} alt="" className="falling absolute -top-14" style={{ left: `${(i * 37) % 96}%`, width: 20 + ((i * 7) % 5) * 5, animationDelay: `${(i * 0.31) % 2.6}s`, animationDuration: `${2.6 + ((i * 5) % 4) * 0.45}s` }} />
    ))}
  </span>
)
