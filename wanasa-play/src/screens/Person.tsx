import { Ban, Flag, Gift, Heart, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { GIFTS } from '../../shared/catalog.ts'
import { api, type Me, type Profile } from '../api.ts'
import { useApp } from '../store.ts'
import { Avatar, Button, Sheet, RankBadge } from '../ui.tsx'
import { GiftSheet } from './Voice.tsx'

const KINDS = [['abuse', 'إساءة أو تحرش'], ['content', 'محتوى غير لائق'], ['cheat', 'غش'], ['spam', 'إزعاج أو إعلان'], ['other', 'سبب آخر']]

export function Person({ pid }: { pid: string }) {
  const { run, busy, say, me } = useApp()
  const [user, setUser] = useState<Profile | null>(null)
  const [part, setPart] = useState<'gift' | 'report' | null>(null)
  const close = () => useApp.setState({ person: null })
  const load = async () => {
    const found = await run(() => api<Profile>('GET', `/users/${encodeURIComponent(pid)}`))
    if (found) setUser(found)
    else close()
  }
  useEffect(() => void load(), [pid])
  if (!user) return null
  const act = (path: string, done: string) =>
    void run(async () => {
      await api('POST', path, { pid })
      say(done)
      await load()
      useApp.setState({ friendsTick: useApp.getState().friendsTick + 1 })
    })
  if (part === 'gift') return <GiftSheet to={user.name} onClose={() => setPart(null)} onSend={(gift) => void run(async () => (useApp.setState({ me: await api<Me>('POST', '/gift', { pid, gift }) }), useApp.getState().showGift({ from: me!, to: user.name, toPid: pid, gift }), await load()))} />
  if (part === 'report') {
    return (
      <Sheet title={`بلاغ عن ${user.name}`} onClose={() => setPart(null)}>
        <form className="flex flex-col gap-4" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const evidence = useApp.getState().voiceChat.flatMap((message) => (message.from.pid === pid && message.kind === 'text' ? [message.text] : [])).join(' | ').slice(-400)
          void run(async () => (await api('POST', '/report', { pid, kind: form.get('kind'), note: form.get('note'), evidence }), say('وصل بلاغك للإدارة.'), close()))
        }}>
          <fieldset><legend className="font-medium">وش المشكلة؟</legend>
            {KINDS.map(([id, text]) => <label key={id} className="flex min-h-11 items-center gap-3"><input type="radio" name="kind" value={id} required className="size-5 accent-brass" />{text}</label>)}
          </fieldset>
          <label className="font-medium">اشرح لنا<textarea name="note" maxLength={300} rows={3} className="mt-1 w-full rounded-xl border border-line bg-night p-3 font-normal text-ink" /></label>
          <p className="text-sm text-soft">إذا كنتم في غرفة صوتية، نرفق آخر رسائله المكتوبة فيها.</p>
          <Button type="submit" disabled={busy}>أرسل البلاغ</Button>
        </form>
      </Sheet>
    )
  }
  const mine = user.pid === me!.pid
  return (
    <Sheet title="الملف" onClose={close}>
      <div className="flex items-center gap-4">
        <Avatar user={user} size={72} />
        <div className="min-w-0"><p className="truncate text-xl font-bold">{user.name}</p><p className="text-soft">المستوى {user.level}، {user.rank}</p><p className="text-sm text-soft">رقم الحساب <span className="select-all">{user.pid}</span></p></div>
        <RankBadge level={user.level} className="ms-auto size-16" />
      </div>
      {user.bio && <p className="mt-3">{user.bio}</p>}
      <p className="my-4 flex gap-6"><span className="flex items-center gap-1.5"><Heart size={18} aria-hidden className="text-brass" /><strong className="tabular-nums">{user.hearts}</strong> قلب</span><span><strong className="tabular-nums">{user.wins}</strong> فوز</span></p>
      {user.gifts.length > 0 && <p className="mb-4 text-soft">هداياه: {user.gifts.map((row) => `${GIFTS.find((gift) => gift.id === row.gift)?.name} ×${row.n}`).join('، ')}</p>}
      {!mine && (
        <div className="flex flex-col gap-2">
          {!user.blocked && (
            <div className="grid grid-cols-2 gap-2">
              {user.friend === 'none' && <Button disabled={busy} onClick={() => act('/friends/add', 'أرسلنا طلب الصداقة.')}><UserPlus size={20} aria-hidden />أضف</Button>}
              {user.friend === 'received' && <Button disabled={busy} onClick={() => act('/friends/add', 'صرتم أصدقاء.')}>اقبل الصداقة</Button>}
              {user.friend === 'sent' && <Button disabled={busy} look="line" onClick={() => act('/friends/remove', 'ألغينا الطلب.')}>ألغِ الطلب</Button>}
              {user.friend === 'friend' && <Button disabled={busy} look="line" onClick={() => act('/friends/remove', 'أزلناه من أصدقائك.')}>أزل الصداقة</Button>}
              <Button look="second" onClick={() => setPart('gift')}><Gift size={20} aria-hidden />أهدِ</Button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button look="bad" disabled={busy} onClick={() => (user.blocked ? act('/unblock', 'رفعنا الحظر.') : act('/block', 'حظرناه.'))}><Ban size={18} aria-hidden />{user.blocked ? 'ارفع الحظر' : 'احظر'}</Button>
            <Button look="bad" onClick={() => setPart('report')}><Flag size={18} aria-hidden />بلّغ</Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
