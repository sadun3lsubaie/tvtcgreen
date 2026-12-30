import { PhoneOff } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { api, type ChatRow } from './api.ts'
import { ChatsIcon, GamesIcon, MeIcon, RoomsIcon } from './icons.tsx'
import { Auth } from './screens/Auth.tsx'
import { Chats, ChatScreen } from './screens/Chats.tsx'
import { Games } from './screens/Games.tsx'
import { Lobby } from './screens/Lobby.tsx'
import { MeScreen } from './screens/Me.tsx'
import { Person } from './screens/Person.tsx'
import { Rooms } from './screens/Rooms.tsx'
import { Table } from './screens/Table.tsx'
import { VoiceScreen } from './screens/Voice.tsx'
import { type Tab, useApp } from './store.ts'
import { IconButton } from './ui.tsx'

const TABS: [Tab, string, typeof GamesIcon][] = [
  ['games', 'الألعاب', GamesIcon],
  ['rooms', 'الغرف', RoomsIcon],
  ['chats', 'الرسائل', ChatsIcon],
  ['me', 'حسابي', MeIcon],
]

export function App() {
  const { ready, me, start, table, voiceOpen, voice, person, chat, tab, chatsTick, lobby } = useApp()
  useEffect(() => void start(), [start])
  useEffect(() => {
    if (!me) return
    void api<ChatRow[]>('GET', '/chats')
      .then((rows) => useApp.setState({ unread: rows.reduce((sum, row) => sum + row.unread, 0) }))
      .catch(() => {})
  }, [me?.pid, chatsTick, chat])

  let screen = <main className="grid min-h-dvh place-items-center text-soft" role="status">لحظة، نجهز لك الوناسة</main>
  if (ready && !me) screen = <Auth />
  else if (me) {
    screen = table ? <Table />
      : voice && voiceOpen ? <VoiceScreen />
      : chat !== null ? <ChatScreen key={chat} id={chat} />
      : lobby ? <Lobby />
      : (
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-linear-to-b from-[#432347] via-[#7c3553] via-40% to-[#67314b]">
          <main className="flex flex-1 flex-col pt-[max(0.5rem,env(safe-area-inset-top))]">
            {tab === 'games' && <Games />}
            {tab === 'rooms' && <Rooms />}
            {tab === 'chats' && <Chats />}
            {tab === 'me' && <MeScreen />}
          </main>
          <Nav />
        </div>
      )
  }
  return (
    <>
      {screen}
      {me && person && <Person key={person} pid={person} />}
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
            className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 font-logo text-sm font-bold ${tab === id ? 'text-white [text-shadow:0_0_10px_#7a8cff]' : 'text-[#d3a3d6]'}`}
          >
            {/* A blue light behind the open section. */}
            {tab === id && <span aria-hidden className="absolute inset-0 bg-linear-to-b from-[#3d55c4]/70 to-[#2f3f9a]/15 [clip-path:polygon(4%_0,96%_0,86%_100%,14%_100%)]" />}
            <span className="relative">
              <span className={`block ${tab === id ? '[filter:drop-shadow(0_0_5px_#5f7bff)]' : ''}`}><Icon on={tab === id} /></span>
              {id === 'chats' && unread > 0 && (
                <span className="absolute -end-3 -top-1.5 grid min-w-5 place-items-center rounded-full bg-[#ff4d6d] px-1 font-sans text-xs font-bold text-white">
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
