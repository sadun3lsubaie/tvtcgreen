import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { levelStart, RANKS, rankAt } from '../../shared/catalog.ts'
import { useApp } from '../store.ts'
import { Button, RankBadge } from '../ui.tsx'

/** All the ranks, from the first to the last. */
export function RankList() {
  const me = useApp((app) => app.me)!
  const now = rankAt(me.level)
  const next = RANKS[now + 1]
  return (
    <>
      <p className="mb-3 text-soft">{next ? <>باقي لك <strong className="text-ink tabular-nums">{levelStart(next.from) - me.xp}</strong> نقطة خبرة وتصير {next.name}.</> : 'وصلت أعلى لقب. كفو!'} الخبرة تجي من المباريات.</p>
      <ol className="flex flex-col gap-2">
        {RANKS.map((rank, index) => (
          <li key={rank.name} aria-current={index === now || undefined} className={`flex items-center gap-4 rounded-2xl px-3 py-2 ${index === now ? 'bg-raised' : ''}`}>
            <RankBadge level={rank.from} className={`size-16 ${index > now ? 'opacity-55 grayscale' : ''}`} />
            <span className="flex-1"><span className="block text-lg font-bold">{rank.name}</span><span className="text-sm text-soft">من المستوى {rank.from}</span></span>
            {index === now && <span className="font-bold text-brass">لقبك الآن</span>}
          </li>
        ))}
      </ol>
    </>
  )
}

/** The person got a new rank. It shows after the person leaves the table. */
export function RankUp({ level }: { level: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const close = () => useApp.setState({ risen: null })
  const { name } = RANKS[rankAt(level)]!
  return (
    <dialog ref={dialog} aria-label={`لقب جديد: ${name}`} onCancel={(event) => (event.preventDefault(), close())}
      className="m-0 mx-auto h-dvh max-h-none w-full max-w-md overflow-hidden bg-win text-white">
      <div className="relative flex h-full flex-col items-center px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <div className="relative my-auto flex w-full flex-col items-center">
          <span aria-hidden className="rays absolute top-32 size-[34rem] -translate-y-1/2" />
          <motion.span className="relative" initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 15 }}><RankBadge level={level} className="size-64" /></motion.span>
          <p className="relative mt-6 text-lg text-soft">لقبك الجديد</p>
          <motion.h2 className="outlined relative text-5xl leading-snug [--edge:#5a1530]" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>{name}</motion.h2>
          <div aria-hidden className="sadu relative mt-6 h-5 w-full" />
        </div>
        <Button className="min-h-14 w-full bg-gilt-end! text-lg text-gilt-ink!" onClick={close}>كمّل</Button>
      </div>
    </dialog>
  )
}
