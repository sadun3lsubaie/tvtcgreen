import { ChevronLeft, Flame, HousePlus, Lock, Search, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type RoomRow } from '../api.ts'
import { MicIcon } from '../icons.tsx'
import { useApp } from '../store.ts'
import { art, Avatar, Button, Empty, Field, IconButton, Paper, PictureButton, Sheet, Top } from '../ui.tsx'
import { Daily, type RankRow, Ranks } from './Games.tsx'

type View = 'mine' | 'best' | 'all'
const VIEWS: [View, string][] = [['mine', 'ارتباطاتي'], ['best', 'موصى بها'], ['all', 'اكتشاف']]

export function Rooms() {
  const { run, joinVoice, busy, me } = useApp()
  const [rows, setRows] = useState<RoomRow[] | null>(null)
  const [friends, setFriends] = useState<Set<string>>(new Set())
  const [best, setBest] = useState<RankRow[]>([])
  const [view, setView] = useState<View>('best')
  const [find, setFind] = useState<string | null>(null)
  const [open, setOpen] = useState<'edit' | 'daily' | 'ranks' | null>(null)
  const [secret, setSecret] = useState<RoomRow | null>(null)
  useEffect(() => {
    void run(async () => setRows(await api('GET', '/rooms')))
    void api<{ friends: { pid: string }[] }>('GET', '/friends').then((data) => setFriends(new Set(data.friends.map(({ pid }) => pid))), () => {})
    void api<{ hearts: RankRow[] }>('GET', '/ranks').then(({ hearts }) => setBest(hearts.slice(0, 3)), () => {})
    const timer = setInterval(() => void api<RoomRow[]>('GET', '/rooms').then(setRows, () => {}), 10_000)
    return () => clearInterval(timer)
  }, [run])
  const close = () => setOpen(null)
  const mine = rows?.find((row) => row.mine)
  const others = (rows ?? []).filter((row) => !row.mine && (view !== 'mine' || friends.has(row.owner.pid)) && row.name.includes(find?.trim() ?? ''))
  const enter = (row: RoomRow) => (row.secret ? setSecret(row) : void joinVoice(row.id))
  return (
    <>
      <Top side={<>
        <IconButton label="ابحث عن غرفة" aria-pressed={find !== null} onClick={() => setFind(find === null ? '' : null)}><Search aria-hidden /></IconButton>
        <IconButton label={mine ? 'عدّل غرفتك' : 'افتح غرفتك'} onClick={() => setOpen('edit')}><HousePlus aria-hidden /></IconButton>
        <PictureButton picture="calendar" label="الحضور اليومي" dot={!me!.checkin.done} onClick={() => setOpen('daily')} />
      </>}>
        <h1 className="sr-only">الغرف الصوتية</h1>
        {VIEWS.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`min-h-11 whitespace-nowrap font-bold ${view === id ? 'text-lg' : 'text-white/70'}`}>{text}</button>
        ))}
      </Top>
      <Paper>
        {find !== null && <input type="search" autoFocus aria-label="اسم الغرفة" placeholder="اكتب اسم الغرفة" value={find} onChange={(event) => setFind(event.target.value)} className="min-h-12 rounded-full bg-raised px-5 placeholder:text-soft" />}
        {view === 'all' && (
          <button type="button" onClick={() => setOpen('ranks')} className="flex min-h-16 items-center gap-3 rounded-xl bg-linear-to-l from-[#ffe2a0] to-[#fbcf7c] px-4 font-kufi text-lg font-bold text-[#7a4a00] shadow-[0_2px_0_#dfa850]">
            <img src={art('trophy')} alt="" className="size-12" />قائمة الكرم
            <span className="ms-auto flex">{best.map((row) => <span key={row.pid} className="-ms-3"><Avatar user={row} size={40} /></span>)}</span>
          </button>
        )}
        {view !== 'all' && rows && (
          <div className="flex items-center gap-3 rounded-xl bg-linear-to-l from-[#d9e8ff] to-[#bfd6fb] p-3 text-[#1f4f9e]">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#3b72d6] text-white"><MicIcon /></span>
            <span className="min-w-0 flex-1"><strong className="block truncate">{mine ? mine.name : 'غرفتي'}</strong><span className="block text-sm text-[#3b5a8c]">{mine ? `${mine.people} في الغرفة الآن` : 'افتح مجلسك وادعُ أصدقاءك'}</span></span>
            <Button className="min-h-11" disabled={busy} onClick={() => (mine ? void joinVoice(mine.id) : setOpen('edit'))}>{mine ? 'ادخل غرفتك' : 'أنشئ غرفة'}</Button>
          </div>
        )}
        {rows && (
          <section>
            <h2 className="mb-2 font-bold">{view === 'mine' ? 'غرف أصدقائك' : view === 'best' ? 'غرف تناسبك' : 'غرف الترند'}</h2>
            {others.length === 0 && <Empty picture="tent">{view === 'mine' ? 'ما فيه غرفة لأصدقائك الآن.' : 'ما فيه غرف ثانية الآن. افتح غرفتك وادعُ أصدقاءك.'}</Empty>}
            {view === 'best' ? (
              <ul className="grid grid-cols-2 gap-2.5">
                {others.map((row) => (
                  <li key={row.id}>
                    <button type="button" disabled={busy} onClick={() => enter(row)} className="flex w-full flex-col items-center gap-2 rounded-xl bg-card px-3 py-4 active:bg-raised">
                      <Avatar user={row.owner} size={84} />
                      <span className="flex max-w-full items-center gap-1 font-bold"><span className="truncate">{row.name}</span>{row.secret && <Lock size={14} aria-label="برمز" className="shrink-0 text-soft" />}</span>
                      <People n={row.people} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {others.map((row) => (
                  <li key={row.id}>
                    <button type="button" disabled={busy} onClick={() => enter(row)} className="flex w-full items-center gap-4 rounded-xl bg-card p-3 text-start active:bg-raised">
                      <Avatar user={row.owner} size={64} />
                      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                        <span className="flex max-w-full items-center gap-1 font-bold"><span className="truncate">{row.name}</span>{row.secret && <Lock size={14} aria-label="برمز" className="shrink-0 text-soft" />}</span>
                        <span className="flex gap-2"><People n={row.people} /><span className="flex items-center gap-1 rounded-full bg-[#ffecc0] px-2.5 text-sm font-bold text-[#8a5a00]"><Flame size={14} aria-label="تفاعل الغرفة" />{row.heat}</span></span>
                      </span>
                      <ChevronLeft size={18} aria-hidden className="text-soft" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </Paper>
      {open === 'edit' && <EditRoom room={mine} name={me!.name} onClose={close} />}
      {open === 'daily' && <Daily onClose={close} />}
      {open === 'ranks' && <Ranks first="hearts" onClose={close} />}
      {secret && (
        <Sheet title={secret.name} onClose={() => setSecret(null)}>
          <form className="flex flex-col gap-4" onSubmit={(event) => {
            event.preventDefault()
            void joinVoice(secret.id, String(new FormData(event.currentTarget).get('pass')))
          }}>
            <Field label="رمز الغرفة" name="pass" inputMode="numeric" dir="ltr" required autoComplete="off" />
            <Button type="submit" disabled={busy}>ادخل</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
const People = ({ n }: { n: number }) => <span className="flex items-center gap-1 rounded-full bg-raised px-2.5 text-sm font-bold tabular-nums"><User size={14} aria-label="الحضور" />{n}</span>

function EditRoom({ room, name, onClose }: { room?: RoomRow; name: string; onClose: () => void }) {
  const { run, joinVoice, busy } = useApp()
  const [secret, setSecret] = useState(room?.secret ?? false)
  return (
    <Sheet title={room ? 'عدّل غرفتك' : 'افتح غرفتك'} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        void run(async () => {
          const { id } = await api<{ id: number }>('POST', '/rooms', { name: form.get('name'), notice: form.get('notice'), pass: secret ? form.get('pass') : null })
          onClose()
          await joinVoice(id)
        })
      }}>
        <Field label="اسم الغرفة" name="name" required maxLength={30} defaultValue={room?.name ?? `مجلس ${name}`} />
        <Field label="رسالة الترحيب" name="notice" maxLength={120} defaultValue={room?.notice} />
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-6 accent-brass" checked={secret} onChange={(event) => setSecret(event.target.checked)} />غرفة خاصة برمز</label>
        {secret && <Field label="الرمز" name="pass" inputMode="numeric" pattern="\d{4,8}" dir="ltr" required autoComplete="off" hint="من 4 إلى 8 أرقام." />}
        <Button type="submit" disabled={busy}>{room ? 'احفظ وادخل' : 'افتح'}</Button>
      </form>
    </Sheet>
  )
}
