import { levelOf, rankName } from '../shared/catalog.ts'
import type { User } from './auth.ts'
import { all, one, run, transaction } from './db.ts'
import { isOnline, notify } from './hub.ts'
import { Fail } from './security.ts'
import { maskText } from './text.ts'

export type Card = Pick<User, 'id' | 'pid' | 'name' | 'avatar' | 'frame' | 'xp'>
export const cardOf = ({ pid, name, avatar, frame, xp }: Card) => ({ pid, name, avatar, frame, level: levelOf(xp), rank: rankName(xp) })

export function userByPid(pid: string) {
  const user = one<User>('SELECT * FROM users WHERE pid = ?', pid)
  if (!user) throw new Fail(404, 'لم نجد هذا الحساب.')
  return user
}
export const isBlocked = (a: number, b: number) =>
  !!one('SELECT 1 FROM blocks WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', a, b, b, a)
const areFriends = (a: number, b: number) =>
  !!one('SELECT 1 FROM friends WHERE accepted = 1 AND ((a = ? AND b = ?) OR (a = ? AND b = ?))', a, b, b, a)

export function profile(me: User, pid: string) {
  const user = userByPid(pid)
  const link = one<{ a: number; accepted: number }>('SELECT a, accepted FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', me.id, user.id, user.id, me.id)
  return {
    ...cardOf(user),
    bio: user.bio,
    hearts: user.hearts,
    wins: one<{ n: number }>('SELECT COUNT(*) AS n FROM wins WHERE user_id = ?', user.id)!.n,
    gifts: all<{ gift: string; n: number }>('SELECT gift, COUNT(*) AS n FROM gift_log WHERE receiver = ? GROUP BY gift', user.id),
    friend: !link ? 'none' : link.accepted ? 'friend' : link.a === me.id ? 'sent' : 'received',
    blocked: !!one('SELECT 1 FROM blocks WHERE a = ? AND b = ?', me.id, user.id),
  }
}

export function friendList(me: User) {
  const rows = all<Card & { accepted: number; mine: number }>(
    `SELECT u.id, u.pid, u.name, u.avatar, u.frame, u.xp, f.accepted, f.a = ?1 AS mine FROM friends f
     JOIN users u ON u.id = CASE WHEN f.a = ?1 THEN f.b ELSE f.a END WHERE f.a = ?1 OR f.b = ?1 ORDER BY u.name`,
    me.id,
  )
  return {
    friends: rows.filter((row) => row.accepted).map((row) => ({ ...cardOf(row), online: isOnline(row.id) })),
    requests: rows.filter((row) => !row.accepted && !row.mine).map(cardOf),
  }
}
/** Sends a request, or accepts the request of the other user. */
export function befriend(me: User, pid: string) {
  const other = userByPid(pid)
  if (other.id === me.id) throw new Fail(400, 'هذا حسابك أنت.')
  if (isBlocked(me.id, other.id)) throw new Fail(403, 'ما تقدر تضيف هذا الحساب.')
  if (run('UPDATE friends SET accepted = 1 WHERE a = ? AND b = ?', other.id, me.id).changes === 0) {
    run('INSERT OR IGNORE INTO friends (a, b) VALUES (?, ?)', me.id, other.id)
  }
  notify(other.id, 'friends')
}
export function unfriend(me: User, pid: string) {
  const other = userByPid(pid)
  run('DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', me.id, other.id, other.id, me.id)
  notify(other.id, 'friends')
}
export function block(me: User, pid: string, on: boolean) {
  const other = userByPid(pid)
  if (other.id === me.id) throw new Fail(400, 'هذا حسابك أنت.')
  if (!on) return void run('DELETE FROM blocks WHERE a = ? AND b = ?', me.id, other.id)
  transaction(() => {
    run('INSERT OR IGNORE INTO blocks VALUES (?, ?)', me.id, other.id)
    unfriend(me, pid)
  })
}

const members = (chatId: number) =>
  all<Card>('SELECT u.id, u.pid, u.name, u.avatar, u.frame, u.xp FROM chat_members m JOIN users u ON u.id = m.user_id WHERE m.chat_id = ?', chatId)
function chatFor(me: User, chatId: number) {
  const chat = one<{ id: number; name: string | null; owner: number | null; pair: string | null }>(
    'SELECT c.* FROM chats c JOIN chat_members m ON m.chat_id = c.id WHERE c.id = ? AND m.user_id = ?', chatId, me.id,
  )
  if (!chat) throw new Fail(404, 'المحادثة غير موجودة.')
  return chat
}

export function chatList(me: User) {
  const rows = all<{ id: number; name: string | null; text: string | null; at: number | null; unread: number }>(
    `SELECT c.id, c.name, l.text, l.created AS at,
       (SELECT COUNT(*) FROM messages x WHERE x.chat_id = c.id AND x.id > m.read_id AND x.user_id <> m.user_id) AS unread
     FROM chat_members m JOIN chats c ON c.id = m.chat_id
     LEFT JOIN messages l ON l.id = (SELECT MAX(id) FROM messages WHERE chat_id = c.id)
     WHERE m.user_id = ? ORDER BY COALESCE(l.id, 0) DESC, c.id DESC LIMIT 100`,
    me.id,
  )
  return rows.map((row) => {
    const other = row.name === null ? members(row.id).find((member) => member.id !== me.id) : undefined
    return { ...row, group: row.name !== null, name: row.name ?? other?.name ?? 'حساب محذوف', with: other && cardOf(other) }
  })
}
export function openPair(me: User, pid: string) {
  const other = userByPid(pid)
  if (!areFriends(me.id, other.id)) throw new Fail(403, 'الرسائل الخاصة بين الأصدقاء فقط.')
  const pair = [me.id, other.id].sort((a, b) => a - b).join('-')
  return transaction(() => {
    const found = one<{ id: number }>('SELECT id FROM chats WHERE pair = ?', pair)
    if (found) return found.id
    const id = Number(run('INSERT INTO chats (pair) VALUES (?)', pair).lastInsertRowid)
    for (const user of [me.id, other.id]) run('INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)', id, user)
    return id
  })
}
export function createGroup(me: User, name: string, pids: string[]) {
  const others = pids.map(userByPid)
  if (others.some((other) => !areFriends(me.id, other.id))) throw new Fail(403, 'أضف أصدقاءك فقط.')
  return transaction(() => {
    const id = Number(run('INSERT INTO chats (name, owner) VALUES (?, ?)', name, me.id).lastInsertRowid)
    for (const user of new Set([me.id, ...others.map((other) => other.id)])) {
      run('INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)', id, user)
    }
    for (const other of others) notify(other.id, 'chat', { chat: id })
    return id
  })
}
export function leaveGroup(me: User, chatId: number) {
  if (chatFor(me, chatId).name === null) throw new Fail(400, 'هذه ليست مجموعة.')
  run('DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, me.id)
  run('DELETE FROM chats WHERE id = ? AND NOT EXISTS (SELECT 1 FROM chat_members WHERE chat_id = ?)', chatId, chatId)
}
export function readChat(me: User, chatId: number) {
  const chat = chatFor(me, chatId)
  const people = members(chatId)
  const list = all<{ id: number; user_id: number; text: string; created: number }>(
    `SELECT * FROM (SELECT id, user_id, text, created FROM messages WHERE chat_id = ?
      AND user_id NOT IN (SELECT b FROM blocks WHERE a = ?) ORDER BY id DESC LIMIT 100) ORDER BY id`, chatId, me.id,
  )
  run('UPDATE chat_members SET read_id = COALESCE((SELECT MAX(id) FROM messages WHERE chat_id = ?), 0) WHERE chat_id = ? AND user_id = ?', chatId, chatId, me.id)
  const other = people.find((member) => member.id !== me.id)
  return {
    id: chatId,
    group: chat.name !== null,
    name: chat.name ?? other?.name ?? 'حساب محذوف',
    members: people.map(cardOf),
    messages: list.map((message) => ({
      id: message.id, text: message.text, at: message.created, mine: message.user_id === me.id,
      from: people.find((member) => member.id === message.user_id)?.name ?? 'عضو سابق',
    })),
  }
}
export function sendMessage(me: User, chatId: number, text: string) {
  const chat = chatFor(me, chatId)
  const others = members(chatId).filter((member) => member.id !== me.id)
  if (chat.pair && !others.some((other) => areFriends(me.id, other.id))) throw new Fail(403, 'الرسائل الخاصة بين الأصدقاء فقط.')
  run('INSERT INTO messages (chat_id, user_id, text, created) VALUES (?, ?, ?, ?)', chatId, me.id, maskText(text), Date.now())
  for (const other of others) notify(other.id, 'chat', { chat: chatId })
}

export function report(me: User, pid: string, kind: string, note: string, evidence = '') {
  const target = userByPid(pid)
  if (target.id === me.id) throw new Fail(400, 'هذا حسابك أنت.')
  run('INSERT INTO reports (reporter, target, kind, note, evidence, created) VALUES (?, ?, ?, ?, ?, ?)', me.id, target.id, kind, note, evidence, Date.now())
}
