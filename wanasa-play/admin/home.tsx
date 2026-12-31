import { Coins, Flag, Gift, Mic, ShieldAlert, Trophy, UserPlus, Users as UsersIcon } from 'lucide-react'
import { useRef } from 'react'
import { GIFTS } from '../shared/catalog.ts'
import { agoOf, KINDS, type Overview, type Report, span, useList, whenOf } from './api.ts'
import { type Day, KindRing, OnlineLine, type Sample, WeekLines } from './charts.tsx'
import { Btn, Card, Num, Problem, Rows, Stat, State, Stats, Who } from './parts.tsx'

type Live = {
  samples: Sample[]
  rooms: { id: number; name: string; owner: string; people: number }[]
  kinds: { kind: string; n: number }[]
  events: { id: string; kind: 'join' | 'win' | 'gift' | 'report'; pid: string; name: string; other: string; extra: string; created: number }[]
}
const EVENTS = {
  join: [UserPlus, 'text-violet', () => 'سجّل حساب جديد'],
  win: [Trophy, 'text-gold', () => 'فاز في مباراة'],
  gift: [Gift, 'text-mint', (event: Live['events'][number]) => `أهدى ${event.other} ${GIFTS.find(({ id }) => id === event.extra)?.name ?? 'هدية'}`],
  report: [Flag, 'text-bad', (event: Live['events'][number]) => `عليه بلاغ: ${KINDS[event.extra] ?? event.extra}`],
} as const

export function Home({ overview, open }: { overview: Overview; open: (page: string) => void }) {
  const { data: live, error } = useList<Live>('/live', 3)
  const { data: week } = useList<Day[]>('/week', 15)
  const { data: reports } = useList<Report[]>('/reports?status=open', 5)
  // The events of the first load are not new.
  const seen = useRef<Set<string> | null>(null)
  if (live && !seen.current) seen.current = new Set(live.events.map(({ id }) => id))
  const change = overview.oldUsers ? Math.round(((overview.newUsers - overview.oldUsers) / overview.oldUsers) * 100) : null
  return (
    <>
      <Problem text={error} />
      {!overview.staff.safe && <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/60 px-4 py-2.5"><span>حسابك محمي بكلمة المرور فقط.</span><Btn look="gold" onClick={() => open('safety')}>شغّل التحقق بخطوتين</Btn></p>}
      <Stats>
        <Stat icon={UsersIcon} ink="mint" live name="متصلين الآن" value={overview.online} unit="لاعب" note={`من ${overview.users.toLocaleString('en')} حساب`} />
        <Stat icon={UserPlus} name="جدد هذا الأسبوع" value={overview.newUsers} unit="حساب" note={change === null ? 'ما فيه أسبوع سابق للمقارنة' : <><span dir="ltr" className={change >= 0 ? 'text-mint' : 'text-bad'}>{change >= 0 ? '+' : ''}{change}%</span> عن الأسبوع السابق</>} />
        <Stat icon={Mic} name="غرف صوتية فيها ناس" value={overview.rooms} unit="غرفة" note={`${overview.listeners} شخص داخلها الآن`} />
        <Stat icon={Coins} ink="gold" name="حركات الرصيد اليوم" value={overview.moves} unit="حركة" note={`${overview.matches} مشاركة في مباريات اليوم`} />
      </Stats>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="نشاط اللاعبين في 7 أيام">{week ? <WeekLines days={week} /> : <div className="h-72" />}</Card>
          <Rows title="بلاغات تنتظرك" side={<Btn onClick={() => open('reports')}>كل البلاغات</Btn>} head={['الحساب', 'المخالفة', 'الوقت', 'الأولوية', 'الإجراء']} empty={reports?.length === 0 && 'ما فيه بلاغات مفتوحة. كل شيء تمام.'}>
            {reports?.slice(0, 5).map((report) => (
              <tr key={report.id}>
                <td><Who user={report} note={report.pid} onClick={() => open(`users/${report.pid}`)} /></td><td>{KINDS[report.kind]}</td><td className="text-soft">{whenOf(report.created)}</td>
                <td><Priority kind={report.kind} /></td><td><Btn look="gold" onClick={() => open(`reports/${report.id}`)}>راجعه</Btn></td>
              </tr>
            ))}
          </Rows>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
          <Card title="أنواع البلاغات">{live && <KindRing kinds={live.kinds} />}</Card>
          <Card title="أكثر الغرف حضور">
            {live?.rooms.length === 0 && <p className="py-4 text-center text-soft">ما فيه غرف فيها ناس الآن.</p>}
            <ul className="-my-2 divide-y divide-line/50">{live?.rooms.map((room) => <li key={room.id} className="flex items-center gap-3 py-2.5"><Mic size={18} aria-hidden className="shrink-0 text-violet" /><span className="min-w-0 flex-1"><strong className="block truncate">{room.name}</strong><span className="block truncate text-sm text-soft">{room.owner}</span></span><span className="text-sm text-soft"><strong className="text-ink"><Num value={room.people} /></strong> حاضر</span></li>)}</ul>
          </Card>
          </div>
        </div>
        <div className="grid min-w-0 content-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <Card title="المتصلون مباشرة" side={<strong className="flex items-center gap-2 text-mint"><span className="pulse-dot" /><Num value={live?.samples.at(-1)?.online ?? overview.online} /></strong>}>
            {live && <OnlineLine samples={live.samples} />}<p className="mt-1 text-sm text-soft">آخر 30 دقيقة، أو من وقت تشغيل الخادم.</p>
          </Card>
          <Card title="يصير الآن">
            {live?.events.length === 0 && <p className="py-6 text-center text-soft">أول ما يتحرك أحد يظهر هنا.</p>}
            <ol className="-my-1 flex max-h-[46rem] flex-col overflow-y-auto" tabIndex={0} aria-label="آخر الأحداث">{live?.events.map((event) => {
              const [Icon, ink, text] = EVENTS[event.kind]
              return (
                <li key={event.id} className={`flex items-start gap-3 rounded-lg px-1 py-2 ${seen.current?.has(event.id) ? '' : 'arrive'}`}>
                  <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-raised ${ink}`}><Icon size={16} aria-hidden /></span>
                  <span className="min-w-0 flex-1"><button type="button" className="font-bold underline decoration-edge underline-offset-4" onClick={() => open(`users/${event.pid}`)}>{event.name}</button> <span>{text(event)}</span><span className="block text-sm text-soft">{agoOf(event.created)}</span></span>
                </li>
              )
            })}</ol>
          </Card>
        </div>
      </div>
      <p className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 ${overview.mismatches ? 'border-bad bg-bad font-bold text-night' : 'border-line bg-card'}`}>
        <span className={`flex items-center gap-2 font-bold ${overview.mismatches ? '' : 'text-mint'}`}><ShieldAlert size={18} aria-hidden />{overview.mismatches ? `انتبه: ${overview.mismatches} حساب رصيده لا يطابق سجله.` : 'كل الأرصدة تطابق السجل.'}</span>
        <span className="text-sm">عند اللاعبين {overview.coins.toLocaleString('en')} عملة و{overview.gems.toLocaleString('en')} جوهرة. الخادم شغال من {span(overview.uptime)}.</span>
      </p>
    </>
  )
}

/** The staff sees abuse first. */
export const Priority = ({ kind }: { kind: string }) =>
  kind === 'abuse' || kind === 'content' ? <State tone="bad">عاجل</State> : kind === 'cheat' ? <State tone="gold">متوسط</State> : <State tone="soft">عادي</State>
