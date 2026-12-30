import { Client, type Room } from '@colyseus/sdk'
import { create } from 'zustand'
import { playerName, TABLE_ROOM } from '../shared/protocol.ts'

export type Seat = { id: string; name: string; seat: number; ready: boolean }

type Table = {
  room: Room | null
  seats: Seat[]
  busy: boolean
  error: string
  enter: (name: string, code: string) => Promise<void>
  toggleReady: () => void
  leave: () => void
}

const server =
  import.meta.env.VITE_SERVER_URL ??
  (import.meta.env.DEV ? `http://${location.hostname}:2567` : location.origin)

export const useTable = create<Table>((set, get) => ({
  room: null,
  seats: [],
  busy: false,
  error: '',
  async enter(name, code) {
    const parsed = playerName.safeParse(name)
    if (!parsed.success) return set({ error: 'اكتب اسما من 1 إلى 20 حرفا، بدون رموز.' })
    set({ busy: true, error: '' })
    try {
      const client = new Client(server)
      const options = { name: parsed.data }
      const room = code
        ? await client.joinById(code, options)
        : await client.create(TABLE_ROOM, options)
      room.onStateChange((state) => {
        const seats: Seat[] = []
        state.players.forEach((player: Omit<Seat, 'id'>, id: string) => {
          seats.push({ id, name: player.name, seat: player.seat, ready: player.ready })
        })
        set({ seats })
      })
      room.onLeave(() => set({ room: null, seats: [] }))
      set({ room })
    } catch {
      set({ error: code ? 'لم نجد الطاولة، أو أنها ممتلئة.' : 'لم نتصل بالخادم. حاول مرة أخرى.' })
    } finally {
      set({ busy: false })
    }
  },
  toggleReady() {
    const { room, seats } = get()
    const me = seats.find((seat) => seat.id === room?.sessionId)
    if (room && me) room.send('ready', { ready: !me.ready })
  },
  leave() {
    void get().room?.leave()
  },
}))
