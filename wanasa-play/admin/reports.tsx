import { CircleCheck, Download, Flag, ShieldAlert, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Field, Sheet } from '../src/ui.tsx'
import { KINDS, LEVEL, type Overview, type Report, type Role, saveCsv, type Status, STATUS, useList, whenOf } from './api.ts'
import { Priority } from './home.tsx'
import { Bar, Btn, Filter, inputLook, Problem, Rows, Stat, State, Stats, values, Who } from './parts.tsx'

export const TONE = { open: 'gold', resolved: 'mint', rejected: 'soft' } as const

export function Reports({ role, overview, target, open, refresh }: { role: Role; overview: Overview; target: string; open: (page: string) => void; refresh: () => void }) {
  const [status, setStatus] = useState<Status | 'all'>(target ? 'all' : 'open')
  const [kind, setKind] = useState('')
  const { data, error, act } = useList<Report[]>(`/reports?status=${status === 'all' ? '' : status}&kind=${kind}`)
  const [ban, setBan] = useState<Report | null>(null)
  const shown = data?.find(({ id }) => String(id) === target)
  const close = () => open('reports')
  const settle = async (report: Report, next: Status) => {
    if (await act('POST', `/reports/${report.id}`, { status: next })) (close(), refresh())
  }
  const all = overview.closed + overview.reports
  return (
    <>
      <Stats>
        <Stat icon={Flag} ink="gold" name="بلاغات اليوم" value={overview.reportsToday} unit="بلاغ" note={`${overview.reports} قيد المراجعة`} />
        <Stat icon={TriangleAlert} ink="bad" name="عاجلة" value={overview.urgent} unit="بلاغ" note="إساءة أو محتوى غير لائق" />
        <Stat icon={CircleCheck} ink="mint" name="تمت معالجتها" value={overview.closed} unit="بلاغ" note={all ? `${Math.round((overview.closed / all) * 100)}% من كل البلاغات` : 'ما وصل أي بلاغ بعد'} />
        <Stat icon={ShieldAlert} name="حسابات موقوفة" value={overview.banned} unit="حساب" note="الإيقاف ما انتهى" />
      </Stats>
      <Bar>
        <Filter label="حالة البلاغ" value={status} onChange={setStatus} options={[['open', 'قيد المراجعة', overview.reports], ['resolved', 'تمت المعالجة'], ['rejected', 'مرفوضة'], ['all', 'الكل']]} />
        <span className="flex flex-wrap gap-2">
          <select aria-label="نوع البلاغ" value={kind} onChange={(event) => setKind(event.target.value)} className={`${inputLook} w-auto!`}><option value="">كل الأنواع</option>{Object.entries(KINDS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          <Btn disabled={!data?.length} onClick={() => saveCsv('wanasa-reports', [['الرقم', 'الحساب', 'رقم الحساب', 'المبلّغ', 'النوع', 'الشرح', 'الدليل', 'الحالة', 'الوقت'], ...data!.map((row) => [row.id, row.name, row.pid, row.reporter ?? '', KINDS[row.kind]!, row.note, row.evidence, STATUS[row.status], new Date(row.created).toISOString()])])}><Download size={18} aria-hidden />صدّر التقرير</Btn>
        </span>
      </Bar>
      <Problem text={error} />
      <Rows title="البلاغات الواردة" head={['الرقم', 'المبلَّغ عنه', 'المبلّغ', 'المخالفة', 'الوقت', 'الأولوية', 'الحالة', 'الإجراء']} empty={data?.length === 0 && (status === 'open' && !kind ? 'ما فيه بلاغات مفتوحة. كل شيء تمام.' : 'ما فيه بلاغات بهذا الاختيار.')}>
        {data?.map((report) => (
          <tr key={report.id}>
            <td className="text-soft tabular-nums">{report.id}</td>
            <td><Who user={report} note={report.pid} onClick={() => open(`users/${report.pid}`)} /></td>
            <td>{report.reporter ?? 'حساب محذوف'}</td>
            <td className="max-w-64"><strong className="block">{KINDS[report.kind]}</strong><span className="block truncate text-sm text-soft">{report.note || 'بدون شرح'}</span></td>
            <td className="text-soft whitespace-nowrap">{whenOf(report.created)}</td>
            <td><Priority kind={report.kind} /></td>
            <td><State tone={TONE[report.status]}>{STATUS[report.status]}</State></td>
            <td><span className="flex gap-2">
              <Btn look={report.status === 'open' ? 'gold' : 'line'} onClick={() => open(`reports/${report.id}`)}>{report.status === 'open' ? 'راجعه' : 'التفاصيل'}</Btn>
              {LEVEL[role] >= 1 && report.status === 'open' && <Btn look="red" onClick={() => setBan(report)}>أوقف الحساب</Btn>}
            </span></td>
          </tr>
        ))}
      </Rows>
      {shown && !ban && (
        <Sheet title={`بلاغ رقم ${shown.id}`} onClose={close}>
          <div className="flex flex-wrap items-center justify-between gap-3"><Who user={shown} note={shown.pid} /><span className="flex gap-2"><Priority kind={shown.kind} /><State tone={TONE[shown.status]}>{STATUS[shown.status]}</State></span></div>
          <dl className="my-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 [&_dt]:text-soft">
            <dt>المخالفة</dt><dd className="font-bold">{KINDS[shown.kind]}</dd><dt>المبلّغ</dt><dd>{shown.reporter ?? 'حساب محذوف'}</dd><dt>الوقت</dt><dd>{whenOf(shown.created)}</dd><dt>الشرح</dt><dd className="break-words">{shown.note || 'بدون شرح'}</dd>
          </dl>
          <h3 className="mb-1.5 font-bold">الدليل من الدردشة</h3>
          <blockquote className="mb-5 rounded-lg border border-line bg-night p-3 break-words whitespace-pre-line">{shown.evidence || <span className="text-soft">البلاغ ما معه نص من الدردشة.</span>}</blockquote>
          <div className="flex flex-wrap gap-2">
            {LEVEL[role] >= 1 && shown.status === 'open' && <><Btn look="green" onClick={() => void settle(shown, 'resolved')}>تمت المعالجة</Btn><Btn look="red" onClick={() => setBan(shown)}>أوقف الحساب</Btn><Btn onClick={() => void settle(shown, 'rejected')}>ارفض البلاغ</Btn></>}
            {LEVEL[role] >= 1 && shown.status !== 'open' && <Btn onClick={() => void settle(shown, 'open')}>افتحه من جديد</Btn>}
            <Btn onClick={() => open(`users/${shown.pid}`)}>ملف الحساب</Btn>
          </div>
        </Sheet>
      )}
      {ban && <BanSheet name={ban.name} onClose={() => setBan(null)} onBan={async (body) => {
        setBan(null)
        if (await act('POST', `/users/${ban.pid}/ban`, body)) await settle(ban, 'resolved')
      }} />}
    </>
  )
}

export function BanSheet({ name, onClose, onBan }: { name: string; onClose: () => void; onBan: (body: { days: number; reason: string }) => void }) {
  const [days, setDays] = useState(3)
  return (
    <Sheet title={`إيقاف ${name}`} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={(event) => onBan({ days, reason: values(event).reason! })}>
        <div role="group" aria-label="مدة الإيقاف" className="flex flex-wrap gap-2">{([[1, 'يوم'], [3, '3 أيام'], [7, 'أسبوع'], [30, 'شهر'], [3650, 'نهائي']] as const).map(([n, text]) => <Btn key={n} aria-pressed={days === n} look={days === n ? 'gold' : 'line'} onClick={() => setDays(n)}>{text}</Btn>)}</div>
        <Field label="السبب" name="reason" required minLength={3} maxLength={200} hint="يظهر للمستخدم عند الدخول." />
        <p className="text-sm text-soft">الحساب يطلع من التطبيق فوراً، وما يقدر يدخل إلى نهاية المدة.</p>
        <Btn type="submit" look="red" className="min-h-12">أوقف الحساب</Btn>
      </form>
    </Sheet>
  )
}
