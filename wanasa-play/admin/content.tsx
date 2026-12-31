import { Ban, CalendarClock, Download, Lock, Megaphone, Mic, MicOff, Newspaper, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { MICS } from '../shared/protocol.ts'
import { Field, Sheet } from '../src/ui.tsx'
import { dateOf, LEVEL, type Role, saveCsv, useList } from './api.ts'
import { Bar, Btn, Card, Filter, inputLook, Num, Problem, Rows, Stat, State, Stats, values, Who } from './parts.tsx'

type Room = { id: number; name: string; notice: string; xp: number; closed: number; secret: number; pid: string; owner: string; avatar: number; frame: string | null; people: number }
export function RoomsPage({ role, open }: { role: Role; open: (page: string) => void }) {
  const { data, error, act } = useList<Room[]>('/rooms', 4)
  const [show, setShow] = useState<'all' | 'live' | 'secret' | 'closed'>('all')
  const [q, setQ] = useState('')
  const [shut, setShut] = useState<Room | null>(null)
  const all = data ?? []
  const live = all.filter((room) => room.people > 0)
  const rows = all.filter((room) => (show === 'all' || (show === 'live' ? room.people > 0 : show === 'secret' ? room.secret : room.closed)) && `${room.name} ${room.owner} ${room.pid} ${room.id}`.includes(q.trim())).sort((a, b) => b.people - a.people || b.id - a.id)
  return (
    <>
      <Stats>
        <Stat icon={Mic} ink="mint" live name="فيها ناس الآن" value={live.length} unit="غرفة" note={`من ${all.length} غرفة`} />
        <Stat icon={Users} name="داخل الغرف الآن" value={live.reduce((sum, room) => sum + room.people, 0)} unit="شخص" />
        <Stat icon={Lock} ink="gold" name="غرف برمز" value={all.filter((room) => room.secret).length} unit="غرفة" />
        <Stat icon={MicOff} ink="bad" name="أغلقتها الإدارة" value={all.filter((room) => room.closed).length} unit="غرفة" />
      </Stats>
      <Bar>
        <Filter label="الغرف" value={show} onChange={setShow} options={[['all', 'الكل'], ['live', 'فيها ناس'], ['secret', 'برمز'], ['closed', 'مغلقة']]} />
        <span className="flex flex-1 flex-wrap justify-end gap-2"><input type="search" aria-label="ابحث عن غرفة" placeholder="الغرفة أو صاحبها" value={q} onChange={(event) => setQ(event.target.value)} className={`${inputLook} w-56!`} />
          <Btn disabled={!rows.length} onClick={() => saveCsv('wanasa-rooms', [['الرقم', 'الغرفة', 'صاحبها', 'رقم الحساب', 'الحضور', 'التفاعل', 'الحالة'], ...rows.map((room) => [room.id, room.name, room.owner, room.pid, room.people, room.xp, room.closed ? 'مغلقة' : 'مفتوحة'])])}><Download size={18} aria-hidden />صدّر الغرف</Btn></span>
      </Bar>
      <Problem text={error} />
      <Rows title="الغرف الصوتية" head={['الرقم', 'الغرفة', 'صاحبها', 'الحضور', 'التفاعل', 'الحالة', 'الإجراء']} empty={!!data && rows.length === 0 && 'ما فيه غرف بهذا الاختيار.'}>
        {rows.map((room) => (
          <tr key={room.id}>
            <td className="text-soft tabular-nums">{room.id}</td>
            <td className="max-w-56"><strong className="flex items-center gap-1.5"><span className="truncate">{room.name}</span>{!!room.secret && <Lock size={14} aria-label="برمز" className="shrink-0 text-gold" />}</strong><span className="block truncate text-sm text-soft">{room.notice}</span></td>
            <td><Who user={{ ...room, name: room.owner }} note={room.pid} onClick={() => open(`users/${room.pid}`)} /></td>
            <td className="whitespace-nowrap"><strong><Num value={room.people} /></strong><span className="text-sm text-soft"> حاضر، {MICS} مقاعد</span></td><td className="tabular-nums">{room.xp.toLocaleString('en')}</td>
            <td>{room.closed ? <State tone="bad">مغلقة</State> : room.people ? <State tone="mint">نشطة</State> : <State tone="soft">فاضية</State>}</td>
            <td>{LEVEL[role] >= 1 && (room.closed ? <Btn look="green" onClick={() => void act('POST', `/rooms/${room.id}`, { closed: false })}>افتحها</Btn> : <Btn look="red" onClick={() => setShut(room)}>أغلقها</Btn>)}</td>
          </tr>
        ))}
      </Rows>
      {shut && <Sheet title={`تغلق ${shut.name}؟`} onClose={() => setShut(null)}><p className="mb-4">كل الموجودين يطلعون الآن ({shut.people})، وصاحبها ما يقدر يفتحها إلا إذا فتحتها الإدارة.</p><Btn look="red" className="min-h-12 w-full" onClick={() => (setShut(null), void act('POST', `/rooms/${shut.id}`, { closed: true }))}>أغلق الغرفة</Btn></Sheet>}
    </>
  )
}

type Post = { id: number; kind: 'news' | 'event'; title: string; body: string; ends: number | null; created: number }
export function Posts({ role }: { role: Role }) {
  const { data, error, act } = useList<Post[]>('/posts')
  const [show, setShow] = useState<'live' | 'event' | 'news' | 'old'>('live')
  const [edit, setEdit] = useState<Post | 'news' | 'event' | null>(null)
  const [gone, setGone] = useState<Post | null>(null)
  const all = data ?? []
  const on = (post: Post) => !post.ends || post.ends > Date.now()
  const rows = all.filter((post) => (show === 'old' ? !on(post) : on(post) && (show === 'live' || post.kind === show)))
  const old = typeof edit === 'object' ? edit : null
  return (
    <>
      <Stats>
        <Stat icon={CalendarClock} ink="gold" name="فعاليات شغالة" value={all.filter((post) => on(post) && post.kind === 'event').length} unit="فعالية" />
        <Stat icon={Newspaper} name="أخبار ظاهرة" value={all.filter((post) => on(post) && post.kind === 'news').length} unit="خبر" />
        <Stat icon={Megaphone} ink="mint" name="تظهر للاعبين الآن" value={all.filter(on).length} unit="منشور" note="في صفحة الألعاب" />
        <Stat icon={CalendarClock} ink="bad" name="انتهت" value={all.filter((post) => !on(post)).length} unit="منشور" />
      </Stats>
      <Bar>
        <Filter label="المنشورات" value={show} onChange={setShow} options={[['live', 'الظاهرة'], ['event', 'الفعاليات'], ['news', 'الأخبار'], ['old', 'الأرشيف']]} />
        {LEVEL[role] >= 1 && <span className="flex flex-wrap gap-2"><Btn look="violet" onClick={() => setEdit('news')}><Plus size={18} aria-hidden />خبر جديد</Btn><Btn look="gold" onClick={() => setEdit('event')}><Plus size={18} aria-hidden />فعالية جديدة</Btn></span>}
      </Bar>
      <Problem text={error} />
      <Rows title="الأخبار والفعاليات" head={['العنوان', 'النوع', 'نُشر', 'ينتهي', 'الحالة', 'الإجراء']} empty={!!data && rows.length === 0 && 'ما فيه منشورات هنا.'}>
        {rows.map((post) => (
          <tr key={post.id}>
            <td className="max-w-80"><strong className="block truncate">{post.title}</strong><span className="block truncate text-sm text-soft">{post.body}</span></td>
            <td>{post.kind === 'event' ? 'فعالية' : 'خبر'}</td><td className="text-soft">{dateOf(post.created)}</td><td className="text-soft">{post.ends ? dateOf(post.ends) : 'مستمر'}</td>
            <td>{on(post) ? <State tone="mint">ظاهر</State> : <State tone="soft">انتهى</State>}</td>
            <td>{LEVEL[role] >= 1 && <span className="flex gap-2"><Btn look="gold" onClick={() => setEdit(post)}>عدّل</Btn>{on(post) && <Btn onClick={() => void act('POST', `/posts/${post.id}`, { title: post.title, body: post.body, days: 0 })}>أوقفه</Btn>}<Btn look="red" onClick={() => setGone(post)}>احذف</Btn></span>}</td>
          </tr>
        ))}
      </Rows>
      {edit && (
        <Sheet title={old ? 'عدّل المنشور' : edit === 'event' ? 'فعالية جديدة' : 'خبر جديد'} onClose={() => setEdit(null)}>
          <form className="flex flex-col gap-4" onSubmit={(event) => {
            const { title, body, days } = values(event)
            const data = { title, body, days: days ? Number(days) : null }
            void act('POST', old ? `/posts/${old.id}` : '/posts', old ? data : { ...data, kind: edit }).then((done) => done && setEdit(null))
          }}>
            <Problem text={error} />
            <Field label="العنوان" name="title" required minLength={3} maxLength={60} defaultValue={old?.title} />
            <label className="font-medium">النص<textarea name="body" required minLength={3} maxLength={600} rows={4} defaultValue={old?.body} className={`mt-1 py-3 font-normal ${inputLook}`} /></label>
            <Field label="ينتهي بعد كم يوم من الآن؟" name="days" type="number" dir="ltr" min={1} max={365} defaultValue={old?.ends && old.ends > Date.now() ? Math.ceil((old.ends - Date.now()) / 86_400_000) : undefined} hint="اتركه فارغاً إذا ما ينتهي." />
            <Btn type="submit" look="gold" className="min-h-12">{old ? 'احفظ التعديل' : 'انشر الآن'}</Btn>
          </form>
        </Sheet>
      )}
      {gone && <Sheet title="تحذف المنشور؟" onClose={() => setGone(null)}><p className="mb-4">"{gone.title}" ينحذف نهائياً. إذا تبغى تخفيه فقط، استخدم "أوقفه".</p><Btn look="red" className="min-h-12 w-full" onClick={() => (setGone(null), void act('DELETE', `/posts/${gone.id}`))}>احذفه نهائياً</Btn></Sheet>}
    </>
  )
}

type Word = { word: string; hits: number; staff: string; created: number }
export function Words() {
  const { data, error, act } = useList<Word[]>('/words')
  const [q, setQ] = useState('')
  const all = data ?? []
  const rows = all.filter(({ word }) => word.includes(q.trim()))
  const top = all.reduce<Word | null>((best, word) => (word.hits > (best?.hits ?? 0) ? word : best), null)
  return (
    <>
      <Stats>
        <Stat icon={Ban} ink="bad" name="كلمات ممنوعة" value={all.length} unit="كلمة" />
        <Stat icon={MicOff} name="مرات الحجب في الدردشة" value={all.reduce((sum, { hits }) => sum + hits, 0)} unit="مرة" />
        <Stat icon={Ban} ink="gold" name="أكثر كلمة انحجبت" value={top?.word ?? 'ما فيه'} note={top ? `${top.hits} مرة` : undefined} />
        <Stat icon={CalendarClock} ink="mint" name="آخر إضافة" value={all[0]?.created ? dateOf(all[0].created) : 'ما فيه'} />
      </Stats>
      <Card title="امنع كلمة جديدة" icon={Plus} className="mb-4">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
          const form = event.currentTarget
          void act('POST', '/words', { word: values(event).word, on: true }).then((done) => done && form.reset())
        }}><div className="min-w-56 flex-1"><Field label="الكلمة" name="word" required minLength={2} maxLength={30} autoComplete="off" /></div><Btn type="submit" look="gold" className="min-h-12!">أضفها للقائمة</Btn></form>
        <p className="mt-3 text-sm text-soft">في الدردشة تظهر *** بدلها، وما تنقبل في الأسماء. الهمزات والتشكيل ما يخدعون الفلتر.</p>
      </Card>
      <Problem text={error} />
      <Rows title="القائمة" side={<input type="search" aria-label="ابحث في الكلمات" placeholder="ابحث" value={q} onChange={(event) => setQ(event.target.value)} className={`${inputLook} w-48!`} />} head={['الكلمة', 'مرات الحجب', 'أضافها', 'التاريخ', 'الإجراء']} empty={!!data && rows.length === 0 && (q ? 'ما فيه نتائج.' : 'القائمة فارغة. أضف الكلمات قبل الإطلاق.')}>
        {rows.map((row) => <tr key={row.word}><td className="font-bold">{row.word}</td><td><Num value={row.hits} /></td><td>{row.staff || 'غير مسجل'}</td><td className="text-soft">{row.created ? dateOf(row.created) : 'غير مسجل'}</td><td><Btn look="red" aria-label={`اسمح بكلمة ${row.word}`} onClick={() => void act('POST', '/words', { word: row.word, on: false })}><Trash2 size={17} aria-hidden />احذف</Btn></td></tr>)}
      </Rows>
    </>
  )
}
