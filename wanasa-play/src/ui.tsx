import { Bird, Castle, Coffee, Coins, Flame, Flower, Gem, type LucideIcon, Moon, Star, Tent, TreePalm, X } from 'lucide-react'
import { motion } from 'motion/react'
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useEffect, useId, useRef } from 'react'
import { type Currency, ITEMS } from '../shared/catalog.ts'
import { starPath } from './board.ts'
import type { UserCard } from '../shared/protocol.ts'

export const FACES: { icon: LucideIcon; name: string; color: string }[] = [
  { icon: Moon, name: 'قمر', color: '#26407a' },
  { icon: Coffee, name: 'قهوة', color: '#7a4a22' },
  { icon: TreePalm, name: 'نخلة', color: '#14604a' },
  { icon: Star, name: 'نجمة', color: '#8a6414' },
  { icon: Tent, name: 'خيمة', color: '#5a1f3a' },
  { icon: Flame, name: 'شبة نار', color: '#96301f' },
  { icon: Bird, name: 'صقر', color: '#3b4a57' },
  { icon: Flower, name: 'خزامى', color: '#6b46a0' },
]
export const GIFT_ICONS: Record<string, LucideIcon> = { coffee: Coffee, flower: Flower, flame: Flame, bird: Bird, tent: Tent, castle: Castle }

export function Avatar({ user, size = 44 }: { user: Pick<UserCard, 'avatar' | 'frame'>; size?: number }) {
  const { icon: Icon, color } = FACES[user.avatar] ?? FACES[0]!
  const ring = ITEMS.find((item) => item.id === user.frame)?.color
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className="shrink-0 overflow-visible">
      {ring && <path d={starPath(24, 24, 27)} fill={ring} />}
      <path d={starPath(24, 24, 23.5)} fill={color} stroke={ring ? '#180b22' : '#e2b769'} strokeWidth="1.5" />
      <Icon x={13} y={13} size={22} color="#f8efdf" strokeWidth={2} />
    </svg>
  )
}

const looks = {
  main: 'bg-brass text-night shadow-[inset_0_0_0_2px_#e2b769,inset_0_0_0_3px_#180b2255]',
  second: 'bg-raised text-ink',
  line: 'border border-line text-ink',
  bad: 'border border-bad/60 text-bad',
}
export function Button({ look = 'main', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof looks }) {
  return (
    <button
      type="button"
      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold transition-[opacity,scale] active:scale-[0.98] disabled:opacity-45 ${looks[look]} ${className}`}
      {...rest}
    />
  )
}
export function IconButton({ label, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-xl active:bg-raised disabled:opacity-45 ${className}`}
      {...rest}
    />
  )
}
export function Field({ label, hint, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">{label}</label>
      <input
        id={id}
        aria-describedby={hint && `${id}-hint`}
        className="min-h-12 w-full rounded-xl border border-line bg-night px-4 text-base placeholder:text-soft"
        {...rest}
      />
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-soft">{hint}</p>}
    </div>
  )
}
export function Price({ currency, amount, className = '' }: { currency: Currency; amount: number; className?: string }) {
  const Icon = currency === 'coins' ? Coins : Gem
  return (
    <span className={`inline-flex items-center gap-1 font-bold tabular-nums ${className}`}>
      <Icon size={16} aria-hidden className={currency === 'coins' ? 'text-gold' : 'text-sky'} />
      <span className="sr-only">{currency === 'coins' ? 'عملات' : 'جواهر'}</span>
      {amount.toLocaleString('en')}
    </span>
  )
}
export function Section({ title, side, children }: { title: string; side?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {side}
      </div>
      {children}
    </section>
  )
}
export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-2xl border border-dashed border-line px-5 py-8 text-center text-balance text-soft">{children}</p>
)

/** A panel from the bottom of the screen. The browser keeps the focus inside, and Escape closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => (event.preventDefault(), onClose())}
      onClick={(event) => event.target === ref.current && onClose()}
      className="m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-md overflow-visible bg-transparent text-ink backdrop:bg-black/65"
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        className="max-h-[88dvh] overflow-y-auto border-t-2 border-brass bg-card px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <IconButton label="إغلاق" onClick={onClose}><X aria-hidden /></IconButton>
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}
export const Tabs = <T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (value: T) => void; label: string }) => (
  <div role="group" aria-label={label} className="flex gap-1 rounded-xl bg-night p-1">
    {options.map(([id, text]) => (
      <button
        key={id}
        type="button"
        aria-pressed={value === id}
        onClick={() => onChange(id)}
        className={`min-h-11 flex-1 rounded-lg px-2 font-bold ${value === id ? 'bg-raised text-ink' : 'text-soft'}`}
      >
        {text}
      </button>
    ))}
  </div>
)
export const timeOf = (at: number) => {
  const date = new Date(at)
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short' })
}
