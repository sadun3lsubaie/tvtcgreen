import { Client } from '@colyseus/sdk'
import type { UserCard } from '../shared/protocol.ts'

/** The phone app sets VITE_SERVER_URL. A page from the server uses its own address. */
export const server =
  import.meta.env.VITE_SERVER_URL ?? (import.meta.env.DEV ? `http://${location.hostname}:2567` : location.origin)

const KEY = 'wanasa-token'
let token = localStorage.getItem(KEY)
export const client = new Client(server)
if (token) client.auth.token = token
export const hasToken = () => token !== null
export function setToken(next: string | null) {
  token = next
  if (next) localStorage.setItem(KEY, next)
  else localStorage.removeItem(KEY)
  client.auth.token = next ?? ''
}

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
const OFFLINE = 'ما قدرنا نتصل بالخادم. تأكد من الإنترنت وحاول مرة أخرى.'
export async function api<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let reply: Response
  try {
    reply = await fetch(`${server}/api${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, OFFLINE)
  }
  const data = await reply.json().catch(() => null)
  if (!reply.ok) throw new ApiError(reply.status, data?.error ?? OFFLINE)
  return data as T
}
/** The text of an error from the API or from a room. */
export const textOf = (error: unknown) =>
  error instanceof Error && /[\u0600-\u06ff]/.test(error.message) ? error.message : OFFLINE

export type Me = UserCard & {
  username: string
  bio: string
  coins: number
  gems: number
  xp: number
  hearts: number
  board: string | null
  items: string[]
  checkin: { done: boolean; streak: number }
  challenges: { id: string; n: number; claimed: boolean }[]
}
export type Profile = UserCard & {
  bio: string
  hearts: number
  wins: number
  gifts: { gift: string; n: number }[]
  friend: 'none' | 'friend' | 'sent' | 'received'
  blocked: boolean
}
export type ChatRow = { id: number; group: boolean; name: string; text: string | null; at: number | null; unread: number; with?: UserCard }
export type Chat = {
  id: number
  group: boolean
  name: string
  members: UserCard[]
  messages: { id: number; text: string; at: number; mine: boolean; from: string }[]
}
export type RoomRow = { id: number; name: string; notice: string; secret: boolean; heat: number; people: number; owner: UserCard; mine: boolean }
export type Post = { id: number; kind: 'news' | 'event'; title: string; body: string; ends: number | null; created: number }
