import { PhoneOff } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { api, type ChatRow } from './api.ts'
import { ChatsIcon, GamesIcon, MeIcon, RoomsIcon } from './icons.tsx'
import { Auth } from './screens/Auth.tsx'
import { Chats, ChatScreen } from './screens/Chats.tsx'
import { Games } from './screens/Games.tsx'
import { GiftShow } from './screens/GiftShow.tsx'
import { Lobby } from './screens/Lobby.tsx'
import { MeScreen } from './screens/Me.tsx'
import { Person } from './screens/Person.tsx'
import { RankUp } from './screens/Ranks.tsx'
import { Rooms } from './screens/Rooms.tsx'
import { Table } from './screens/Table.tsx'
import { VoiceScreen } from './screens/Voice.tsx'
import { type Tab, useApp } from './store.ts'
import { art, Button, IconButton } from './ui.tsx'

const TABS: [Tab, string, typeof GamesIcon][] = [
  ['games', 'الألعاب', GamesIcon],
  ['rooms', 'الغرف', RoomsIcon],
  ['chats', 'الرسائل', ChatsIcon],
  ['me', 'حسابي', MeIcon],
]

export function App() {
  const { ready, closed, me, start, table, voiceOpen, voice, person, chat, tab, chatsTick, lobby, risen } = useApp()
  useEffect(() => void start(), [start])
  useEffect(() => {
    if (!me) return
    void api<ChatRow[]>('GET', '/chats')
      .then((rows) => useApp.setState({ unread: rows.reduce((sum, row) => sum + row.unread, 0) }))
      .catch(() => {})
  }, [me?.pid, chatsTick, chat])

  let screen = <main className="grid min-h-dvh place-items-center text-soft" role="status">لحظة، نجهز لك الوناسة</main>
  if (closed) {
    screen = (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
        <img src={art('datesCoffee')} alt="" className="size-36" />
        <h1 className="text-2xl font-bold">نجهز لك شي أحلى</h1>
        <p className="text-soft">التطبيق في صيانة الآن. حسابك ورصيدك محفوظين.</p>
        <Button className="w-full" onClick={() => void start()}>جرّب مرة ثانية</Button>
      </main>
    )
  } else if (ready && !me) screen = <Auth />
  else if (me) {
    screen = table ? <Table />
      : voice && voiceOpen ? <VoiceScreen />
      : chat !== null ? <ChatScreen key={chat} id={chat} />
      : lobby ? <Lobby />
      : (
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-linear-to-b from-plum-top via-plum via-40% to-plum-end">
          <main className="flex flex-1 flex-col pt-[max(0.5rem,env(safe-area-inset-top))]">
            <motion.div key={tab} className="flex flex-1 flex-col" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}>
              {tab === 'games' && <Games />}
              {tab === 'rooms' && <Rooms />}
              {tab === 'chats' && <Chats />}
              {tab === 'me' && <MeScreen />}
            </motion.div>
          </main>
          <Nav />
        </div>
      )
  }
  return (
    <>
      {screen}
      {me && person && <Person key={person} pid={person} />}
      {me && <GiftShow />}
      {me && risen !== null && !table && <RankUp level={risen} />}
      <Toast />
    </>
  )
}

function Nav() {
  const { tab, unread, voiceView, leaveVoice } = useApp()
  return (
    <div className="sticky bottom-0 z-10">
      {voiceView && (
        <div className="mx-3 mb-2 flex items-center gap-2 rounded-xl bg-mint ps-4 text-night">
          <button type="button" className="min-h-12 flex-1 truncate text-start font-bold" onClick={() => useApp.setState({ voiceOpen: true })}>
            أنت في غرفة {voiceView.name}
          </button>
          <IconButton label="اخرج من الغرفة" className="text-night active:bg-black/10" onClick={leaveVoice}><PhoneOff size={20} aria-hidden /></IconButton>
        </div>
      )}
      <nav aria-label="الأقسام" className="flex bg-bar px-2 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        {TABS.map(([id, text, Icon]) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => {
              useApp.setState({ tab: id })
              scrollTo(0, 0)
            }}
            className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 font-logo text-sm font-bold ${tab === id ? 'text-white [text-shadow:0_0_10px_#7a8cff]' : 'text-tab'}`}
          >
            {/* A blue light behind the open section. */}
            {tab === id && <span aria-hidden className="absolute inset-0 bg-linear-to-b from-glow/70 to-glow-end/15 [clip-path:polygon(4%_0,96%_0,86%_100%,14%_100%)]" />}
            <span className="relative">
              <motion.span className={`block ${tab === id ? '[filter:drop-shadow(0_0_5px_#5f7bff)]' : ''}`} animate={{ scale: tab === id ? 1.12 : 1, y: tab === id ? -2 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}><Icon on={tab === id} /></motion.span>
              {id === 'chats' && unread > 0 && (
                <span className="absolute -end-3 -top-1.5 grid min-w-5 place-items-center rounded-full bg-alert px-1 font-sans text-xs font-bold text-white">
                  {unread > 99 ? 99 : unread}
                  <span className="sr-only"> رسالة جديدة</span>
                </span>
              )}
            </span>
            <span className="relative">{text}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

function Toast() {
  const toast = useApp((app) => app.toast)
  return (
    // A popover stays above an open sheet.
    <div role="status" ref={(node) => { if (node && toast) { node.hidePopover?.(); node.showPopover?.() } }} popover="manual"
      className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] bottom-auto m-0 w-full bg-transparent px-4">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.p
            key={toast.id}
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`mx-auto w-fit max-w-sm rounded-xl px-4 py-3 text-center font-bold shadow-lg shadow-black/50 ${toast.bad ? 'bg-bad text-night' : 'bg-mint text-night'}`}
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
