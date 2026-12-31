import type { Room } from '@colyseus/sdk'
import { create } from 'zustand'
import { rankAt } from '../shared/catalog.ts'
import type { Mode } from '../shared/jackaroo.ts'
import { INBOX_ROOM, type React, TABLE_ROOM, type UserCard, type TableView, VOICE_ROOM, type VoiceMessage, type VoiceView } from '../shared/protocol.ts'
import { api, ApiError, client, hasToken, type Me, setToken, textOf } from './api.ts'
import { play } from './sound.ts'
import { VoiceLink } from './voice.ts'

export type Tab = 'games' | 'rooms' | 'chats' | 'me'
type TableOptions = { mode: Mode; open: boolean; quick: boolean; bots?: boolean }

export type Gifted = { from: UserCard; to: string; toPid: string; gift: string }
export type Show = Gifted & { id: number; count: number }

type App = {
  ready: boolean
  /** The owner closed the app for a time. */
  closed: boolean
  me: Me | null
  tab: Tab
  toast: { text: string; bad: boolean; id: number } | null
  /** The profile sheet. */
  person: string | null
  chat: number | null
  /** The new level, when the person has just got a new rank. */
  risen: number | null
  /** True while the page of the game is open. */
  lobby: boolean
  /** Grows when the server says that a list changed. */
  chatsTick: number
  friendsTick: number
  unread: number
  busy: boolean

  table: Room | null
  tableView: TableView | null
  /** Difference between the clock of the server and of this phone. */
  skew: number
  said: Record<number, { text: number; id: number }>

  voice: Room | null
  voiceView: VoiceView | null
  voiceOpen: boolean
  voiceChat: VoiceMessage[]
  link: VoiceLink | null
  /** The gifts that wait for their show. The first one plays now. */
  shows: Show[]
  reacts: { id: number; pid: string; react: React }[]

  start: () => Promise<void>
  signIn: (token: string) => Promise<void>
  signOut: () => void
  showGift: (gift: Gifted) => void
  say: (text: string, bad?: boolean) => void
  /** Runs a request, and shows its error. Returns undefined after an error. */
  run: <T>(work: () => Promise<T>) => Promise<T | undefined>
  refresh: () => Promise<void>
  joinTable: (how: TableOptions | string) => Promise<void>
  leaveTable: () => void
  joinVoice: (room: number, pass?: string) => Promise<boolean>
  leaveVoice: () => void
}

let inbox: Room | null = null
let toastId = 0
const LEFT_BY_USER = 4000

export const useApp = create<App>((set, get) => {
  function lost(code: number) {
    if (code === 4403) get().say('أخرجتك الإدارة من هنا.', true)
    else if (code === 4409) get().say('دخلت من جهاز ثاني.', true)
    else if (code !== LEFT_BY_USER && code !== 4503) get().say('انقطع الاتصال.', true)
  }
  async function openInbox() {
    inbox?.leave().catch(() => {})
    const room = await client.joinOrCreate(INBOX_ROOM)
    inbox = room
    room.onMessage('chat', () => set({ chatsTick: get().chatsTick + 1 }))
    room.onMessage('friends', () => set({ friendsTick: get().friendsTick + 1 }))
    room.onMessage('wallet', () => void get().refresh())
    room.onLeave((code) => {
      if (inbox !== room) return
      inbox = null
      if (code === 4403 || code === 4503) return void get().start()
      setTimeout(() => get().me && !inbox && void openInbox().catch(() => {}), 5000)
    })
  }

  return {
    ready: false,
    closed: false,
    me: null,
    tab: 'games',
    toast: null,
    person: null,
    chat: null,
    risen: null,
    lobby: false,
    chatsTick: 0,
    friendsTick: 0,
    unread: 0,
    busy: false,
    table: null,
    tableView: null,
    skew: 0,
    said: {},
    voice: null,
    voiceView: null,
    voiceOpen: false,
    voiceChat: [],
    link: null,
    shows: [],
    reacts: [],

    async start() {
      if (hasToken()) {
        try {
          set({ me: await api<Me>('GET', '/me'), closed: false })
          void openInbox().catch(() => {})
        } catch (error) {
          if (error instanceof ApiError && error.status === 503) return set({ closed: true, ready: true })
          get().say(textOf(error), true)
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) get().signOut()
        }
      }
      set({ ready: true })
    },
    async signIn(token) {
      setToken(token)
      set({ tab: 'games' })
      await get().start()
    },
    signOut() {
      get().leaveTable()
      get().leaveVoice()
      const old = inbox
      inbox = null
      old?.leave().catch(() => {})
      setToken(null)
      set({ me: null, person: null, chat: null, risen: null, lobby: false, unread: 0 })
    },
    say(text, bad = false) {
      const id = ++toastId
      set({ toast: { text, bad, id } })
      setTimeout(() => get().toast?.id === id && set({ toast: null }), 3500)
    },
    async run(work) {
      set({ busy: true })
      try {
        return await work()
      } catch (error) {
        get().say(textOf(error), true)
        if (error instanceof ApiError && error.status === 401) get().signOut()
        return undefined
      } finally {
        set({ busy: false })
      }
    },
    async refresh() {
      try {
        const me = await api<Me>('GET', '/me')
        const old = get().me
        set({ me, ...(old?.pid === me.pid && rankAt(me.level) > rankAt(old.level) && { risen: me.level }) })
      } catch {
        // The next refresh gets the numbers.
      }
    },

    /** The same gift again makes the number of its show grow. */
    showGift({ from, to, toPid, gift }) {
      play('gift')
      navigator.vibrate?.(gift === 'palace' ? [40, 60, 80] : 30)
      const { shows } = get()
      const same = shows.find((show) => show.from.pid === from.pid && show.toPid === toPid && show.gift === gift)
      if (same) set({ shows: shows.map((show) => (show === same ? { ...show, count: show.count + 1 } : show)) })
      else if (shows.length < 6) set({ shows: [...shows, { from, to, toPid, gift, id: ++toastId, count: 1 }] })
    },

    async joinTable(how) {
      await get().run(async () => {
        const room =
          typeof how === 'string' ? await client.joinById(how, {})
          : how.open ? await client.joinOrCreate(TABLE_ROOM, how)
          : await client.create(TABLE_ROOM, how)
        room.onMessage('view', (view: TableView) => {
          const old = get().tableView
          if (view.last && view.last.id !== old?.last?.id) play(view.last.move.hits.length ? 'hit' : 'move')
          if (view.result && !old?.result) play(view.result.winners.includes(view.me) ? 'win' : 'lose')
          else if (view.game?.turn === view.me && old?.game?.turn !== view.me) play('turn')
          set({ tableView: view, skew: view.now - Date.now() })
        })
        room.onMessage('say', ({ seat, phrase }: { seat: number; phrase: number }) => {
          const id = ++toastId
          set({ said: { ...get().said, [seat]: { text: phrase, id } } })
          setTimeout(() => {
            if (get().said[seat]?.id !== id) return
            const { [seat]: _old, ...rest } = get().said
            set({ said: rest })
          }, 3000)
        })
        room.onLeave((code) => {
          if (get().table !== room) return
          set({ table: null, tableView: null })
          lost(code)
        })
        room.send('sync')
        set({ table: room, tableView: null, said: {} })
      })
    },
    leaveTable() {
      const { table } = get()
      set({ table: null, tableView: null })
      table?.leave().catch(() => {})
    },

    async joinVoice(id, pass) {
      if (get().voiceView?.id === id) {
        set({ voiceOpen: true })
        return true
      }
      get().leaveVoice()
      const done = await get().run(async () => {
        const ice = await api<RTCConfiguration>('GET', '/ice')
        const room = await client.joinOrCreate(VOICE_ROOM, { room: id, ...(pass && { pass }) })
        const link = new VoiceLink(room, ice)
        room.onMessage('view', (view: VoiceView) => {
          set({ voiceView: view })
          link.sync(view)
        })
        room.onMessage('chat', (message: VoiceMessage) => {
          set({ voiceChat: [...get().voiceChat.slice(-99), message] })
          if (message.kind === 'gift') get().showGift(message)
        })
        room.onMessage('react', ({ pid, react }: { pid: string; react: React }) => {
          const id = ++toastId
          set({ reacts: [...get().reacts.slice(-24), { id, pid, react }] })
          setTimeout(() => set({ reacts: get().reacts.filter((other) => other.id !== id) }), 2600)
        })
        room.onMessage('problem', ({ text }: { text: string }) => get().say(text, true))
        room.onLeave((code) => {
          link.close()
          if (get().voice !== room) return
          set({ voice: null, voiceView: null, link: null, voiceOpen: false })
          lost(code)
        })
        room.send('sync')
        set({ voice: room, voiceView: null, voiceChat: [], voiceOpen: true, link })
        return true
      })
      return done === true
    },
    leaveVoice() {
      const { voice, link } = get()
      set({ voice: null, voiceView: null, link: null, voiceOpen: false })
      link?.close()
      voice?.leave().catch(() => {})
    },
  }
})
