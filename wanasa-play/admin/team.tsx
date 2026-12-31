import { Activity, Ban, Coins, Download, Gift, KeyRound, Mic, Plus, ScrollText, Settings as Gear, ShieldCheck, UserCog, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Field, Sheet } from '../src/ui.tsx'
import { agoOf, api, type Role, ROLES, saveCsv, useList, whenOf } from './api.ts'
import { Bar, Btn, Card, Choice, inputLook, Problem, Rows, Stat, State, Stats, Switch, values } from './parts.tsx'

type Person = { id: number; username: string; role: Role; safe: number; seen: number; actions: number }
const isHere = (person: Person) => Date.now() - person.seen < 60_000
const ROLE_TONE = { owner: 'gold', moderator: 'violet', support: 'soft' } as const
export function StaffPage({ open }: { open: (page: string) => void }) {
  const { data, error, act } = useList<Person[]>('/staff')
  const [add, setAdd] = useState(false)
  const [gone, setGone] = useState<Person | null>(null)
  const all = data ?? []
  return (
    <>
      <Stats>
        <Stat icon={UserCog} ink="gold" name="فريق الإدارة" value={all.length} unit="موظف" />
        <Stat icon={Users} ink="mint" live name="داخل اللوحة الآن" value={all.filter(isHere).length} unit="موظف" />
        <Stat icon={ShieldCheck} name="محمي بخطوتين" value={all.filter(({ safe }) => safe).length} unit={`من ${all.length}`} />
        <Stat icon={Activity} ink="gold" name="إجراءات اليوم" value={all.reduce((sum, { actions }) => sum + actions, 0)} unit="إجراء" />
      </Stats>
      <Problem text={error} />
      <Rows title="الموظفون" side={<Btn look="gold" onClick={() => setAdd(true)}><Plus size={18} aria-hidden />موظف جديد</Btn>} head={['الاسم', 'الصلاحية', 'التحقق بخطوتين', 'آخر ظهور', 'إجراءات اليوم', 'الإجراء']}>
        {all.map((person) => (
          <tr key={person.id}>
            <td><strong dir="ltr">{person.username}</strong></td><td><State tone={ROLE_TONE[person.role]}>{ROLES[person.role]}</State></td>
            <td>{person.safe ? <State tone="mint">شغال</State> : <State tone="bad">مقفل</State>}</td>
            <td>{isHere(person) ? <State tone="mint">داخل الآن</State> : <span className="text-soft">{person.seen ? agoOf(person.seen) : 'ما دخل بعد'}</span>}</td><td className="tabular-nums">{person.actions}</td>
            <td><span className="flex gap-2"><Btn onClick={() => open(`audit?${encodeURIComponent(person.username)}`)}>نشاطه</Btn>
              {person.role !== 'owner' && <><Btn look="gold" onClick={() => void act('POST', `/staff/${person.id}`, { role: person.role === 'moderator' ? 'support' : 'moderator' })}>{person.role === 'moderator' ? 'خله دعم' : 'خله مشرف'}</Btn>
                {!!person.safe && <Btn onClick={() => void act('DELETE', `/staff/${person.id}/code`)}>ضاع جواله</Btn>}<Btn look="red" onClick={() => setGone(person)}>احذف</Btn></>}</span></td>
          </tr>
        ))}
      </Rows>
      {add && (
        <Sheet title="موظف جديد" onClose={() => setAdd(false)}>
          <form className="flex flex-col gap-4" onSubmit={(event) => void act('POST', '/staff', values(event)).then((done) => done && setAdd(false))}>
            <Problem text={error} />
            <Field label="اسم الدخول" name="username" dir="ltr" required autoComplete="off" hint="حروف إنجليزية وأرقام." /><Field label="كلمة المرور" name="password" type="password" dir="ltr" required minLength={12} autoComplete="new-password" hint="12 حرفاً على الأقل." />
            <Choice name="role" label="الصلاحية" options={[['moderator', 'مشرف: يوقف ويغلق وينشر'], ['support', 'دعم: يشوف فقط']]} /><Btn type="submit" look="gold" className="min-h-12">أضفه</Btn>
          </form>
        </Sheet>
      )}
      {gone && <Sheet title={`تحذف ${gone.username}؟`} onClose={() => setGone(null)}><p className="mb-4">يطلع من اللوحة فوراً، وما يقدر يدخل. سجل إجراءاته يبقى.</p><Btn look="red" className="min-h-12 w-full" onClick={() => (setGone(null), void act('DELETE', `/staff/${gone.id}`))}>احذف الموظف</Btn></Sheet>}
    </>
  )
}

type AuditRow = { id: number; staff: string; action: string; detail: string; target: string; created: number }
const ACTIONS = ['إيقاف', 'رفع الإيقاف', 'رصيد', 'مستوى', 'فتح منتج', 'سحب منتج', 'بلاغ', 'إغلاق غرفة', 'فتح غرفة', 'نشر', 'تعديل منشور', 'إيقاف منشور', 'حذف منشور', 'منع كلمة', 'سماح كلمة', 'موظف جديد', 'صلاحية', 'حذف موظف', 'أمان', 'إعدادات']
export function Audit({ q, open }: { q: string; open: (page: string) => void }) {
  const [action, setAction] = useState('')
  const [failed, setFailed] = useState('')
  const query = `q=${encodeURIComponent(q)}&action=${encodeURIComponent(action)}`
  const { data, error } = useList<AuditRow[]>(`/audit?${query}`)
  const { data: today } = useList<{ action: string; n: number }[]>('/audit/today')
  const count = (...names: string[]) => (today ?? []).filter((row) => names.length === 0 || names.includes(row.action)).reduce((sum, { n }) => sum + n, 0)
  const save = async () => {
    const rows = await api<AuditRow[]>('GET', `/audit?all=1&${query}`)
    saveCsv('wanasa-audit', [['الوقت', 'الموظف', 'الإجراء', 'الحساب', 'التفاصيل'], ...rows.map((row) => [new Date(row.created).toISOString(), row.staff, row.action, row.target, row.detail])])
  }
  return (
    <>
      <Stats>
        <Stat icon={ScrollText} name="إجراءات اليوم" value={count()} unit="إجراء" />
        <Stat icon={Ban} ink="bad" name="إيقاف ورفع إيقاف" value={count('إيقاف', 'رفع الإيقاف')} unit="إجراء" note="اليوم" />
        <Stat icon={Coins} ink="gold" name="رصيد ومنتجات" value={count('رصيد', 'فتح منتج', 'سحب منتج', 'مستوى')} unit="إجراء" note="اليوم" />
        <Stat icon={Mic} ink="mint" name="غرف ومنشورات" value={count('إغلاق غرفة', 'فتح غرفة', 'نشر', 'تعديل منشور', 'إيقاف منشور', 'حذف منشور')} unit="إجراء" note="اليوم" />
      </Stats>
      <Bar>
        <form key={q} className="flex w-full max-w-md gap-2" onSubmit={(event) => open(`audit?${encodeURIComponent(values(event).q ?? '')}`)}><input type="search" name="q" defaultValue={q} aria-label="ابحث في السجل" placeholder="موظف، رقم حساب، أو كلمة" className={inputLook} /><Btn type="submit" look="gold">ابحث</Btn></form>
        <span className="flex flex-wrap gap-2"><select aria-label="نوع الإجراء" value={action} onChange={(event) => setAction(event.target.value)} className={`${inputLook} w-auto!`}><option value="">كل الإجراءات</option>{ACTIONS.map((name) => <option key={name}>{name}</option>)}</select>
          <Btn onClick={() => void save().then(() => setFailed(''), (problem: Error) => setFailed(problem.message))}><Download size={18} aria-hidden />نزّل السجل (CSV)</Btn></span>
      </Bar>
      <Problem text={error || failed} />
      <Rows title={q ? `السجل: "${q}"` : 'السجل'} head={['الوقت', 'الموظف', 'الإجراء', 'الحساب', 'التفاصيل']} empty={data?.length === 0 && (q || action ? 'ما فيه نتائج.' : 'ما فيه إجراءات بعد.')}>
        {data?.map((row) => <tr key={row.id}><td className="text-soft whitespace-nowrap">{whenOf(row.created)}</td><td dir="ltr" className="text-end">{row.staff}</td><td className="font-bold whitespace-nowrap">{row.action}</td><td>{row.target ? <button type="button" className="min-h-11 text-gold tabular-nums underline underline-offset-4" onClick={() => open(`users/${row.target}`)}>{row.target}</button> : <span className="text-soft">عام</span>}</td><td className="max-w-md break-words">{row.detail}</td></tr>)}
      </Rows>
    </>
  )
}

type Settings = { open: boolean; signup: boolean; secretRooms: boolean; gifts: boolean; winCoins: number; loseCoins: number; weekend: boolean; staffCode: boolean }
type Loaded = { values: Settings; defaults: Settings; weekendNow: boolean; saved: { staff: string; created: number } | null }
export function SettingsPage() {
  const { data, error, act } = useList<Loaded>('/settings', 0)
  const [next, setNext] = useState<Settings | null>(null)
  const [done, setDone] = useState(false)
  useEffect(() => { if (data) setNext(data.values) }, [data])
  if (!data || !next) return <Problem text={error} />
  const set = (part: Partial<Settings>) => (setDone(false), setNext({ ...next, ...part }))
  const changed = JSON.stringify(next) !== JSON.stringify(data.values)
  const coins = (id: 'winCoins' | 'loseCoins', label: string) => <Field label={label} type="number" dir="ltr" min={0} max={1000} required value={Number.isNaN(next[id]) ? '' : next[id]} onChange={(event) => set({ [id]: event.target.valueAsNumber })} />
  return (
    <form onSubmit={(event) => (event.preventDefault(), void act('POST', '/settings', next).then(setDone))}>
      <Problem text={error} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Card title="التطبيق" icon={Gear}>
          <Switch label="التطبيق مفتوح" note={next.open ? 'الكل يقدر يدخل.' : 'وضع الصيانة: الكل يطلع، ومحد يدخل.'} on={next.open} onChange={(open) => set({ open })} />
          <Switch label="التسجيل الجديد" note={next.signup ? 'أي أحد يقدر يفتح حساب.' : 'الحسابات القديمة فقط.'} on={next.signup} onChange={(signup) => set({ signup })} />
        </Card>
        <Card title="المكافآت" icon={Coins}>
          <div className="grid grid-cols-2 gap-3">{coins('winCoins', 'عملات الفوز')}{coins('loseCoins', 'عملات الخسارة')}</div>
          <Switch label="ضعف العملات في نهاية الأسبوع" note={`الجمعة والسبت بتوقيت الرياض. اليوم ${data.weekendNow ? 'منها' : 'ليس منها'}.`} on={next.weekend} onChange={(weekend) => set({ weekend })} />
        </Card>
        <Card title="الغرف والهدايا" icon={Gift}>
          <Switch label="الغرف الخاصة برمز" note="إذا قفلتها، الغرف القديمة برمز تبقى." on={next.secretRooms} onChange={(secretRooms) => set({ secretRooms })} />
          <Switch label="إرسال الهدايا" note="في الغرف وفي ملف اللاعب." on={next.gifts} onChange={(gifts) => set({ gifts })} />
        </Card>
        <Card title="أمان الفريق" icon={KeyRound}>
          <Switch label="التحقق بخطوتين إلزامي" note="اللي ما شغّله ما يشوف إلا الأرقام العامة. شغّله لحسابك أول." on={next.staffCode} onChange={(staffCode) => set({ staffCode })} />
        </Card>
      </div>
      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-side p-3.5">
        <p role="status" className="text-sm text-soft">{changed ? 'عندك تعديل ما انحفظ.' : done ? <strong className="text-mint">حفظنا الإعدادات، وتطبقت الآن.</strong> : data.saved ? `آخر حفظ: ${whenOf(data.saved.created)}، ${data.saved.staff}` : 'الإعدادات الأصلية.'}</p>
        <span className="flex flex-wrap gap-2"><Btn onClick={() => set(data.defaults)}>رجّع الأصلية</Btn><Btn type="submit" look="gold" disabled={!changed}>احفظ الإعدادات</Btn></span>
      </div>
    </form>
  )
}
