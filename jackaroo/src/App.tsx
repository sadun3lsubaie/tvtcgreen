import { Check, LogOut, Plus, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { SEATS } from '../shared/protocol.ts'
import { useTable } from './table.ts'

const button =
  'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 font-bold transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50'
const field =
  'mt-1 min-h-12 w-full rounded-xl border border-white/25 bg-night px-4 text-base focus-visible:outline-2 focus-visible:outline-white'

export function App() {
  const room = useTable((table) => table.room)
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-5">
      <h1 className="text-center text-4xl font-bold">جاكارو</h1>
      {room ? <Seats /> : <Entry />}
    </main>
  )
}

function Entry() {
  const { enter, busy, error } = useTable()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  return (
    <form
      className="flex flex-col gap-4 rounded-2xl bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault()
        void enter(name, code.trim())
      }}
    >
      <label>
        اسمك
        <input className={field} value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        رمز الطاولة (اتركه فارغا لإنشاء طاولة جديدة)
        <input
          className={field}
          dir="ltr"
          autoCapitalize="off"
          autoComplete="off"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </label>
      <p role="alert" className="text-amber-300 empty:hidden">{error}</p>
      <button className={`${button} bg-felt`} disabled={busy}>
        {code.trim() ? <Users aria-hidden /> : <Plus aria-hidden />}
        {code.trim() ? 'ادخل الطاولة' : 'أنشئ طاولة'}
      </button>
    </form>
  )
}

function Seats() {
  const { room, seats, toggleReady, leave } = useTable()
  const me = seats.find((seat) => seat.id === room?.sessionId)
  return (
    <section className="flex flex-col gap-4">
      <p className="text-center text-soft">
        رمز الطاولة:{' '}
        <strong dir="ltr" className="text-white select-all">{room?.roomId}</strong>
      </p>
      <ul className="grid grid-cols-2 gap-3">
        {Array.from({ length: SEATS }, (_, index) => {
          const player = seats.find((seat) => seat.seat === index)
          return (
            <motion.li
              key={player?.id ?? index}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl bg-card p-3 text-center"
            >
              <span className="font-bold break-all">{player?.name ?? 'مقعد فارغ'}</span>
              <span className="text-sm text-soft">الفريق {(index % 2) + 1}</span>
              {player?.ready && <span className="text-sm text-green-300">جاهز</span>}
            </motion.li>
          )
        })}
      </ul>
      <button className={`${button} bg-gold text-black`} aria-pressed={me?.ready ?? false} onClick={toggleReady}>
        <Check aria-hidden />
        {me?.ready ? 'إلغاء الجاهزية' : 'أنا جاهز'}
      </button>
      <button className={`${button} border border-white/25`} onClick={leave}>
        <LogOut aria-hidden />
        اخرج من الطاولة
      </button>
    </section>
  )
}
