import { useState } from 'react'

export type Day = { day: string; players: number; accounts: number }
const nameOf = (day: string, weekday: 'short' | 'long') => new Date(`${day}T12:00:00Z`).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday, timeZone: 'UTC' })

/** One measure for the last 7 days. The oldest day is at the right, as Arabic reads. */
export function WeekChart({ title, days, value, color }: { title: string; days: Day[]; value: 'players' | 'accounts'; color: string }) {
  const [over, setOver] = useState<number | null>(null)
  const top = Math.max(...days.map((day) => day[value]), 1)
  const total = days.reduce((sum, day) => sum + day[value], 0)
  const shown = over ?? 6
  return (
    <figure className="rounded-2xl bg-card p-5">
      <figcaption className="flex items-start justify-between gap-4">
        <span className="font-bold">{title}</span>
        <span className="text-end text-sm text-soft">{shown === 6 ? 'اليوم' : nameOf(days[shown]!.day, 'long')}<strong className="block text-2xl leading-tight text-ink tabular-nums">{days[shown]![value].toLocaleString('en')}</strong></span>
      </figcaption>
      {total === 0 ? <p className="grid h-40 place-items-center text-soft">ما فيه نشاط في آخر 7 أيام.</p> : (
        <ul className="mt-3 grid h-40 grid-cols-7 border-b border-line" onPointerLeave={() => setOver(null)}>
          {days.map((day, index) => (
            <li key={day.day} className="flex">
              <button type="button" aria-label={`${nameOf(day.day, 'long')}: ${day[value]}`} onPointerEnter={() => setOver(index)} onFocus={() => setOver(index)} onBlur={() => setOver(null)} onClick={() => setOver(index)} className="flex flex-1 items-end justify-center">
                <span className="w-6 max-w-[70%] rounded-t-[4px]" style={{ height: day[value] ? `${Math.max(3, (day[value] / top) * 100)}%` : 0, background: color, opacity: shown === index ? 1 : 0.6 }} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div aria-hidden className="mt-1.5 grid grid-cols-7 text-center text-xs text-soft">{days.map((day, index) => <span key={day.day} className={shown === index ? 'font-bold text-ink' : ''}>{index === 6 ? 'اليوم' : nameOf(day.day, 'short')}</span>)}</div>
    </figure>
  )
}
