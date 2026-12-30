import { Copy, Heart, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { type Currency, ITEMS, type ItemKind, levelStart } from '../../shared/catalog.ts'
import { api, type Me } from '../api.ts'
import { setSound, soundOn } from '../sound.ts'
import { useApp } from '../store.ts'
import { Avatar, Button, Empty, FACES, Field, IconButton, Price, Section, Sheet, timeOf } from '../ui.tsx'
import { Rules } from './Rules.tsx'

type Entry = { id: number; currency: Currency; amount: number; reason: string; created: number }

export function MeScreen() {
  const { me: found, run, signOut, say, busy } = useApp()
  const me = found!
  const [sheet, setSheet] = useState<'edit' | 'ledger' | 'rules' | 'delete' | null>(null)
  const [sound, setSoundState] = useState(soundOn())
  const from = levelStart(me.level)
  const to = levelStart(me.level + 1)
  const close = () => setSheet(null)
  return (
    <div className="flex flex-col gap-7">
      <header className="flex items-center gap-4">
        <Avatar user={me} size={76} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-extrabold">{me.name}</h1>
          <button type="button" className="flex min-h-11 items-center gap-1.5 text-soft" onClick={() => void navigator.clipboard.writeText(me.pid).then(() => say('نسخنا رقمك.'), () => say(`رقمك ${me.pid}`))}>رقم الحساب {me.pid}<Copy size={15} aria-label="انسخ" /></button>
        </div>
        <IconButton label="عدّل ملفك" onClick={() => setSheet('edit')}><Pencil aria-hidden /></IconButton>
      </header>
      <div>
        <p className="mb-1.5 flex justify-between"><strong>المستوى {me.level}، {me.rank}</strong><span className="text-soft tabular-nums">{me.xp - from} من {to - from}</span></p>
        <progress aria-label="التقدم للمستوى التالي" value={me.xp - from} max={to - from} className="h-2.5 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-mint [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:bg-mint" />
      </div>
      <div className="flex items-center justify-between rounded-2xl bg-card px-4 py-3">
        <Price currency="coins" amount={me.coins} className="text-lg" /><Price currency="gems" amount={me.gems} className="text-lg" />
        <span className="flex items-center gap-1 text-lg font-bold"><Heart size={16} className="text-brass" aria-label="قلوب" />{me.hearts}</span>
        <button type="button" className="min-h-11 font-bold text-brass" onClick={() => setSheet('ledger')}>السجل</button>
      </div>
      <Section title="المتجر">
        <p className="mb-3 text-sm text-soft">العملات من اللعب والحضور. الجواهر من حضور الأسبوع وترتيب الأسبوع. ما فيه شراء بفلوس حقيقية.</p>
        <div className="flex flex-col gap-4"><Shop kind="frame" title="إطارات الصورة" /><Shop kind="board" title="ألوان لوح جاكارو" /></div>
      </Section>
      <Section title="الإعدادات">
        <div className="flex flex-col divide-y divide-line/60 rounded-2xl bg-card px-4 [&>*]:min-h-13 [&>*]:text-start">
          <label className="flex items-center justify-between">أصوات اللعب<input type="checkbox" className="size-6 accent-brass" checked={sound} onChange={(event) => (setSound(event.target.checked), setSoundState(event.target.checked))} /></label>
          <button type="button" onClick={() => setSheet('rules')}>القواعد والخصوصية</button>
          <button type="button" onClick={() => void run(() => api('POST', '/logout')).then(signOut)}>سجّل الخروج</button>
          <button type="button" className="text-bad" onClick={() => setSheet('delete')}>احذف حسابي</button>
        </div>
      </Section>
      {sheet === 'edit' && <Edit onClose={close} />}
      {sheet === 'ledger' && <Ledger onClose={close} />}
      {sheet === 'rules' && <Sheet title="القواعد والخصوصية" onClose={close}><Rules /></Sheet>}
      {sheet === 'delete' && (
        <Sheet title="تحذف حسابك؟" onClose={close}>
          <form className="flex flex-col gap-4" onSubmit={(event) => {
            event.preventDefault()
            const password = new FormData(event.currentTarget).get('password')
            void run(async () => (await api('DELETE', '/me', { password }), signOut(), say('حذفنا حسابك.')))
          }}>
            <p>الحذف نهائي. نمسح رصيدك ورسائلك وغرفتك وأصدقاءك.</p>
            <Field label="كلمة المرور" name="password" type="password" dir="ltr" required autoComplete="current-password" />
            <Button type="submit" look="bad" disabled={busy}>احذف نهائياً</Button>
          </form>
        </Sheet>
      )}
    </div>
  )
}

function Shop({ kind, title }: { kind: ItemKind; title: string }) {
  const { me, run, busy, say } = useApp()
  const update = (path: string, body: object, done: string) => void run(async () => (useApp.setState({ me: await api<Me>('POST', path, body) }), say(done)))
  return (
    <div>
      <h3 className="mb-2 font-bold">{title}</h3>
      <ul className="grid grid-cols-3 gap-2">
        {ITEMS.filter((item) => item.kind === kind).map((item) => {
          const owned = me!.items.includes(item.id)
          const worn = me![kind] === item.id
          return (
            <li key={item.id} className="flex flex-col items-center gap-2 rounded-2xl bg-card p-3 text-center">
              {kind === 'frame' ? <span className="py-1.5"><Avatar user={{ avatar: me!.avatar, frame: item.id }} size={46} /></span>
                : <span aria-hidden className="h-14 w-12 rounded-xl border-4 border-dotted border-white/50" style={{ background: item.color }} />}
              <span className="text-sm font-bold">{item.name}</span>
              <Button look={owned ? (worn ? 'line' : 'second') : 'main'} className="min-h-11 w-full px-1 text-sm" disabled={busy || (!owned && me![item.currency] < item.amount)}
                onClick={() => (owned ? update('/wear', { kind, id: worn ? null : item.id }, worn ? 'شلناه.' : 'لبسناه لك.') : update('/buy', { id: item.id }, `صار عندك ${item.name}.`))}>
                {owned ? (worn ? 'شيله' : 'استخدمه') : <Price currency={item.currency} amount={item.amount} className="[&>svg]:text-night!" />}
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Edit({ onClose }: { onClose: () => void }) {
  const { me, run, busy } = useApp()
  const [avatar, setAvatar] = useState(me!.avatar)
  return (
    <Sheet title="عدّل ملفك" onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        void run(async () => (useApp.setState({ me: await api<Me>('POST', '/me', { name: form.get('name'), bio: form.get('bio'), avatar }) }), onClose()))
      }}>
        <div role="group" aria-label="الصورة" className="grid grid-cols-4 justify-items-center gap-3">
          {FACES.map((face, index) => (
            <button key={face.name} type="button" aria-label={face.name} aria-pressed={avatar === index} onClick={() => setAvatar(index)} className={`rounded-full p-1 ${avatar === index ? 'ring-3 ring-brass' : ''}`}><Avatar user={{ avatar: index, frame: null }} size={54} /></button>
          ))}
        </div>
        <Field label="اسمك" name="name" required maxLength={20} defaultValue={me!.name} />
        <Field label="نبذة عنك" name="bio" maxLength={100} defaultValue={me!.bio} />
        <Button type="submit" disabled={busy}>احفظ</Button>
      </form>
    </Sheet>
  )
}

function Ledger({ onClose }: { onClose: () => void }) {
  const run = useApp((app) => app.run)
  const [rows, setRows] = useState<Entry[] | null>(null)
  useEffect(() => void run(async () => setRows(await api('GET', '/ledger'))), [run])
  return (
    <Sheet title="سجل الرصيد" onClose={onClose}>
      {rows?.length === 0 && <Empty>ما فيه حركات.</Empty>}
      <ul className="divide-y divide-line/60">
        {rows?.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 py-3">
            <span><span className="block font-bold">{row.reason}</span><span className="text-sm text-soft">{timeOf(row.created)}</span></span>
            <span className={`flex items-center gap-1 ${row.amount > 0 ? 'text-mint' : 'text-ink'}`} dir="ltr">{row.amount > 0 ? '+' : '-'}<Price currency={row.currency} amount={Math.abs(row.amount)} /></span>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
