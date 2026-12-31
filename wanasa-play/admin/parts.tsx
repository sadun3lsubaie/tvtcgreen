import type { LucideIcon } from 'lucide-react'
import { animate } from 'motion/react'
import { type ButtonHTMLAttributes, type FormEvent, type ReactNode, useEffect, useRef } from 'react'
import { Avatar } from '../src/ui.tsx'

const looks = {
  gold: 'bg-gold text-onGold',
  violet: 'bg-pink text-white',
  green: 'bg-green text-white',
  red: 'bg-red text-white',
  line: 'border border-edge/70 bg-card text-ink',
}
export function Btn({ look = 'line', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof looks }) {
  return <button type="button" className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3.5 font-bold whitespace-nowrap active:brightness-90 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-raised disabled:text-soft md:min-h-10 ${looks[look]} ${className}`} {...rest} />
}

/** A number that counts to its new value. */
export function Num({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(value)
  useEffect(() => {
    if (last.current === value) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const run = animate(last.current, value, { duration: still ? 0 : 0.7, onUpdate: (now) => ref.current && (ref.current.textContent = Math.round(now).toLocaleString('en')) })
    last.current = value
    return () => (run.stop(), void (ref.current && (ref.current.textContent = value.toLocaleString('en'))))
  }, [value])
  return <span ref={ref} className="tabular-nums">{last.current.toLocaleString('en')}</span>
}

const inks = { gold: 'text-gold', violet: 'text-violet', mint: 'text-mint', bad: 'text-bad' }
export function Stat({ name, value, unit, note, icon: Icon, ink = 'violet', live }: { name: string; value: number | string; unit?: string; note?: ReactNode; icon: LucideIcon; ink?: keyof typeof inks; live?: boolean }) {
  return (
    <div className="flex flex-col rounded-xl border border-line bg-card p-4">
      <dt className="flex items-center gap-2.5 text-soft"><span className={`grid size-9 shrink-0 place-items-center rounded-lg bg-raised ${inks[ink]}`}>{live ? <span className="pulse-dot" /> : <Icon size={19} aria-hidden />}</span>{name}</dt>
      <dd className="mt-2 text-2xl font-extrabold">{typeof value === 'number' ? <Num value={value} /> : value}{unit && <span className="ms-1.5 text-base font-bold text-soft">{unit}</span>}</dd>
      {note && <dd className="mt-0.5 text-sm text-soft">{note}</dd>}
    </div>
  )
}
export const Stats = ({ children }: { children: ReactNode }) => <dl className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4 md:gap-4">{children}</dl>

export function Card({ title, icon: Icon, side, children, className = '' }: { title?: string; icon?: LucideIcon; side?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-card p-4 md:p-5 ${className}`}>
      {title && <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg font-bold">{Icon && <Icon size={20} aria-hidden className="text-gold" />}{title}</h2>{side}</div>}
      {children}
    </section>
  )
}
/** A table inside a card. On a small screen it moves from side to side. */
export function Rows({ title, side, head, children, empty }: { title: string; side?: ReactNode; head: string[]; children: ReactNode; empty?: string | false }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-line bg-card">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-2 md:px-5"><h2 className="text-lg font-bold">{title}</h2>{side}</div>
      {empty ? <p className="border-t border-line/60 px-5 py-10 text-center text-soft">{empty}</p> : (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={title}>
          <table className="w-full min-w-[46rem]">
            <thead><tr className="bg-raised/60 text-sm text-soft">{head.map((name) => <th key={name} scope="col" className="px-4 py-2.5 text-start font-bold whitespace-nowrap">{name}</th>)}</tr></thead>
            <tbody className="[&_td]:px-4 [&_td]:py-3 [&_tr]:border-t [&_tr]:border-line/50">{children}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}

const tones = { gold: 'bg-gold/15 text-gold', mint: 'bg-mint/15 text-mint', bad: 'bg-bad/15 text-bad', violet: 'bg-violet/15 text-violet', soft: 'bg-raised text-soft' }
export type Tone = keyof typeof tones
/** The state of a thing: a dot, a color and a word. */
export const State = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-bold whitespace-nowrap ${tones[tone]}`}><span aria-hidden className="size-1.5 rounded-full bg-current" />{children}</span>
)

export function Filter<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string, number?][]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-lg border border-line bg-card p-1">
      {options.map(([id, text, count]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`min-h-10 rounded-md px-3.5 font-bold whitespace-nowrap ${value === id ? 'bg-gold text-onGold' : 'text-soft'}`}>{text}{count !== undefined && <span className="ms-1.5 tabular-nums">{count}</span>}</button>
      ))}
    </div>
  )
}
export const Bar = ({ children }: { children: ReactNode }) => <div className="mb-4 flex flex-wrap items-center justify-between gap-3 [&>*]:min-w-0">{children}</div>

export const Problem = ({ text }: { text: string }) => (text ? <p role="alert" className="mb-4 rounded-lg bg-bad px-4 py-3 font-bold text-night">{text}</p> : null)
export const values = (event: FormEvent<HTMLFormElement>) => (event.preventDefault(), Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>)
export const inputLook = 'min-h-11 w-full rounded-lg border border-edge/70 bg-night px-3.5 text-ink placeholder:text-soft'
export const Choice = ({ name, label, options, value }: { name: string; label: string; options: [string, string][]; value?: string }) => (
  <label className="block font-medium">{label}<select name={name} defaultValue={value} className={`mt-1 block ${inputLook}`}>{options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
)
/** A choice that is on or off. */
export function Switch({ label, note, on, onChange, disabled }: { label: string; note?: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center justify-between gap-4 py-1.5">
      <span><span className="block font-bold">{label}</span>{note && <span className="block text-sm text-soft">{note}</span>}</span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="peer h-7 w-12 cursor-pointer appearance-none rounded-full border border-edge bg-raised checked:border-gold checked:bg-gold disabled:cursor-not-allowed disabled:opacity-60" />
        <span aria-hidden className="pointer-events-none absolute start-1 top-1 size-5 rounded-full bg-white transition-transform peer-checked:-translate-x-5" />
      </span>
    </label>
  )
}

export function Who({ user, note, onClick }: { user: { name: string; avatar: number; frame: string | null; online?: boolean }; note?: ReactNode; onClick?: () => void }) {
  const inside = (
    <>
      <span className="relative shrink-0"><Avatar user={user} size={40} />{user.online && <span className="absolute end-0 bottom-0 size-3 rounded-full border-2 border-card bg-mint"><span className="sr-only">متصل الآن</span></span>}</span>
      <span className="min-w-0"><strong className={`block truncate ${onClick ? 'underline decoration-edge underline-offset-4' : ''}`}>{user.name}</strong>{note && <span className="block text-sm text-soft tabular-nums">{note}</span>}</span>
    </>
  )
  return onClick ? <button type="button" onClick={onClick} className="flex min-h-11 items-center gap-3 text-start">{inside}</button> : <span className="flex items-center gap-3">{inside}</span>
}
