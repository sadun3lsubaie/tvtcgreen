import express, { type Request, type Response, Router } from 'express'
import { settings } from './settings.ts'
import { z } from 'zod'
import { FACE_COUNT, MIN_AGE } from '../shared/protocol.ts'
import { checkPassword, closeSession, hashPassword, login, register, type User, userOf } from './auth.ts'
import { all, one, run } from './db.ts'
import {
  buyItem, challengeState, checkin, checkinState, claimChallenge, heartRanks, ownedItems, sendGift, wearItem, weekRanks,
} from './economy.ts'
import { kick, notify } from './hub.ts'
import { closeVoice, peopleIn, refreshVoice, setRoom } from './rooms/VoiceRoom.ts'
import { addressOf, Fail, isAllowedOrigin, limitAccounts, limitChat, limitLogins, limitRequests } from './security.ts'
import {
  befriend, block, cardOf, chatList, createGroup, friendList, isBlocked, leaveGroup, openPair, profile, readChat, report, sendMessage,
  unfriend, userByPid,
} from './social.ts'
import { chatText, cleanText, displayName, hasBannedWord } from './text.ts'

const password = z.string().min(8, 'كلمة المرور 8 أحرف على الأقل.').max(100, 'كلمة المرور طويلة.')
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'اسم الدخول: حروف إنجليزية وأرقام، من 3 إلى 20.')
const publicName = displayName.refine((text) => !hasBannedWord(text), 'اختر اسماً آخر.')
const publicText = (max: number) =>
  cleanText(0, max, `النص أطول من ${max} حرف.`).refine((text) => !hasBannedWord(text), 'النص فيه كلمة غير مسموحة.')
const born = z.iso.date('اكتب تاريخ ميلادك.').refine((date) => {
  const limit = new Date()
  limit.setUTCFullYear(limit.getUTCFullYear() - MIN_AGE)
  return date >= '1900-01-01' && date <= limit.toISOString().slice(0, 10)
}, `التطبيق لمن عمره ${MIN_AGE} سنة أو أكثر.`)
const pid = z.string().regex(/^\d{8}$/, 'رقم الحساب 8 أرقام.')
const chatId = z.coerce.number().int().positive()

const tokenOf = (req: Request) => req.header('authorization')?.replace(/^Bearer /, '')
const ranked = (rows: ReturnType<typeof heartRanks>) => rows.map(({ id: _id, ...row }) => row)

function wallet(id: number) {
  const user = one<User>('SELECT * FROM users WHERE id = ?', id)!
  return {
    ...cardOf(user),
    username: user.username, bio: user.bio, coins: user.coins, gems: user.gems, xp: user.xp, hearts: user.hearts, board: user.board,
    items: ownedItems(id), checkin: checkinState(id), challenges: challengeState(id),
  }
}

export function api() {
  const app = Router()
  app.use((req, res, next) => {
    const origin = req.header('origin') ?? null
    if (origin && isAllowedOrigin(origin)) {
      res.set({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, DELETE', Vary: 'Origin' })
    }
    res.set('Cache-Control', 'no-store')
    if (req.method === 'OPTIONS') return void res.status(204).end()
    next()
  })
  app.use(async (req, _res, next) => (await limitRequests(addressOf(req)), next()))
  app.use(express.json({ limit: '16kb' }))

  app.post('/register', async (req, res) => {
    const body = z.object({ username, password, name: publicName, born, agree: z.literal(true, 'وافق على القواعد أولاً.') }).parse(req.body)
    await limitAccounts(addressOf(req))
    res.json({ token: await register(body) })
  })
  app.post('/login', async (req, res) => {
    const body = z.object({ username: z.string().trim().toLowerCase().max(100), password: z.string().max(100) }).parse(req.body)
    await limitLogins(addressOf(req))
    await limitLogins(`name-${body.username}`)
    res.json({ token: await login(body.username, body.password) })
  })

  /** A route for a user who is signed in. The result becomes the reply. */
  const route = (method: 'get' | 'post' | 'delete', path: string, work: (me: User, req: Request) => unknown) =>
    app[method](path, async (req: Request, res: Response) => {
      const result = await work(userOf(tokenOf(req)), req)
      res.json(result ?? { ok: true })
    })

  route('post', '/logout', (_me, req) => void closeSession(tokenOf(req)!))
  route('get', '/me', (me) => wallet(me.id))
  route('post', '/me', (me, req) => {
    const body = z.object({ name: publicName, bio: publicText(100), avatar: z.int().min(0).max(FACE_COUNT - 1) }).parse(req.body)
    run('UPDATE users SET name = ?, bio = ?, avatar = ? WHERE id = ?', body.name, body.bio, body.avatar, me.id)
    return wallet(me.id)
  })
  route('delete', '/me', async (me, req) => {
    await limitLogins(`name-${me.username}`)
    if (!(await checkPassword(z.object({ password: z.string().max(100) }).parse(req.body).password, me.pass))) {
      throw new Fail(403, 'كلمة المرور غير صحيحة.')
    }
    const room = one<{ id: number }>('SELECT id FROM rooms WHERE owner = ?', me.id)
    run('DELETE FROM users WHERE id = ?', me.id)
    kick(me.id)
    if (room) closeVoice(room.id)
  })
  route('get', '/ledger', (me) => all('SELECT id, currency, amount, reason, created FROM ledger WHERE user_id = ? ORDER BY id DESC LIMIT 50', me.id))

  route('post', '/checkin', (me) => (checkin(me.id), wallet(me.id)))
  route('post', '/challenge', (me, req) => {
    claimChallenge(me.id, z.object({ id: z.enum(['play', 'win', 'gift', 'room']) }).parse(req.body).id)
    return wallet(me.id)
  })
  route('post', '/buy', (me, req) => (buyItem(me.id, z.object({ id: z.string().max(20) }).parse(req.body).id), wallet(me.id)))
  route('post', '/wear', (me, req) => {
    const body = z.object({ kind: z.enum(['frame', 'board']), id: z.string().max(20).nullable() }).parse(req.body)
    wearItem(me.id, body.kind, body.id)
    return wallet(me.id)
  })
  route('get', '/ranks', () => ({ wins: ranked(weekRanks()), hearts: ranked(heartRanks()) }))
  route('get', '/posts', () => all('SELECT id, kind, title, body, ends, created FROM posts WHERE ends IS NULL OR ends > ? ORDER BY id DESC LIMIT 20', Date.now()))

  route('get', '/users/:pid', (me, req) => profile(me, pid.parse(req.params.pid)))
  route('get', '/friends', friendList)
  const person = (path: string, work: (me: User, pid: string) => unknown) =>
    route('post', path, (me, req) => work(me, z.object({ pid }).parse(req.body).pid))
  person('/friends/add', befriend)
  person('/friends/remove', unfriend)
  person('/block', (me, other) => block(me, other, true))
  person('/unblock', (me, other) => block(me, other, false))
  route('post', '/report', async (me, req) => {
    const body = z.object({
      pid,
      kind: z.enum(['abuse', 'cheat', 'spam', 'content', 'other']),
      note: cleanText(0, 300, 'اكتب 300 حرف أو أقل.'),
      evidence: cleanText(0, 400, 'النص طويل.').optional(),
    }).parse(req.body)
    await limitChat(`report-${me.id}`)
    report(me, body.pid, body.kind, body.note, body.evidence)
  })
  route('post', '/gift', (me, req) => {
    const body = z.object({ pid, gift: z.string().max(20) }).parse(req.body)
    const other = userByPid(body.pid)
    if (isBlocked(me.id, other.id)) throw new Fail(403, 'ما تقدر ترسل هدية لهذا العضو.')
    sendGift(me.id, other.id, body.gift, null)
    notify(other.id, 'wallet')
    return wallet(me.id)
  })

  route('get', '/chats', chatList)
  person('/chats/pair', (me, other) => ({ id: openPair(me, other) }))
  route('post', '/chats/group', (me, req) => {
    const body = z.object({ name: publicName, pids: z.array(pid).min(1, 'اختر صديقاً واحداً على الأقل.').max(30) }).parse(req.body)
    return { id: createGroup(me, body.name, body.pids) }
  })
  route('get', '/chats/:id', (me, req) => readChat(me, chatId.parse(req.params.id)))
  route('post', '/chats/:id', async (me, req) => {
    await limitChat(`chat-${me.id}`)
    sendMessage(me, chatId.parse(req.params.id), z.object({ text: chatText }).parse(req.body).text)
    return readChat(me, chatId.parse(req.params.id))
  })
  route('delete', '/chats/:id', (me, req) => leaveGroup(me, chatId.parse(req.params.id)))

  route('get', '/rooms', (me) => {
    const rows = all<User & { room: number; title: string; notice: string; pass: string | null; heat: number }>(
      `SELECT r.id AS room, r.name AS title, r.notice, r.pass, r.xp AS heat, u.pid, u.name, u.avatar, u.frame, u.xp, u.id
       FROM rooms r JOIN users u ON u.id = r.owner WHERE r.closed = 0 AND u.banned_until < ?1
       AND NOT EXISTS (SELECT 1 FROM blocks WHERE (a = u.id AND b = ?2) OR (a = ?2 AND b = u.id))
       ORDER BY r.xp DESC LIMIT 200`,
      Date.now(), me.id,
    )
    return rows
      .map((row) => ({ id: row.room, name: row.title, notice: row.notice, secret: !!row.pass, heat: row.heat, people: peopleIn(row.room), owner: cardOf(row), mine: row.id === me.id }))
      .sort((a, b) => b.people - a.people)
  })
  route('post', '/rooms', async (me, req) => {
    const body = z.object({
      name: cleanText(2, 30, 'اسم الغرفة من 2 إلى 30 حرفاً.').refine((text) => !hasBannedWord(text), 'اختر اسماً آخر.'),
      notice: publicText(120),
      /** null keeps the room open to all. */
      pass: z.string().regex(/^\d{4,8}$/, 'رمز الغرفة من 4 إلى 8 أرقام.').nullable(),
    }).parse(req.body)
    if (body.pass && !settings().secretRooms) throw new Fail(403, 'الغرف برمز متوقفة الآن.')
    const old = one<{ closed: number }>('SELECT closed FROM rooms WHERE owner = ?', me.id)
    if (old?.closed) throw new Fail(403, 'الإدارة أغلقت غرفتك.')
    setRoom(me.id, body.name, body.notice, body.pass && (await hashPassword(body.pass)))
    const { id } = one<{ id: number }>('SELECT id FROM rooms WHERE owner = ?', me.id)!
    refreshVoice(id)
    return { id }
  })
  /** STUN and TURN addresses for the sound. */
  route('get', '/ice', () => ({
    iceServers: JSON.parse(process.env.ICE_SERVERS ?? '[]') as unknown[],
    iceTransportPolicy: process.env.ICE_RELAY_ONLY === '1' ? 'relay' : 'all',
  }))
  app.use((_req, _res) => {
    throw new Fail(404, 'غير موجود.')
  })
  return app
}
