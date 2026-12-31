import type { Client } from '@colyseus/core'

/** The open connections of each user, in all rooms. */
const online = new Map<number, Set<Client>>()
const inbox = new Map<number, Set<Client>>()

function add(map: Map<number, Set<Client>>, id: number, client: Client) {
  const set = map.get(id) ?? new Set()
  map.set(id, set.add(client))
}
function drop(map: Map<number, Set<Client>>, id: number, client: Client) {
  const set = map.get(id)
  set?.delete(client)
  if (set?.size === 0) map.delete(id)
}
export const connect = (id: number, client: Client, isInbox = false) => {
  add(online, id, client)
  if (isInbox) add(inbox, id, client)
}
export const disconnect = (id: number, client: Client) => {
  drop(online, id, client)
  drop(inbox, id, client)
}
export const isOnline = (id: number) => online.has(id)
export const onlineCount = () => online.size
/** Tells the app of one user that something changed. */
export function notify(id: number, type: 'chat' | 'friends' | 'wallet', data: object = {}) {
  for (const client of inbox.get(id) ?? []) client.send(type, data)
}
/** 4503 tells the app that the owner closed it for a time. */
export const kickAll = () => [...online.values()].flatMap((set) => [...set]).forEach((client) => client.leave(4503))
/** Closes each connection of a user, for example after a ban. */
export function kick(id: number) {
  for (const client of [...(online.get(id) ?? [])]) client.leave(4403)
}
