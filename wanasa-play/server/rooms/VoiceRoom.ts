import { type AuthContext, type Client, Room, validate } from '@colyseus/core'
import { z } from 'zod'
import { MICS, REACTS, type VoiceView, voiceOptions } from '../../shared/protocol.ts'
import { checkPassword, type User } from '../auth.ts'
import { one, run } from '../db.ts'
import { count, sendGift } from '../economy.ts'
import { connect, disconnect, notify } from '../hub.ts'
import { Fail, limitChat } from '../security.ts'
import { cardOf, isBlocked, userByPid } from '../social.ts'
import { chatText, maskText } from '../text.ts'
import { asServerError, joinUser } from './auth.ts'

type RoomRow = { id: number; owner: number; name: string; notice: string; pass: string | null; closed: number; xp: number }
type Guest = { id: number; card: ReturnType<typeof cardOf>; mic: number; muted: boolean; silenced: boolean; reacted: number }

const roomRow = (id: number) => one<RoomRow>('SELECT * FROM rooms WHERE id = ?', id)
/** Users that the owner removed. The list is empty again when the room closes. */
const removed = new Map<number, Set<number>>()
const live = new Map<number, VoiceRoom>()
/** The number of people in each room that is open now. */
export const crowds = () => new Map([...live].map(([id, room]) => [id, room.clients.length]))
export const peopleIn = (id: number) => live.get(id)?.clients.length ?? 0
export const closeVoice = (id: number) => void live.get(id)?.disconnect()
export const refreshVoice = (id: number) => live.get(id)?.sendAll()

/**
 * The sound goes directly between the phones (WebRTC). This room only carries the connection data,
 * so the size stays small. A large room needs a media server.
 */
export class VoiceRoom extends Room {
  maxClients = Number(process.env.VOICE_ROOM_SIZE ?? 16)
  maxMessagesPerSecond = 60
  private rowId = 0
  private guests = new Map<string, Guest>()
  private lockedMics = new Set<number>()

  messages = {
    sync: validate(z.any(), (client: Client) => client.send('view', this.view(client))),
    mic: validate(z.object({ mic: z.int().min(-1).max(MICS - 1) }), (client: Client, { mic }) => {
      const guest = this.guests.get(client.sessionId)!
      const busy = [...this.guests.values()].some((other) => other.mic === mic)
      if (mic >= 0 && (busy || (this.lockedMics.has(mic) && !this.isOwner(client)))) return
      guest.mic = mic
      guest.muted = false
      this.sendAll()
    }),
    mute: validate(z.object({ on: z.boolean() }), (client: Client, { on }) => {
      this.guests.get(client.sessionId)!.muted = on
      this.sendAll()
    }),
    signal: validate(z.object({ to: z.string().max(40), data: z.string().max(12_000) }), (client: Client, { to, data }) => {
      const target = this.clients.getById(to)
      if (target) target.send('signal', { from: client.sessionId, data })
    }),
    chat: validate(z.object({ text: chatText }), async (client: Client, { text }) => {
      await this.reply(client, async () => {
        const guest = this.guests.get(client.sessionId)!
        await limitChat(`room-${guest.id}`)
        this.say(guest, { kind: 'text', text: maskText(text) })
      })
    }),
    gift: validate(z.object({ pid: z.string().max(12), gift: z.string().max(20) }), async (client: Client, message) => {
      await this.reply(client, () => {
        const sender = this.guests.get(client.sessionId)!
        const target = [...this.guests.values()].find((guest) => guest.card.pid === message.pid)
        if (!target) throw new Fail(404, 'خرج هذا العضو من الغرفة.')
        if (isBlocked(sender.id, target.id)) throw new Fail(403, 'ما تقدر ترسل هدية لهذا العضو.')
        sendGift(sender.id, target.id, message.gift, this.rowId)
        this.broadcast('chat', { kind: 'gift', from: sender.card, to: target.card.name, toPid: target.card.pid, gift: message.gift, at: Date.now() })
        for (const id of [sender.id, target.id]) notify(id, 'wallet')
        this.sendAll()
      })
    }),
    react: validate(z.object({ react: z.enum(REACTS) }), (client: Client, { react }) => {
      const guest = this.guests.get(client.sessionId)!
      if (Date.now() - guest.reacted < 250) return
      guest.reacted = Date.now()
      this.broadcast('react', { pid: guest.card.pid, react })
    }),
    lockMic: this.ownerOnly(z.object({ mic: z.int().min(0).max(MICS - 1) }), ({ mic }) => {
      if (!this.lockedMics.delete(mic)) this.lockedMics.add(mic)
    }),
    silence: this.ownerOnly(z.object({ pid: z.string().max(12), on: z.boolean() }), ({ pid, on }) => {
      const guest = [...this.guests.values()].find((other) => other.card.pid === pid)
      if (guest) guest.silenced = on
    }),
    remove: this.ownerOnly(z.object({ pid: z.string().max(12) }), ({ pid }, owner) => {
      const user = userByPid(pid)
      if (user.id === owner.id) return
      removed.set(this.rowId, (removed.get(this.rowId) ?? new Set()).add(user.id))
      for (const client of this.clients) if (this.guests.get(client.sessionId)?.id === user.id) client.leave(4403)
    }),
  }

  static async onAuth(token: string, raw: unknown, context: AuthContext) {
    const user = await joinUser(token, context)
    return asServerError(async () => {
      const options = voiceOptions.parse(raw)
      const row = roomRow(options.room)
      if (!row || row.closed) throw new Fail(404, 'الغرفة مغلقة.')
      if (row.owner === user.id) return user
      if (removed.get(row.id)?.has(user.id) || isBlocked(row.owner, user.id)) throw new Fail(403, 'ما تقدر تدخل هذه الغرفة.')
      if (row.pass && !(await checkPassword(options.pass ?? '', row.pass))) throw new Fail(403, 'رمز الغرفة غير صحيح.')
      return user
    })
  }

  onCreate(raw: unknown) {
    this.rowId = voiceOptions.parse(raw).room
    live.set(this.rowId, this)
  }
  onDispose() {
    if (live.get(this.rowId) === this) live.delete(this.rowId)
    removed.delete(this.rowId)
  }
  onJoin(client: Client, _options: unknown, user: User) {
    // The same account on a new device replaces the old one.
    for (const other of this.clients) if (other !== client && this.guests.get(other.sessionId)?.id === user.id) other.leave(4409)
    this.guests.set(client.sessionId, { id: user.id, card: cardOf(user), mic: -1, muted: false, silenced: false, reacted: 0 })
    connect(user.id, client)
    count(user.id, 'room')
    this.sendAll()
  }
  onLeave(client: Client) {
    const guest = this.guests.get(client.sessionId)
    if (!guest) return
    disconnect(guest.id, client)
    this.guests.delete(client.sessionId)
    this.sendAll()
  }

  private isOwner = (client: Client) => this.guests.get(client.sessionId)?.id === roomRow(this.rowId)?.owner
  private ownerOnly<T extends z.ZodType>(format: T, work: (message: z.output<T>, owner: Guest) => void) {
    return validate(format, (client: Client, message) => {
      if (!this.isOwner(client)) return
      work(message as z.output<T>, this.guests.get(client.sessionId)!)
      this.sendAll()
    })
  }
  private async reply(client: Client, work: () => void | Promise<void>) {
    try {
      await work()
    } catch (error) {
      if (!(error instanceof Fail)) throw error
      client.send('problem', { text: error.message })
    }
  }
  private say(from: Guest, message: { kind: 'text'; text: string }) {
    for (const client of this.clients) {
      const guest = this.guests.get(client.sessionId)
      if (guest && !isBlocked(guest.id, from.id)) client.send('chat', { ...message, from: from.card, at: Date.now() })
    }
  }
  sendAll() {
    for (const client of this.clients) client.send('view', this.view(client))
  }
  private view(client: Client): VoiceView {
    const row = roomRow(this.rowId)
    return {
      id: this.rowId,
      name: row?.name ?? '',
      notice: row?.notice ?? '',
      xp: row?.xp ?? 0,
      owner: this.isOwner(client),
      me: client.sessionId,
      locked: [...this.lockedMics],
      guests: [...this.guests].map(([session, guest]) => ({
        ...guest.card, session, mic: guest.mic, muted: guest.muted, silenced: guest.silenced, owner: guest.id === row?.owner,
      })),
    }
  }
}
export const setRoom = (owner: number, name: string, notice: string, pass: string | null) =>
  run(
    `INSERT INTO rooms (owner, name, notice, pass) VALUES (?, ?, ?, ?)
     ON CONFLICT (owner) DO UPDATE SET name = excluded.name, notice = excluded.notice, pass = excluded.pass`,
    owner, name, notice, pass,
  )
