import { X } from 'lucide-react'
import { motion } from 'motion/react'
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useEffect, useId, useRef } from 'react'
import { type Currency, ITEMS, rankAt } from '../shared/catalog.ts'
import type { UserCard } from '../shared/protocol.ts'

/** Pictures from the `art` folder, for example art('rose'). */
const pictures = import.meta.glob<string>('./art/*.webp', { eager: true, import: 'default' })
export const art = (name: string) => pictures[`./art/${name}.webp`]!

const photos = import.meta.glob<string>('./art/faces/*.webp', { eager: true, import: 'default' })
/** The real photo of a profile picture. The sources are in CREDITS.md. */
export const facePhoto = (index: number) => photos[`./art/faces/${index}.webp`] ?? photos['./art/faces/0.webp']!
/** The names of the profile pictures. The number of a picture is saved on the server, so add new ones at the end. */
export const FACES = ['صقر', 'حصان عربي', 'أسد', 'الرياض ليلاً', 'هلال', 'وردة', 'قطة بيضاء', 'ناقة', 'قناع نيون', 'ظل رجل', 'وشاح في الصحراء', 'بشت وقت الغروب', 'رداء أحمر', 'ورد جوري', 'صقر حر', 'قطة مرقطة', 'ولد بشماغ', 'لاعب ورق']

const cards = import.meta.glob<string>('./art/cards/*.webp', { eager: true, import: 'default' })
/** The picture of a real playing card, for example cardPhoto('KH'). */
export const cardPhoto = (id: string) => cards[`./art/cards/${id}.webp`]!
const reacts = import.meta.glob<string>('./art/react/*.webp', { eager: true, import: 'default' })
export const reactPhoto = (id: string) => reacts[`./art/react/${id}.webp`]!

const ranks = import.meta.glob<string>('./art/ranks/*.webp', { eager: true, import: 'default' })
/** The badge of a level. It has no text, so the name of the rank must stand near it. */
export const RankBadge = ({ level, className = 'size-9' }: { level: number; className?: string }) => (
  <img src={ranks[`./art/ranks/${rankAt(level)}.webp`]} alt="" className={`shrink-0 ${className}`} />
)

export const GIFT_ART: Record<string, string> = { dates: 'datesCoffee', rose: 'rose', oud: 'censer', falcon: 'falcon', tent: 'tent', palace: 'palace' }

export function Avatar({ user, size = 44 }: { user: Pick<UserCard, 'avatar' | 'frame'>; size?: number }) {
  const ring = ITEMS.find((item) => item.id === user.frame)?.color ?? '#ffffff'
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className="shrink-0 overflow-visible">
      <clipPath id="bust"><circle cx="24" cy="24" r="21.5" /></clipPath>
      <circle cx="24" cy="24" r="24" fill={ring} />
      <image href={facePhoto(user.avatar)} x="2.5" y="2.5" width="43" height="43" clipPath="url(#bust)" />
    </svg>
  )
}

const looks = {
  main: 'bg-pink text-white',
  second: 'bg-raised text-ink',
  line: 'border border-edge text-ink',
  bad: 'border border-bad/60 text-bad',
}
/** A button that is off: a quiet color, and words that are still clear. */
const OFF = 'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-raised disabled:text-soft'
export function Button({ look = 'main', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof looks }) {
  return (
    <button
      type="button"
      className={`flex min-h-12 items-center justify-center gap-2 rounded-full px-4 font-bold transition-[scale] active:scale-[0.98] ${OFF} ${looks[look]} ${className}`}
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
      className={`grid size-11 shrink-0 place-items-center rounded-full active:bg-raised ${OFF} ${className}`}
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
        className="min-h-12 w-full rounded-xl border border-edge bg-night px-4 text-ink text-base placeholder:text-soft"
        {...rest}
      />
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-soft">{hint}</p>}
    </div>
  )
}
export function Price({ currency, amount, className = '' }: { currency: Currency; amount: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-bold tabular-nums ${className}`}>
      <img src={art(currency === 'coins' ? 'coin' : 'gem')} alt="" className="size-[1.35em]" />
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
export const Empty = ({ children, picture }: { children: ReactNode; picture?: string }) => (
  <div className="px-5 py-6 text-center text-soft">
    {picture && <img src={art(picture)} alt="" className="mx-auto mb-2 size-36" />}
    <p className="text-balance">{children}</p>
  </div>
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
      className="m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-md overflow-visible bg-transparent backdrop:bg-black/60"
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        className="max-h-[88dvh] paper overflow-y-auto rounded-t-3xl px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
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
  <div role="group" aria-label={label} className="flex gap-1 rounded-full bg-raised p-1">
    {options.map(([id, text]) => (
      <button
        key={id}
        type="button"
        aria-pressed={value === id}
        onClick={() => onChange(id)}
        className={`min-h-11 flex-1 rounded-full px-2 font-bold ${value === id ? 'bg-night text-ink' : 'text-soft'}`}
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

/** The top of a screen: plum, with small pictures at the end. */
export const Top = ({ children, side }: { children: ReactNode; side?: ReactNode }) => (
  <header className="flex min-h-14 items-center justify-between gap-3 px-4">
    <div className="flex min-w-0 items-center gap-3">{children}</div>
    <div className="flex shrink-0 items-center">{side}</div>
  </header>
)
/** The light sheet that holds the lists. */
export const Paper = ({ children }: { children: ReactNode }) => (
  <div className="paper mt-2 flex flex-1 flex-col gap-5 rounded-t-3xl px-4 pt-5 pb-6">{children}</div>
)
/** A button that is a picture. */
export function PictureButton({ picture, label, onClick, dot }: { picture: string; label: string; onClick: () => void; dot?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="relative grid size-11 place-items-center transition-[scale] active:scale-90">
      <img src={art(picture)} alt="" className={`size-9 ${dot ? 'ringing' : ''}`} />
      {dot && <span className="absolute end-1 top-1 size-2.5 rounded-full bg-alert ring-2 ring-bar" />}
    </button>
  )
}
/** The tile of a game, with a dark lower edge. */
export const TILES = {
  blue: ['#8cc4ff', '#dcefff', '#3b7fe0'],
  gold: ['#f1b548', '#ffe9b5', '#d0672a'],
  green: ['#7ed069', '#e0f6c9', '#3a9a3f'],
  orange: ['#f5a046', '#ffe2b8', '#d9582a'],
  pink: ['#f294d3', '#ffe2f4', '#c43a97'],
  purple: ['#b18cf3', '#ece1ff', '#7a3fe0'],
} as const
export type Tile = keyof typeof TILES
export const tileStyle = (tile: Tile) => {
  const [from, to, edge] = TILES[tile]
  return { '--edge': edge, background: `linear-gradient(160deg, ${from} 25%, ${to})`, boxShadow: `0 4px 0 ${edge}, inset 0 0 0 1.5px #ffffff66` } as React.CSSProperties
}
