import { ChevronLeft, Copy, Pencil } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { type Currency, levelStart } from '../../shared/catalog.ts'
import { api, type Me, type Profile } from '../api.ts'
import { setSound, soundOn } from '../sound.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button, Empty, FACES, Field, Price, RankBadge, Sheet, timeOf } from '../ui.tsx'
import { Daily } from './Games.tsx'
import { RankList } from './Ranks.tsx'
import { Rules } from './Rules.tsx'
import { Shop } from './Shop.tsx'

type Entry = { id: number; currency: Currency; amount: number; reason: string; created: number }

export function MeScreen() {
  const { me: found, run, signOut, say, busy } = useApp()
  const me = found!
  const [sheet, setSheet] = useState<'edit' | 'ledger' | 'shop' | 'daily' | 'rules' | 'delete' | 'ranks' | null>(null)
  const [sound, setSoundState] = useState(soundOn())
  const [wins, setWins] = useState(0)
  const [friends, setFriends] = useState(0)
  useEffect(() => {
    void api<Profile>('GET', `/users/${me.pid}`).then((mine) => setWins(mine.wins), () => {})
    void api<{ friends: unknown[] }>('GET', '/friends').then((data) => setFriends(data.friends.length), () => {})
  }, [me.pid])
  const from = levelStart(me.level)
  const to = levelStart(me.level + 1)
  const close = () => setSheet(null)
  return (
    <div className="flex flex-col gap-3 px-4 pt-4 pb-6">
      <button type="button" aria-label="عدّل ملفك" onClick={() => setSheet('edit')} className="flex items-center gap-4 text-start">
        <span className="relative"><Avatar user={me} size={84} /><span className="absolute end-0 bottom-0 grid size-7 place-items-center rounded-full bg-pink"><Pencil size={14} aria-hidden /></span></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-2xl font-bold">{me.name}</span>
          <span className="mt-1 flex items-center gap-2 text-sm"><strong className="text-level">المستوى {me.level}</strong><progress aria-label="التقدم للمستوى التالي" value={me.xp - from} max={to - from} className="h-2 flex-1 overflow-hidden rounded-full [&::-moz-progress-bar]:bg-level-bar [&::-webkit-progress-bar]:bg-black/30 [&::-webkit-progress-value]:bg-level-bar" /><span className="tabular-nums">{me.xp - from}/{to - from}</span></span>
        </span>
        <ChevronLeft aria-hidden />
      </button>
      <button type="button" className="-mt-2 flex min-h-11 w-fit items-center gap-1.5 text-soft" onClick={() => void navigator.clipboard.writeText(me.pid).then(() => say('نسخنا رقمك.'), () => say(`رقمك ${me.pid}`))}>رقم الحساب {me.pid}<Copy size={15} aria-label="انسخ" /></button>
      <dl className="grid grid-cols-3 divide-x divide-white/20 pb-2 text-center">
        {[['أصدقائي', friends], ['قلوبي', me.hearts], ['فوزي', wins]].map(([name, n]) => <div key={name} className="flex flex-col-reverse"><dt className="text-sm text-soft">{name}</dt><dd className="text-lg font-bold tabular-nums">{n}</dd></div>)}
      </dl>
      <ul aria-label="كؤوسي" className="paper grid grid-cols-4 rounded-2xl py-3 text-center text-sm">
        {['جاكارو', 'كيرم', 'لودو', 'بلوت'].map((name, index) => (
          <li key={name}><img src={art('trophy')} alt="" className={`mx-auto size-14 ${index || !wins ? 'opacity-45 grayscale' : ''}`} />
            <span className="block font-bold">{name}</span><span className="text-soft">{index ? 'قريباً' : `${wins} فوز`}</span></li>
        ))}
      </ul>
      <Menu>
        <Row picture={<Avatar user={me} size={36} />} name="الصورة والاسم" onClick={() => setSheet('edit')} />
        <Row picture={<RankBadge level={me.level} />} name="مستواي" onClick={() => setSheet('ranks')}>{me.rank}</Row>
        <Row picture="gem" name="محفظتي" onClick={() => setSheet('ledger')}><Price currency="coins" amount={me.coins} /><Price currency="gems" amount={me.gems} /></Row>
        <Row picture="giftBox" name="المتجر" onClick={() => setSheet('shop')} />
        <Row picture="calendar" name="مركز المكافآت" onClick={() => setSheet('daily')}>{me.checkin.done ? 'حضرت اليوم' : 'احضر الآن'}</Row>
      </Menu>
      <div className="paper flex flex-col divide-y divide-line/60 rounded-2xl px-4 [&>*]:min-h-13 [&>*]:text-start">
        <label className="flex items-center justify-between font-bold">أصوات اللعب<input type="checkbox" className="size-6 accent-brass" checked={sound} onChange={(event) => (setSound(event.target.checked), setSoundState(event.target.checked))} /></label>
        <button type="button" className="font-bold" onClick={() => setSheet('rules')}>القواعد والخصوصية</button>
        <button type="button" className="font-bold" onClick={() => void run(() => api('POST', '/logout')).then(signOut)}>سجّل الخروج</button>
        <button type="button" className="font-bold text-bad" onClick={() => setSheet('delete')}>احذف حسابي</button>
      </div>
      {sheet === 'ranks' && <Sheet title="المستويات" onClose={close}><RankList /></Sheet>}
      {sheet === 'daily' && <Daily onClose={close} />}
      {sheet === 'shop' && <Shop onClose={close} />}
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

const Menu = ({ children }: { children: ReactNode }) => <div className="paper flex flex-col rounded-2xl py-2">{children}</div>
const Row = ({ picture, name, children, onClick }: { picture: ReactNode; name: string; children?: ReactNode; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex min-h-14 items-center gap-3 px-4 text-start active:bg-raised">
    {typeof picture === 'string' ? <img src={art(picture)} alt="" className="size-9" /> : picture}<span className="flex-1 font-bold">{name}</span>
    <span className="flex gap-3 text-sm font-bold text-gold">{children}</span><ChevronLeft size={18} aria-hidden className="text-soft" />
  </button>
)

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
          {FACES.map((name, index) => ({ name, index })).sort((a, b) => Number(b.index > 15) - Number(a.index > 15)).map(({ name, index }) => (
            <button key={name} type="button" aria-label={name} aria-pressed={avatar === index} onClick={() => setAvatar(index)} className={`rounded-full p-1 ${avatar === index ? 'ring-3 ring-brass' : ''}`}><Avatar user={{ avatar: index, frame: null }} size={62} /></button>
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
