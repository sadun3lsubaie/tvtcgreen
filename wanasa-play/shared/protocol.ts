import { z } from 'zod'
import type { Mode, Move } from './jackaroo.ts'

export const TABLE_ROOM = 'table'
export const VOICE_ROOM = 'voice'
export const INBOX_ROOM = 'inbox'
export const MICS = 8
export const MIN_AGE = 18

/** `open` finds other players. A closed table needs its code. `bots` starts a closed table at once. */
export const tableOptions = z.object({
  mode: z.enum(['solo', 'team']),
  open: z.boolean(),
  quick: z.boolean(),
  bots: z.boolean().optional(),
})
export const voiceOptions = z.object({ room: z.int().positive(), pass: z.string().max(20).optional() })

export const PHRASES = ['يا سلام!', 'لعبة قوية', 'لا تكفى!', 'الحظ معك', 'بسرعة شوي', 'هههههه', 'كفو', 'مباراة ثانية؟']

/** Quick pictures that a person sends in a voice room. */
export const REACTS = ['heart', 'fire', 'clap', 'laugh', 'wow', 'party'] as const
export type React = (typeof REACTS)[number]
/** The number of ready profile pictures. */
export const FACE_COUNT = 18

export type UserCard = { pid: string; name: string; avatar: number; frame: string | null; level: number; rank: string }
export type TableView = {
  mode: Mode
  open: boolean
  quick: boolean
  code: string
  me: number
  host: boolean
  /** Server time, so that a wrong phone clock does not change the countdown. */
  now: number
  deadline: number
  seats: ((UserCard & { bot: boolean; online: boolean }) | null)[]
  game: { marbles: number[][]; cards: number[]; turn: number; turnNo: number } | null
  hand: number[]
  moves: Move[]
  last: { seat: number; move: Move; burned: number | null; id: number } | null
  result: { winners: number[]; rewards: Record<number, { coins: number; xp: number }> } | null
}
export type VoiceGuest = UserCard & { session: string; mic: number; muted: boolean; silenced: boolean; owner: boolean }
export type VoiceView = {
  id: number
  name: string
  notice: string
  xp: number
  owner: boolean
  me: string
  locked: number[]
  guests: VoiceGuest[]
}
export type VoiceMessage = { from: UserCard; at: number } & (
  | { kind: 'text'; text: string }
  | { kind: 'gift'; to: string; toPid: string; gift: string }
)
