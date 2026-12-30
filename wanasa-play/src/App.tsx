import { Gamepad2, MessageCircle, Mic, PhoneOff, User } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { api, type ChatRow } from './api.ts'
import { Auth } from './screens/Auth.tsx'
import { Chats, ChatScreen } from './screens/Chats.tsx'
import { Games } from './screens/Games.tsx'
import { MeScreen } from './screens/Me.tsx'
import { Person } from './screens/Person.tsx'
import { Rooms } from './screens/Rooms.tsx'
import { Table } from './screens/Table.tsx'
import { VoiceScreen } from './screens/Voice.tsx'
import { type Tab, useApp } from './store.ts'
import { IconButton } from './ui.tsx'

const TABS: [Tab, string, typeof User][] = [
  ['games', 'الألعاب', Gamepad2],
  ['rooms', 'الغرف', Mic],
  ['chats', 'الرسائل', MessageCircle],
  ['me', 'حسابي', User],
]

export function App() {
  const { ready, me, start, table, voiceOpen, voice, person, chat, tab, chatsTick } = useApp()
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
      : (
        <div className="mx-auto flex min-h-dvh max-w-md flex-col">
          <main className="flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-6">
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
      <div aria-hidden className="roof -mb-px text-card" />
      <nav aria-label="الأقسام" className="flex bg-card px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        {TABS.map(([id, text, Icon]) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => {
              useApp.setState({ tab: id })
              scrollTo(0, 0)
            }}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-sm font-medium ${tab === id ? 'text-brass' : 'text-soft'}`}
          >
            <span className="relative">
              <Icon size={24} aria-hidden />
              {id === 'chats' && unread > 0 && (
                <span className="absolute -end-3 -top-1.5 grid min-w-5 place-items-center rounded-full bg-brass px-1 text-xs font-bold text-night">
                  {unread > 99 ? 99 : unread}
                  <span className="sr-only"> رسالة جديدة</span>
                </span>
              )}
            </span>
            {text}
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
