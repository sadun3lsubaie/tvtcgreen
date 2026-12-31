import { ArrowRight, LogOut, Send, UserPlus, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { UserCard } from '../../shared/protocol.ts'
import { api, type Chat, type ChatRow } from '../api.ts'
import { useApp } from '../store.ts'
import { art, Avatar, Button, Empty, Field, IconButton, Paper, Sheet, Tabs, timeOf, Top } from '../ui.tsx'

type Friends = { friends: (UserCard & { online: boolean })[]; requests: UserCard[] }
const openChat = (id: number) => useApp.setState({ chat: id })

export function Chats() {
  const { run, busy, chatsTick, friendsTick } = useApp()
  const [tab, setTab] = useState<'chats' | 'friends'>('chats')
  const [rows, setRows] = useState<ChatRow[] | null>(null)
  const [people, setPeople] = useState<Friends | null>(null)
  const [adding, setAdding] = useState(false)
  const [group, setGroup] = useState(false)
  const loadFriends = () => run(async () => setPeople(await api('GET', '/friends')))
  useEffect(() => void run(async () => setRows(await api('GET', '/chats'))), [run, chatsTick])
  useEffect(() => void loadFriends(), [friendsTick])
  const friends = people?.friends ?? []
  const requests = people?.requests ?? []
  return (
    <>
      <Top side={<>
        <IconButton label="مجموعة جديدة" disabled={friends.length === 0} onClick={() => setGroup(true)}><Users aria-hidden /></IconButton>
        <IconButton label="أضف صديق" onClick={() => setAdding(true)}><UserPlus aria-hidden /></IconButton>
      </>}><h1 className="text-xl font-bold">الرسائل</h1></Top>
      <Paper>
      <Tabs label="القسم" value={tab} onChange={setTab} options={[['chats', 'المحادثات'], ['friends', requests.length ? `الأصدقاء (${requests.length} طلب)` : 'الأصدقاء']]} />
      {tab === 'chats' && rows && (rows.length === 0 ? <Empty picture="datesCoffee">ما عندك محادثات. أضف صديقاً وابدأ السوالف.</Empty> : (
        <ul className="flex flex-col gap-2">{rows.map((row) => (
          <li key={row.id}>
            <button type="button" onClick={() => openChat(row.id)} className="flex min-h-18 w-full items-center gap-3 rounded-xl bg-card px-3 py-3 text-start active:bg-raised">
              {row.with ? <Avatar user={row.with} /> : <span className="grid size-11 place-items-center rounded-full bg-raised"><Users size={22} aria-hidden /></span>}
              <span className="min-w-0 flex-1"><span className="block truncate font-bold">{row.name}</span><span className="block truncate text-soft">{row.text ?? 'محادثة جديدة'}</span></span>
              <span className="flex flex-col items-end gap-1 text-sm text-soft">{row.at && timeOf(row.at)}{row.unread > 0 && <span className="min-w-6 rounded-full bg-brass px-1.5 text-center font-bold text-night">{row.unread}</span>}</span>
            </button>
          </li>
        ))}</ul>
      ))}
      {tab === 'friends' && people && (
        <>
          {requests.map((user) => (
            <div key={user.pid} className="flex items-center gap-3 rounded-2xl bg-card p-3">
              <Avatar user={user} /><button type="button" className="min-w-0 flex-1 truncate text-start font-bold" onClick={() => useApp.setState({ person: user.pid })}>{user.name}</button>
              <Button className="min-h-11" disabled={busy} onClick={() => void run(async () => (await api('POST', '/friends/add', { pid: user.pid }), await loadFriends()))}>اقبل</Button>
              <Button className="min-h-11" look="line" disabled={busy} onClick={() => void run(async () => (await api('POST', '/friends/remove', { pid: user.pid }), await loadFriends()))}>ارفض</Button>
            </div>
          ))}
          {friends.length === 0 ? <Empty picture="camelRace">ما عندك أصدقاء بعد. أضفهم برقم الحساب.</Empty> : (
            <ul className="flex flex-col gap-2">{friends.map((user) => (
              <li key={user.pid} className="flex min-h-16 items-center gap-3 rounded-xl bg-card px-3 py-2">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-start" onClick={() => useApp.setState({ person: user.pid })}>
                  <Avatar user={user} /><span className="min-w-0"><span className="block truncate font-bold">{user.name}</span><span className={`text-sm ${user.online ? 'text-mint' : 'text-soft'}`}>{user.online ? 'متصل الآن' : 'غير متصل'}</span></span>
                </button>
                <Button look="second" className="min-h-11" disabled={busy} onClick={() => void run(async () => openChat((await api<{ id: number }>('POST', '/chats/pair', { pid: user.pid })).id))}>راسل</Button>
              </li>
            ))}</ul>
          )}
        </>
      )}
      </Paper>
      {adding && <AddFriend onClose={() => setAdding(false)} />}
      {group && <NewGroup friends={friends} onClose={() => setGroup(false)} />}
    </>
  )
}

function AddFriend({ onClose }: { onClose: () => void }) {
  const me = useApp((app) => app.me)!
  return (
    <Sheet title="أضف صديق" onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={(event) => {
        event.preventDefault()
        useApp.setState({ person: String(new FormData(event.currentTarget).get('pid')) })
        onClose()
      }}>
        <Field label="رقم حساب صديقك" name="pid" inputMode="numeric" pattern="\d{8}" dir="ltr" required autoComplete="off" hint={`8 أرقام. رقمك أنت ${me.pid}.`} />
        <Button type="submit">ابحث</Button>
      </form>
    </Sheet>
  )
}
function NewGroup({ friends, onClose }: { friends: UserCard[]; onClose: () => void }) {
  const { run, busy } = useApp()
  return (
    <Sheet title="مجموعة جديدة" onClose={onClose}>
      <form className="flex flex-col gap-3" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        void run(async () => {
          const { id } = await api<{ id: number }>('POST', '/chats/group', { name: form.get('name'), pids: form.getAll('pids') })
          onClose()
          openChat(id)
        })
      }}>
        <Field label="اسم المجموعة" name="name" required maxLength={20} />
        <fieldset><legend className="font-medium">الأعضاء</legend>
          {friends.map((user) => <label key={user.pid} className="flex min-h-14 items-center gap-3"><input type="checkbox" name="pids" value={user.pid} className="size-6 accent-brass" /><Avatar user={user} size={36} />{user.name}</label>)}
        </fieldset>
        <Button type="submit" disabled={busy}>أنشئ المجموعة</Button>
      </form>
    </Sheet>
  )
}

export function ChatScreen({ id }: { id: number }) {
  const { run, chatsTick, busy } = useApp()
  const [chat, setChat] = useState<Chat | null>(null)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const back = () => useApp.setState({ chat: null })
  useEffect(() => void run(async () => setChat(await api('GET', `/chats/${id}`))), [run, id, chatsTick])
  useEffect(() => void end.current?.scrollIntoView({ block: 'end' }), [chat?.messages.length])
  const other = chat && !chat.group ? chat.members.find((user) => user.pid !== useApp.getState().me!.pid) : undefined
  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col bg-linear-to-b from-plum-top to-plum-deep to-20% pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-2 px-2 py-1">
        <IconButton label="رجوع" onClick={back}><ArrowRight aria-hidden /></IconButton>
        <button type="button" disabled={!other} onClick={() => other && useApp.setState({ person: other.pid })} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-start">
          {other && <Avatar user={other} size={38} />}<span className="truncate text-lg font-bold">{chat?.name}</span>{chat?.group && <span className="text-sm text-soft">{chat.members.length} أعضاء</span>}
        </button>
        {chat?.group && <IconButton label="اخرج من المجموعة" className="text-bad" disabled={busy} onClick={() => void run(async () => (await api('DELETE', `/chats/${id}`), back()))}><LogOut size={20} aria-hidden /></IconButton>}
      </header>
      <div className="paper flex min-h-0 flex-1 flex-col rounded-t-3xl pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div role="log" aria-label="الرسائل" tabIndex={0} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto stars px-4 py-4">
        {chat?.messages.length === 0 && <div className="m-auto rounded-2xl bg-card px-6 py-4 text-center text-soft"><img src={art('datesCoffee')} alt="" className="mx-auto size-24" />سلّم عليه، واكتب أول رسالة.</div>}
        {chat?.messages.map((message) => (
          <div key={message.id} className={`max-w-[80%] rounded-2xl px-4 py-2 break-words ${message.mine ? 'self-start rounded-ss-sm bg-brass text-night' : 'self-end rounded-se-sm bg-card'}`}>
            {chat.group && !message.mine && <p className="text-sm font-bold text-brass">{message.from}</p>}
            <p className="whitespace-pre-line">{message.text}</p>
            <p className={`text-xs ${message.mine ? '' : 'text-soft'}`}>{timeOf(message.at)}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="flex gap-2 px-3 pt-2" onSubmit={(event) => {
        event.preventDefault()
        if (text.trim()) void run(async () => (setChat(await api('POST', `/chats/${id}`, { text })), setText('')))
      }}>
        <input aria-label="اكتب رسالة" placeholder="اكتب رسالة" value={text} maxLength={300} onChange={(event) => setText(event.target.value)} className="min-h-12 min-w-0 flex-1 rounded-full bg-raised px-5 placeholder:text-soft" />
        <IconButton type="submit" label="أرسل" disabled={!text.trim() || busy} className="size-12 rounded-full bg-brass text-night"><Send size={20} aria-hidden className="-scale-x-100" /></IconButton>
      </form>
      </div>
    </main>
  )
}
