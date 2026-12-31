import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { KINDS } from './api.ts'

export type Day = { day: string; players: number; rooms: number; gifts: number; accounts: number }
export type Sample = { at: number; online: number }
const local = 'ar-SA-u-ca-gregory-nu-latn'
const dayName = (day: string, weekday: 'short' | 'long') => new Date(`${day}T12:00:00Z`).toLocaleDateString(local, { weekday, timeZone: 'UTC' })
const clock = (at: number) => new Date(at).toLocaleTimeString(local, { hour: 'numeric', minute: '2-digit' })

// These 3 colors, and the 5 colors of the ring, pass the check for people who do not see all colors.
const SERIES = [['players', 'لعبوا', '#9a70f5'], ['rooms', 'دخلوا الغرف', '#c4951a'], ['gifts', 'أرسلوا هدايا', '#1da56f']] as const
const KIND_COLORS: Record<string, string> = { abuse: '#eb6263', content: '#9a70f5', cheat: '#c4951a', spam: '#338ced', other: '#1da56f' }
const AXIS = { stroke: 'transparent', tick: { fill: '#b8a9cb', fontSize: 13 } }
const Key = ({ color, name, value }: { color: string; name: string; value?: string | number }) => (
  <span className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />{name}{value !== undefined && <strong className="ms-auto ps-3 tabular-nums">{value}</strong>}</span>
)
type Tip = { active?: boolean; label?: string | number; payload?: readonly { dataKey?: unknown; value?: unknown }[] }

/** The people of each day, by what they did. A person can be in more than one line. */
export function WeekLines({ days }: { days: Day[] }) {
  const total = days.reduce((sum, day) => sum + day.players + day.rooms + day.gifts, 0)
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">{SERIES.map(([id, name, color]) => <Key key={id} color={color} name={name} />)}</div>
      {total === 0 ? <p className="grid h-64 place-items-center text-soft">ما فيه نشاط في آخر 7 أيام.</p> : (
        <div className="h-64" dir="ltr" role="img" aria-label={`نشاط آخر 7 أيام. اليوم: ${SERIES.map(([id, name]) => `${name} ${days.at(-1)![id]}`).join('، ')}`}>
          <ResponsiveContainer>
            <AreaChart data={days} margin={{ top: 8, right: 0, bottom: 0, left: 12 }}>
              <defs>{SERIES.map(([id, , color]) => <linearGradient key={id} id={`fill-${id}`} x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.32} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient>)}</defs>
              <CartesianGrid vertical={false} stroke="#45335c" strokeOpacity={0.6} />
              <XAxis dataKey="day" reversed {...AXIS} tickFormatter={(day: string) => (day === days.at(-1)!.day ? 'اليوم' : dayName(day, 'short'))} padding={{ left: 22, right: 22 }} interval="preserveStartEnd" />
              <YAxis orientation="right" width={34} allowDecimals={false} {...AXIS} />
              <Tooltip cursor={{ stroke: '#83709d' }} content={({ active, label, payload }: Tip) => active && payload ? (
                <div dir="rtl" className="min-w-40 rounded-lg border border-line bg-side p-3 text-sm"><strong className="mb-1 block">{dayName(String(label), 'long')}</strong>{SERIES.map(([id, name, color]) => <Key key={id} color={color} name={name} value={Number(payload.find((item) => item.dataKey === id)?.value ?? 0)} />)}</div>
              ) : null} />
              {SERIES.map(([id, , color]) => <Area key={id} dataKey={id} type="monotone" stroke={color} strokeWidth={2} fill={`url(#fill-${id})`} dot={{ r: 3.5, fill: color, stroke: '#20142f', strokeWidth: 2 }} activeDot={{ r: 5, stroke: '#20142f', strokeWidth: 2 }} animationDuration={500} />)}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  )
}

/** The reports of 30 days. The number of each kind stands near its name. */
export function KindRing({ kinds }: { kinds: { kind: string; n: number }[] }) {
  const total = kinds.reduce((sum, { n }) => sum + n, 0)
  if (total === 0) return <p className="grid h-64 place-items-center text-soft">ما فيه بلاغات في آخر 30 يوم.</p>
  return (
    <>
      <div className="relative mx-auto h-44 w-44" role="img" aria-label={`${total} بلاغ في آخر 30 يوم`}>
        <ResponsiveContainer>
          <PieChart><Pie data={kinds} dataKey="n" nameKey="kind" innerRadius="66%" outerRadius="100%" paddingAngle={kinds.length > 1 ? 2 : 0} stroke="none" cornerRadius={4} startAngle={90} endAngle={-270} animationDuration={500}>{kinds.map(({ kind }) => <Cell key={kind} fill={KIND_COLORS[kind]} />)}</Pie></PieChart>
        </ResponsiveContainer>
        <span className="absolute inset-0 grid place-content-center text-center"><strong className="text-3xl leading-none tabular-nums">{total}</strong><span className="text-sm text-soft">بلاغ</span></span>
      </div>
      <div className="mt-4 flex flex-col gap-1.5 text-sm">{kinds.map(({ kind, n }) => <Key key={kind} color={KIND_COLORS[kind]!} name={KINDS[kind] ?? kind} value={`${n} (${Math.round((n / total) * 100)}%)`} />)}</div>
    </>
  )
}

/** The people online now, and in the last 30 minutes. */
export function OnlineLine({ samples }: { samples: Sample[] }) {
  return (
    <div className="h-24" dir="ltr" role="img" aria-label={`المتصلون الآن ${samples.at(-1)!.online}`}>
      <ResponsiveContainer>
        <AreaChart data={samples} margin={{ top: 6, right: 6, bottom: 0, left: 6 }}>
          <defs><linearGradient id="fill-online" x2="0" y2="1"><stop offset="0" stopColor="#4fd694" stopOpacity={0.35} /><stop offset="1" stopColor="#4fd694" stopOpacity={0} /></linearGradient></defs>
          <XAxis dataKey="at" type="number" domain={['dataMin', 'dataMax']} reversed hide />
          <YAxis hide domain={[0, (top: number) => Math.max(top + 1, 4)]} />
          <Tooltip cursor={{ stroke: '#83709d' }} content={({ active, label, payload }: Tip) => (active && payload?.[0] ? <div dir="rtl" className="rounded-lg border border-line bg-side px-3 py-2 text-sm">{clock(Number(label))}: <strong>{String(payload[0].value)}</strong></div> : null)} />
          <Area dataKey="online" type="stepAfter" stroke="#4fd694" strokeWidth={2} fill="url(#fill-online)" isAnimationActive={false} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
