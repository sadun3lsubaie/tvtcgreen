import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { LiveShow } from '../../art/show.js'
import { GIFTS } from '../../shared/catalog.ts'
import { type Show, useApp } from '../store.ts'
import { art, Avatar, GIFT_ART } from '../ui.tsx'

/** Shows the gifts one after the other, above the full screen. */
export function GiftShow() {
  const show = useApp((app) => app.shows[0])
  return (
    <div aria-hidden popover="manual" ref={(node) => { if (node && show) { node.hidePopover?.(); node.showPopover?.() } }}
      className="pointer-events-none fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-white">
      <AnimatePresence>{show && <Stage key={show.id} show={show} />}</AnimatePresence>
    </div>
  )
}

function Stage({ show }: { show: Show }) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef<LiveShow | null>(null)
  const still = useReducedMotion()
  const [ready, setReady] = useState(false)
  /** The way from the middle of the screen to the seat of the receiver. */
  const [seat, setSeat] = useState<{ x: number; y: number } | null>(null)
  const picture = art(GIFT_ART[show.gift]!)

  useEffect(() => {
    if (still) return
    let gone = false
    void import('../../art/show.js')
      .then(({ playShow }) => (gone ? null : playShow(host.current!, show.gift, art, () => setReady(true))))
      .then((hand) => {
        if (gone) hand?.stop()
        else live.current = hand
      })
      // Without WebGL the picture stays, and the app goes on.
      .catch(() => {})
    return () => {
      gone = true
      live.current?.stop()
      live.current = null
    }
  }, [show.gift, still])

  useEffect(() => {
    if (show.count > 1) live.current?.hit()
    setSeat(null)
    const stay = show.count > 1 ? 2600 : 4600
    const fly = setTimeout(() => {
      const box = document.querySelector(`[data-seat="${CSS.escape(show.toPid)}"]`)?.getBoundingClientRect()
      if (box) setSeat({ x: box.x + box.width / 2 - innerWidth / 2, y: box.y + box.height / 2 - innerHeight * 0.45 })
    }, stay)
    const end = setTimeout(() => useApp.setState(({ shows }) => ({ shows: shows.filter(({ id }) => id !== show.id) })), stay + 650)
    return () => (clearTimeout(fly), clearTimeout(end))
  }, [show.count, show.id, show.toPid])

  const name = GIFTS.find((gift) => gift.id === show.gift)?.name
  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <motion.div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,#1b0d24d9_20%,#1b0d2499_55%,#1b0d2426)]" initial={{ opacity: 0 }} animate={{ opacity: seat ? 0 : 1 }} />
      {/* Slow rays of light behind the gift. */}
      <motion.div className="rays absolute top-[45%] left-1/2 -mt-72 -ml-72 size-144" initial={{ opacity: 0 }} animate={{ opacity: seat ? 0 : 1 }} />
      <motion.div ref={host} className="absolute inset-0 [&>canvas]:size-full" animate={{ opacity: seat ? 0 : 1 }} transition={{ duration: 0.2 }} />
      {(!ready || seat) && (
        <motion.img key={seat ? 'fly' : 'wait'} src={picture} alt="" className="absolute top-[45%] left-1/2 -mt-28 -ml-28 size-56 drop-shadow-[0_12px_30px_#180b22]"
          initial={seat ? { x: 0, y: 0, scale: 0.9 } : { scale: 0.3, opacity: 0 }}
          animate={seat ? { x: seat.x, y: seat.y, scale: 0.18, rotate: 360 } : { scale: 1, opacity: 1 }}
          transition={seat ? { duration: 0.55, ease: [0.5, 0, 0.8, 0.4] } : { type: 'spring', stiffness: 220, damping: 16 }} />
      )}
      <motion.div className="absolute inset-x-0 top-[70%] flex flex-col items-center gap-2" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: seat ? 0 : 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
        <p className="flex max-w-[92%] items-center gap-3 rounded-full bg-linear-to-b from-gilt to-gilt-end py-1.5 ps-1.5 pe-5 font-bold text-gilt-ink shadow-[0_6px_24px_#0008]">
          <Avatar user={show.from} size={46} />
          <span className="min-w-0"><span className="block truncate">{show.from.name} أهدى {show.to}</span><span className="block text-xl leading-tight font-extrabold">{name}</span></span>
        </p>
        <AnimatePresence mode="popLayout">
          {show.count > 1 && (
            <motion.strong key={show.count} dir="ltr" className="outlined text-6xl leading-none tabular-nums [--edge:#b8408f]" initial={{ scale: 2.2, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 420, damping: 17 }}>×{show.count}</motion.strong>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
