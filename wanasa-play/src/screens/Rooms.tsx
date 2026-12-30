import { Flame, Lock, Plus, Settings, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type RoomRow } from '../api.ts'
import { useApp } from '../store.ts'
import { Avatar, Button, Empty, Field, Sheet } from '../ui.tsx'

export function Rooms() {
  const { run, joinVoice, busy, me } = useApp()
  const [rows, setRows] = useState<RoomRow[] | null>(null)
  const [edit, setEdit] = useState(false)
  const [secret, setSecret] = useState<RoomRow | null>(null)
  useEffect(() => {
    void run(async () => setRows(await api('GET', '/rooms')))
    const timer = setInterval(() => void api<RoomRow[]>('GET', '/rooms').then(setRows, () => {}), 10_000)
    return () => clearInterval(timer)
  }, [run])
  const mine = rows?.find((row) => row.mine)
  const others = rows?.filter((row) => !row.mine) ?? []
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-kufi text-4xl leading-normal font-bold">الغرف الصوتية</h1>
      {rows && (mine ? (
        <div className="flex gap-2">
          <Button className="flex-1" disabled={busy} onClick={() => void joinVoice(mine.id)}>ادخل غرفتك</Button>
          <Button look="second" onClick={() => setEdit(true)}><Settings size={20} aria-hidden />عدّل</Button>
        </div>
      ) : <Button onClick={() => setEdit(true)}><Plus aria-hidden />افتح غرفتك</Button>)}
      {rows && others.length === 0 && <Empty>ما فيه غرف ثانية الآن. افتح غرفتك وادعُ أصدقاءك.</Empty>}
      <ul className="flex flex-col gap-3">
        {others.map((row) => (
          <li key={row.id}>
            <button type="button" disabled={busy} onClick={() => (row.secret ? setSecret(row) : void joinVoice(row.id))} className="flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-start active:bg-raised">
              <Avatar user={row.owner} size={52} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-bold"><span className="truncate">{row.name}</span>{row.secret && <Lock size={15} aria-label="برمز" className="shrink-0 text-soft" />}</span>
                <span className="block truncate text-sm text-soft">{row.notice || `غرفة ${row.owner.name}`}</span>
              </span>
              <span className="flex flex-col items-end gap-1 text-sm tabular-nums">
                <span className={`flex items-center gap-1 ${row.people ? 'text-mint' : 'text-soft'}`}><Users size={15} aria-label="الحضور" />{row.people}</span>
                <span className="flex items-center gap-1 text-soft"><Flame size={15} aria-label="تفاعل الغرفة" />{row.heat}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {edit && <EditRoom room={mine} name={me!.name} onClose={() => setEdit(false)} />}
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
    </div>
  )
}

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
