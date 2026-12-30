import { ArrowRight, BookOpen, Bot, KeyRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Mode } from '../../shared/jackaroo.ts'
import { api } from '../api.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button, Field, PictureButton, Sheet, Tabs, type Tile, tileStyle } from '../ui.tsx'
import { Balance, Daily, type RankRow, Ranks } from './Games.tsx'

/** The page of Jackaroo: the Majlis, the best players and the kinds of match. */
export function Lobby() {
  const me = useApp((app) => app.me)!
  const { joinTable, busy } = useApp()
  const [length, setLength] = useState<'quick' | 'full'>('quick')
  const [open, setOpen] = useState<'code' | 'help' | 'ranks' | 'daily' | null>(null)
  const [best, setBest] = useState<RankRow[]>([])
  useEffect(() => void api<{ wins: RankRow[] }>('GET', '/ranks').then(({ wins }) => setBest(wins.slice(0, 3)), () => {}), [])
  const quick = length === 'quick'
  const close = () => setOpen(null)
  const start = (mode: Mode, open: boolean, bots = false) => () => void joinTable({ mode, quick, open, ...(bots && { bots }) })
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col bg-violet pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <img src={art('majlis')} alt="" className="pointer-events-none absolute inset-x-0 top-0 w-full [mask-image:linear-gradient(#000_82%,transparent)]" />
      <header className="relative flex items-center gap-2 px-3">
        <button type="button" aria-label="رجوع" onClick={() => useApp.setState({ lobby: false })} className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-deep/70"><ArrowRight aria-hidden /></button>
        <Avatar user={me} size={46} />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{me.name}</p><p className="w-fit rounded-full bg-linear-to-b from-gilt to-gilt-end px-3 text-sm font-bold text-gilt-ink">{me.rank}</p></div>
        <button type="button" aria-label="كيف ألعب؟" onClick={() => setOpen('help')} className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-deep/70"><BookOpen size={22} aria-hidden /></button>
      </header>
      <div className="relative flex min-h-[13.5rem] flex-1 items-start justify-between px-3 pt-3">
        <div className="flex flex-col items-center gap-1">
          <PictureButton picture="calendar" label="الحضور اليومي" dot={!me.checkin.done} onClick={() => setOpen('daily')} />
          <PictureButton picture="marble0" label="ألوان اللوح" onClick={() => useApp.setState({ lobby: false, tab: 'me' })} />
        </div>
        <Balance />
        <button type="button" onClick={() => setOpen('ranks')} aria-label="الترتيب" className="flex w-16 flex-col items-center gap-2 overflow-hidden rounded-xl bg-violet-deep/75 pb-2">
          <span className="w-full bg-linear-to-b from-gilt to-gilt-end py-1 text-sm font-bold text-gilt-ink">الترتيب</span>
          {best.length === 0 && <img src={art('trophy')} alt="" className="size-11" />}
          {best.map((row, index) => <span key={row.pid} className="relative"><Avatar user={row} size={42} /><span className="absolute -end-1 -bottom-1 grid size-5 place-items-center rounded-full bg-brass text-xs font-extrabold text-gilt-ink">{index + 1}</span></span>)}
        </button>
      </div>
      <h1 className="outlined relative text-center text-4xl leading-normal [--edge:#3b7fe0]">جاكارو</h1>
      <div className="relative flex flex-col gap-2.5 px-4 [--color-night:#2c1658] [--color-raised:#6b46c1]">
        <Tabs label="طول المباراة" value={length} onChange={setLength} options={[['quick', 'سريعة'], ['full', 'كاملة']]} />
        <div className="grid h-52 grid-cols-2 grid-rows-2 gap-3">
          <ModeTile tile="purple" title="العب الآن" note="2 ضد 2" picture="heroes" tall disabled={busy} onClick={start('team', true)} />
          <ModeTile tile="green" title="تحدي" note="1 ضد 1" picture="duel" disabled={busy} onClick={start('solo', true)} />
          <ModeTile tile="blue" title="مع أصدقاء" note="2 ضد 2" picture="team" disabled={busy} onClick={start('team', false)} />
        </div>
        <div className="mt-1 grid grid-cols-2 gap-3">
          <Button look="second" disabled={busy} onClick={() => setOpen('code')}><KeyRound size={20} aria-hidden />عندي رمز</Button>
          <Button look="second" disabled={busy} onClick={start('team', false, true)}><Bot size={20} aria-hidden />تدريب</Button>
        </div>
      </div>
      {open === 'code' && (
        <Sheet title="ادخل برمز" onClose={close}>
          <form className="flex flex-col gap-4" onSubmit={(event) => (event.preventDefault(), void joinTable(String(new FormData(event.currentTarget).get('code')).trim()))}>
            <Field label="رمز الطاولة" name="code" dir="ltr" autoCapitalize="none" autoCorrect="off" autoComplete="off" required maxLength={20} />
            <Button type="submit" disabled={busy}>ادخل</Button>
          </form>
        </Sheet>
      )}
      {open === 'help' && <Sheet title="كيف ألعب جاكارو؟" onClose={close}><Help /></Sheet>}
      {open === 'ranks' && <Ranks onClose={close} />}
      {open === 'daily' && <Daily onClose={close} />}
    </main>
  )
}

function ModeTile({ tile, title, note, picture, tall = false, disabled, onClick }: { tile: Tile; title: string; note: string; picture: string; tall?: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={`${title}، ${note}`} disabled={disabled} onClick={onClick} style={tileStyle(tile)}
      className={`relative flex flex-col overflow-hidden rounded-2xl p-2.5 text-start active:translate-y-0.5 disabled:opacity-60 ${tall ? 'row-span-2 justify-end' : ''}`}>
      <img src={art(picture)} alt="" className={`${tall ? '' : 'floaty'} ${tall ? 'absolute inset-0 size-full object-cover object-[50%_30%]' : 'absolute -end-1 bottom-0 w-[58%]'}`} />
      <span aria-hidden className="shine" />
      <span className={`outlined relative leading-tight ${tall ? 'text-center text-[1.7rem]' : 'text-lg'}`}>{title}</span>
      <span className={`relative rounded-md bg-(--edge) px-3 font-kufi text-sm font-extrabold text-white ${tall ? 'mx-auto mt-2' : 'mt-auto w-fit'}`}>{note}</span>
    </button>
  )
}

const CARDS = [
  ['A', 'خرّج حجر، أو امش 1 أو 11'], ['K', 'خرّج حجر، أو امش 13. كل حجر في طريقه يرجع للبيت'], ['Q', 'امش 12'], ['J', 'بدّل حجرك مع حجر لاعب آخر'],
  ['10', 'امش 10، أو احرق ورقة للاعب بعدك ويضيع دوره'], ['7', 'امش 7، أو قسمها على حجرين'], ['5', 'امش 5، أو قدّم حجر لاعب آخر 5'], ['4', 'ارجع 4'], ['غيرها', 'امش بعدد الورقة'],
]
function Help() {
  return (
    <div className="flex flex-col gap-4 leading-relaxed">
      <p>وصّل كل أحجارك لممر الأمان قبل منافسك. في الفريقين، لازم أحجارك وأحجار شريكك.</p>
      <dl className="flex flex-col divide-y divide-line">
        {CARDS.map(([name, text]) => <div key={name} className="flex gap-4 py-2"><dt className="w-12 shrink-0 font-extrabold text-brass">{name}</dt><dd>{text}</dd></div>)}
      </dl>
      <ul className="flex list-disc flex-col gap-2 ps-5">
        <li>إذا وقفت على حجر، يرجع لبيته.</li>
        <li>الحجر على خانة بدايته محمي، وما أحد يعديه.</li>
        <li>ما تقدر تعدي حجرك أنت.</li>
        <li>الممر يحتاج العدد بالضبط.</li>
        <li>إذا ما عندك أي حركة، ترمي ورقة.</li>
        <li>إذا خلصت أحجارك، تلعب بأحجار شريكك.</li>
        <li>في المباراة السريعة، حجران من أحجارك واصلين من البداية.</li>
      </ul>
    </div>
  )
}

