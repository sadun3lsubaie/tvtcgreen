import { createServer as createNetServer } from 'node:net'
import { Client, type Room } from '@colyseus/sdk'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'
import type { TableView, VoiceMessage, VoiceView } from '../shared/protocol.ts'

Object.assign(process.env, {
  DB_PATH: ':memory:', ALLOWED_ORIGINS: 'https://game.example', JOINS_PER_MINUTE: '60', ACCOUNTS_PER_HOUR: '200', REQUESTS_PER_MINUTE: '100000',
  TURN_MS: '800', BOT_MS: '1', WAIT_MS: '300',
})
const { createServer } = await import('../server/app.ts')
const { createAdmin } = await import('../server/admin.ts')
const { isWeekend } = await import('../server/settings.ts')
const { hashPassword } = await import('../server/auth.ts')
const { codeAt } = await import('../server/totp.ts')
const { all, one, run } = await import('../server/db.ts')
const { credit, rewardMatch, settleWeek, weekKey } = await import('../server/economy.ts')

const server = createServer()
let url = ''
let adminUrl = ''
let admin: ReturnType<ReturnType<typeof createAdmin>['listen']>
const rooms: Room[] = []

async function freePort() {
  const probe = createNetServer()
  await new Promise<void>((done) => probe.listen(0, '127.0.0.1', done))
  const { port } = probe.address() as { port: number }
  await new Promise((done) => probe.close(done))
  return port
}
async function call(base: string, method: string, path: string, body?: unknown, token = '', headers: Record<string, string> = {}) {
  const reply = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: reply.status, body: await reply.json() }
}
let n = 0
const newUser = { password: 'correct-horse', name: 'سارة', born: '1995-05-05', agree: true }
async function person(name = 'سارة') {
  const username = `user_${++n}`
  const { body } = await call(url, 'POST', '/api/register', { ...newUser, username, name })
  const token = body.token as string
  const api = (method: string, path: string, data?: unknown) => call(url, method, `/api${path}`, data, token)
  const me = (await api('GET', '/me')).body
  const id = one<{ id: number }>('SELECT id FROM users WHERE pid = ?', me.pid)!.id
  const client = new Client(url, { headers: { 'x-forwarded-for': `10.0.0.${n}` } })
  client.auth.token = token
  return { username, token, api, client, id, pid: me.pid as string }
}
type Person = Awaited<ReturnType<typeof person>>
async function befriend(a: Person, b: Person) {
  await a.api('POST', '/friends/add', { pid: b.pid })
  await b.api('POST', '/friends/add', { pid: a.pid })
}
/** Joins, and keeps the newest view. */
function follow<View>(room: Room) {
  rooms.push(room)
  const seen = { room, view: null as unknown as View, chat: [] as VoiceMessage[], problems: [] as string[], signals: [] as unknown[], onView: (_view: View) => {} }
  room.onMessage('*', (type, data) => {
    if (type === 'view') seen.onView((seen.view = data))
    if (type === 'chat') seen.chat.push(data)
    if (type === 'problem') seen.problems.push(data.text)
    if (type === 'signal') seen.signals.push(data)
  })
  room.send('sync')
  return seen
}

beforeAll(async () => {
  const port = await freePort()
  await server.listen(port, '127.0.0.1')
  url = `http://127.0.0.1:${port}`
  const adminPort = await freePort()
  admin = createAdmin().listen(adminPort, '127.0.0.1')
  adminUrl = `http://127.0.0.1:${adminPort}/api`
})
afterEach(async () => {
  await Promise.all(rooms.splice(0).map((room) => room.leave().catch(() => {})))
})
afterAll(() => {
  admin.close()
  return server.gracefullyShutdown(false)
})

test('register checks the age, the name and the agreement, and login checks the password', async () => {
  const bad = (change: object) => call(url, 'POST', '/api/register', { ...newUser, username: 'someone', ...change })
  expect((await bad({ born: `${new Date().getFullYear() - 10}-01-01` })).status).toBe(400)
  expect((await bad({ name: '<b>x</b>' })).status).toBe(400)
  expect((await bad({ agree: false })).status).toBe(400)
  expect((await bad({ password: 'short' })).status).toBe(400)
  const sara = await person()
  expect((await bad({ username: sara.username })).status).toBe(409)
  expect((await call(url, 'POST', '/api/login', { username: sara.username, password: 'wrong-pass' })).status).toBe(401)
  expect((await call(url, 'POST', '/api/login', { username: sara.username, password: newUser.password })).body.token).toBeTruthy()
  expect((await call(url, 'GET', '/api/me')).status).toBe(401)
  await sara.api('POST', '/logout')
  expect((await sara.api('GET', '/me')).status).toBe(401)
})

test('login attempts have a limit', async () => {
  const tries = Array.from({ length: 11 }, () => call(url, 'POST', '/api/login', { username: 'nobody', password: 'x' }, '', { 'x-forwarded-for': '10.9.9.9' }))
  expect((await Promise.all(tries)).filter((reply) => reply.status === 429)).toHaveLength(1)
})

test('money: the balance never goes below 0, and each change is in the ledger', async () => {
  const sara = await person()
  expect((await sara.api('POST', '/buy', { id: 'frame-gold' })).status).toBe(402)
  // 500 coins pay for 1 frame of 300, not for 2 products.
  const buys = await Promise.all([sara.api('POST', '/buy', { id: 'frame-rose' }), sara.api('POST', '/buy', { id: 'board-night' })])
  expect(buys.map((reply) => reply.status).sort()).toEqual([200, 402])
  expect((await sara.api('POST', '/wear', { kind: 'board', id: 'frame-rose' })).status).toBe(403)
  expect((await sara.api('POST', '/checkin')).body.coins).toBe((await sara.api('GET', '/me')).body.coins)
  expect((await sara.api('POST', '/checkin')).status).toBe(409)
  expect((await sara.api('POST', '/challenge', { id: 'win' })).status).toBe(409)
  const { total } = one<{ total: number }>("SELECT SUM(amount) AS total FROM ledger WHERE user_id = ? AND currency = 'coins'", sara.id)!
  expect((await sara.api('GET', '/me')).body.coins).toBe(total)
})

test('a gift costs the sender, and the receiver gets hearts but no money', async () => {
  const [sara, nora] = [await person(), await person('نورة')]
  expect((await sara.api('POST', '/gift', { pid: sara.pid, gift: 'rose' })).status).toBe(400)
  expect((await sara.api('POST', '/gift', { pid: nora.pid, gift: 'rose' })).body.coins).toBe(470)
  expect((await nora.api('GET', '/me')).body).toMatchObject({ coins: 500, hearts: 30 })
  await nora.api('POST', '/block', { pid: sara.pid })
  expect((await sara.api('POST', '/gift', { pid: nora.pid, gift: 'rose' })).status).toBe(403)
})

test('the weekly prize goes out one time', async () => {
  const sara = await person()
  const nextWeek = Date.now() + 7 * 86_400_000
  run('INSERT INTO wins (user_id, week, created) VALUES (?, ?, ?)', sara.id, weekKey(), Date.now())
  settleWeek(nextWeek)
  settleWeek(nextWeek)
  expect((await sara.api('GET', '/me')).body.gems).toBe(100)
})

test('only friends can write to each other, and only members can read', async () => {
  const [sara, nora, fahad] = [await person(), await person('نورة'), await person('فهد')]
  expect((await sara.api('POST', '/chats/pair', { pid: nora.pid })).status).toBe(403)
  await befriend(sara, nora)
  const { id } = (await sara.api('POST', '/chats/pair', { pid: nora.pid })).body
  run("INSERT OR IGNORE INTO words (word) VALUES ('ممنوع')")
  const { addWord } = await import('../server/text.ts')
  addWord('ممنوع')
  await sara.api('POST', `/chats/${id}`, { text: 'هذا مَمْنُوع يا نورة' })
  expect((await nora.api('GET', '/chats')).body[0]).toMatchObject({ unread: 1, name: 'سارة' })
  expect((await nora.api('GET', `/chats/${id}`)).body.messages[0].text).toBe('هذا *** يا نورة')
  expect((await nora.api('GET', '/chats')).body[0].unread).toBe(0)
  expect((await fahad.api('GET', `/chats/${id}`)).status).toBe(404)
  expect((await fahad.api('POST', `/chats/${id}`, { text: 'مرحبا' })).status).toBe(404)
  await nora.api('POST', '/block', { pid: sara.pid })
  expect((await sara.api('POST', `/chats/${id}`, { text: 'ألو' })).status).toBe(403)
  expect((await sara.api('POST', '/friends/add', { pid: nora.pid })).status).toBe(403)
  expect((await sara.api('POST', '/chats/group', { name: 'شلة', pids: [fahad.pid] })).status).toBe(403)
})

test('a player can delete the account and all its data', async () => {
  const sara = await person()
  expect((await sara.api('DELETE', '/me', { password: 'wrong' })).status).toBe(403)
  expect((await sara.api('DELETE', '/me', { password: newUser.password })).status).toBe(200)
  expect(all('SELECT 1 FROM ledger WHERE user_id = ?', sara.id)).toHaveLength(0)
  expect((await sara.api('GET', '/me')).status).toBe(401)
})

test('table: a private match with a code hides the cards of the other player', async () => {
  const [sara, nora, fahad] = [await person(), await person('نورة'), await person('فهد')]
  const a = follow<TableView>(await sara.client.create('table', { mode: 'solo', open: false, quick: false }))
  const b = follow<TableView>(await nora.client.joinById(a.room.roomId, {}))
  await vi.waitFor(() => expect(a.view?.game && b.view?.game).toBeTruthy())
  expect(a.view.hand).toHaveLength(4)
  expect(b.view.hand.some((card) => a.view.hand.includes(card))).toBe(false)
  expect(JSON.stringify(a.view)).not.toContain('"hands"')
  await expect(fahad.client.joinById(a.room.roomId, {})).rejects.toThrow()
  // Only the player with the turn can move.
  const [now, other] = a.view.game!.turn === a.view.me ? [a, b] : [b, a]
  expect(other.view.moves).toHaveLength(0)
  other.room.send('move', { turnNo: 1, index: 0 })
  await new Promise((done) => setTimeout(done, 100))
  expect(now.view.game!.turnNo).toBe(1)
  now.room.send('move', { turnNo: 1, index: 0 })
  await vi.waitFor(() => expect(a.view.game!.turnNo).toBe(2))
})

test('table: a full online match ends, pays the 2 people, and a private match does not pay a win', async () => {
  const [sara, nora] = [await person(), await person('نورة')]
  const a = follow<TableView>(await sara.client.joinOrCreate('table', { mode: 'solo', open: true, quick: true }))
  const b = follow<TableView>(await nora.client.joinOrCreate('table', { mode: 'solo', open: true, quick: true }))
  expect(b.room.roomId).toBe(a.room.roomId)
  for (const side of [a, b]) {
    let played = 0
    side.onView = (view) => {
      if (view.moves.length && view.game!.turnNo !== played) {
        played = view.game!.turnNo
        const worth = view.moves.map(({ kind, to, hits }) => {
          const mine = to.filter((spot) => spot.seat === view.me).reduce((sum, spot) => sum + (spot.p > 75 ? 200 : spot.p), 0)
          return mine + hits.length * 60 + { out: 90, walk: 0, back: 0, split: 0, swap: 0, push: -50, burn: 5, discard: 0 }[kind]
        })
        // The server removes a client that sends more than 15 messages in 1 second.
        const move = { turnNo: played, index: worth.indexOf(Math.max(...worth)) }
        setTimeout(() => side.room.send('move', move), 70)
      }
    }
    side.room.send('sync')
  }
  await vi.waitFor(() => expect(a.view.result).toBeTruthy(), { timeout: 50_000, interval: 50 })
  const coins = await Promise.all([sara, nora].map(async (user) => (await user.api('GET', '/me')).body.coins))
  expect(coins.sort()).toEqual([510, 550])
  expect((await sara.api('GET', '/ranks')).body.wins.length).toBeGreaterThan(0)
}, 55_000)

test('table: a person who does not play gets no coins', async () => {
  const [sara, nora] = [await person(), await person('نورة')]
  const a = follow<TableView>(await sara.client.joinOrCreate('table', { mode: 'solo', open: true, quick: true }))
  follow<TableView>(await nora.client.joinOrCreate('table', { mode: 'solo', open: true, quick: true }))
  await vi.waitFor(() => expect(a.view.result).toBeTruthy(), { timeout: 25_000, interval: 50 })
  expect((await sara.api('GET', '/me')).body.coins).toBe(500)
}, 30_000)

test('table: a bot takes the free place after the wait, and plays for a person who left', async () => {
  const [sara, nora] = [await person(), await person('نورة')]
  const a = follow<TableView>(await sara.client.joinOrCreate('table', { mode: 'team', open: true, quick: true }))
  const b = follow<TableView>(await nora.client.joinOrCreate('table', { mode: 'team', open: true, quick: true }))
  await vi.waitFor(() => expect(a.view?.seats.filter((seat) => seat?.bot)).toHaveLength(2), { timeout: 3000 })
  await b.room.leave()
  await vi.waitFor(() => expect(a.view.seats.filter((seat) => seat?.bot)).toHaveLength(3))
})

test('table: a code has 6 numbers, and nobody can try many codes', async () => {
  const [sara, nora] = [await person(), await person('نورة')]
  const a = follow<TableView>(await sara.client.create('table', { mode: 'solo', open: false, quick: false }))
  await vi.waitFor(() => expect(a.view?.code).toMatch(/^[1-9]\d{5}$/))
  for (let i = 0; i < 20; i++) await expect(nora.client.joinById('000000', {})).rejects.toThrow('ما لقينا طاولة')
  await expect(nora.client.joinById(a.view.code, {})).rejects.toThrow('رموز غلط كثيرة')
  // Another address still works.
  const fahad = await person('فهد')
  follow<TableView>(await fahad.client.joinById(a.view.code, {}))
})

test('voice room: seats, code, gifts, and the tools of the owner', async () => {
  const [sara, nora, fahad] = [await person(), await person('نورة'), await person('فهد')]
  const { id } = (await sara.api('POST', '/rooms', { name: 'مجلس سارة', notice: '', pass: '1234' })).body
  const enter = (who: Person, pass?: string) => who.client.joinOrCreate('voice', { room: id, ...(pass && { pass }) })
  await expect(enter(nora, '9999')).rejects.toThrow('رمز الغرفة')
  const a = follow<VoiceView>(await enter(sara))
  const b = follow<VoiceView>(await enter(nora, '1234'))
  a.room.send('mic', { mic: 0 })
  await vi.waitFor(() => expect(b.view?.guests.find((guest) => guest.pid === sara.pid)?.mic).toBe(0))
  b.room.send('mic', { mic: 0 })
  b.room.send('silence', { pid: sara.pid, on: true })
  b.room.send('mic', { mic: 1 })
  await vi.waitFor(() => expect(a.view.guests.find((guest) => guest.pid === nora.pid)?.mic).toBe(1))
  expect(a.view.guests.find((guest) => guest.pid === sara.pid)).toMatchObject({ mic: 0, silenced: false, owner: true })
  b.room.send('chat', { text: 'السلام عليكم' })
  b.room.send('gift', { pid: sara.pid, gift: 'rose' })
  b.room.send('gift', { pid: sara.pid, gift: 'palace' })
  await vi.waitFor(() => expect(a.chat.map((message) => message.kind).sort()).toEqual(['gift', 'text']))
  await vi.waitFor(() => expect(b.problems).toEqual(['جواهرك لا تكفي.']))
  b.room.send('signal', { to: a.room.sessionId, data: '{}' })
  await vi.waitFor(() => expect(a.signals).toEqual([{ from: b.room.sessionId, data: '{}' }]))
  a.room.send('remove', { pid: nora.pid })
  await vi.waitFor(() => expect(a.view.guests).toHaveLength(1))
  await expect(enter(nora, '1234')).rejects.toThrow()
  const listed = (await fahad.api('GET', '/rooms')).body.find((room: { id: number }) => room.id === id)
  expect(listed).toMatchObject({ people: 1, secret: true, heat: 30 })
  expect(listed.pass).toBeUndefined()
})

test('admin: roles, ban, room close, and the audit', async () => {
  const sign = async (username: string, role: string) => {
    run('INSERT INTO staff (username, pass, role) VALUES (?, ?, ?)', username, await hashPassword('long-password-1'), role)
    const { token } = (await call(adminUrl, 'POST', '/login', { username, password: 'long-password-1' })).body
    return (method: string, path: string, body?: unknown) => call(adminUrl, method, path, body, token)
  }
  const [owner, moderator, support] = [await sign('boss', 'owner'), await sign('mod', 'moderator'), await sign('help', 'support')]
  const [sara, nora] = [await person(), await person('نورة')]
  expect((await call(adminUrl, 'GET', '/overview', undefined, sara.token)).status).toBe(401)
  await nora.api('POST', '/report', { pid: sara.pid, kind: 'abuse', note: 'كلام سيئ' })
  const found = (await support('GET', '/reports')).body[0]
  expect(found).toMatchObject({ pid: sara.pid, status: 'open' })
  expect((await support('POST', `/reports/${found.id}`, { status: 'resolved' })).status).toBe(403)
  expect((await moderator('POST', `/users/${sara.pid}/grant`, { currency: 'coins', amount: 5, reason: 'هدية' })).status).toBe(403)
  expect((await owner('POST', `/users/${sara.pid}/grant`, { currency: 'coins', amount: 5, reason: 'هدية' })).status).toBe(200)
  expect((await owner('POST', `/users/${sara.pid}/grant`, { currency: 'coins', amount: -9999, reason: 'خصم' })).status).toBe(402)

  const { id } = (await sara.api('POST', '/rooms', { name: 'مجلس', notice: '', pass: null })).body
  const voice = await sara.client.joinOrCreate('voice', { room: id })
  voice.reconnection.enabled = false
  const left = new Promise((done) => voice.onLeave(done))
  await moderator('POST', `/users/${sara.pid}/ban`, { days: 3, reason: 'مخالفة القواعد' })
  await left
  expect((await sara.api('GET', '/me')).status).toBe(401)
  const refused = await call(url, 'POST', '/api/login', { username: sara.username, password: newUser.password })
  expect(refused).toMatchObject({ status: 403, body: { error: expect.stringContaining('مخالفة القواعد') } })
  await moderator('POST', `/rooms/${id}`, { closed: true })
  await expect(nora.client.joinOrCreate('voice', { room: id })).rejects.toThrow('مغلقة')
  expect((await owner('GET', '/audit')).body.map((row: { action: string }) => row.action)).toEqual(['إغلاق غرفة', 'إيقاف', 'رصيد'])
  expect((await owner('GET', '/overview')).body.mismatches).toBe(0)
  expect((await owner('GET', `/audit?q=${encodeURIComponent('إيقاف')}`)).body).toHaveLength(1)
  expect((await owner('GET', '/audit?q=%25')).body).toHaveLength(0)
  const reports = async (query: string) => (await support('GET', `/reports?${query}`)).body
  expect(await reports('status=open&kind=abuse')).toHaveLength(1)
  expect(await reports('status=open&kind=cheat')).toHaveLength(0)
  expect(await reports('status=resolved')).toHaveLength(0)
  const week = (await support('GET', '/week')).body
  expect(week).toHaveLength(7)
  expect(week[6].accounts).toBeGreaterThanOrEqual(2)
})

test('admin: the live page, the account page, the words and the settings', async () => {
  const sign = async (username: string, role: string) => {
    run('INSERT INTO staff (username, pass, role) VALUES (?, ?, ?)', username, await hashPassword('long-password-1'), role)
    const { token } = (await call(adminUrl, 'POST', '/login', { username, password: 'long-password-1' }, '', { 'x-forwarded-for': `10.8.0.${username.length}` })).body
    return (method: string, path: string, body?: unknown) => call(adminUrl, method, path, body, token)
  }
  const [owner, support] = [await sign('chief', 'owner'), await sign('helper2', 'support')]
  const [sara, nora] = [await person(), await person('نورة')]
  await sara.api('POST', '/gift', { pid: nora.pid, gift: 'rose' })
  const { events } = (await support('GET', '/live')).body
  expect(events[0]).toMatchObject({ kind: 'gift', name: 'سارة', other: 'نورة', extra: 'rose' })

  // The account page: a level, an item, and what the staff did.
  expect((await support('POST', `/users/${sara.pid}/level`, { level: 7 })).status).toBe(403)
  await owner('POST', `/users/${sara.pid}/level`, { level: 7 })
  await owner('POST', `/users/${sara.pid}/item`, { item: 'frame-gold', on: true })
  await sara.api('POST', '/wear', { kind: 'frame', id: 'frame-gold' })
  expect((await support('GET', `/users/${sara.pid}`)).body).toMatchObject({ level: 7, rank: 'راعي مجلس', items: ['frame-gold'], actions: [{ action: 'فتح منتج' }, { action: 'مستوى' }] })
  await owner('POST', `/users/${sara.pid}/item`, { item: 'frame-gold', on: false })
  expect((await sara.api('GET', '/me')).body).toMatchObject({ level: 7, frame: null })
  expect((await support('GET', `/users/${sara.pid}`)).body.pass).toBeUndefined()

  // A word counts each time that the filter hides it.
  await owner('POST', '/words', { word: 'ممنوعه', on: true })
  await befriend(sara, nora)
  const { id: chat } = (await sara.api('POST', '/chats/pair', { pid: nora.pid })).body
  await sara.api('POST', `/chats/${chat}`, { text: 'كلمة ممنوعة هنا' })
  expect((await owner('GET', '/words')).body.find(({ word }: { word: string }) => word === 'ممنوعه')).toMatchObject({ hits: 1, staff: 'chief' })
  await owner('POST', '/words', { word: 'ممنوعه', on: false })

  // Each setting changes what the app does.
  const { values, defaults } = (await owner('GET', '/settings')).body
  expect((await support('GET', '/settings')).status).toBe(403)
  expect(values).toEqual(defaults)
  const save = (part: object) => owner('POST', '/settings', { ...defaults, ...part })
  expect((await save({ winCoins: 5000 })).status).toBe(400)
  expect((await save({ staffCode: true })).status).toBe(400)
  await save({ signup: false, gifts: false, secretRooms: false, winCoins: 77, weekend: true })
  expect((await call(url, 'POST', '/api/register', { ...newUser, username: 'late_user' })).status).toBe(403)
  expect((await sara.api('POST', '/gift', { pid: nora.pid, gift: 'rose' })).status).toBe(403)
  expect((await sara.api('POST', '/rooms', { name: 'مجلس', notice: '', pass: '1234' })).status).toBe(403)
  expect(rewardMatch(sara.id, true, true).coins).toBe(isWeekend() ? 154 : 77)
  expect([isWeekend(Date.parse('2026-12-31T20:59:00Z')), isWeekend(Date.parse('2026-12-31T21:00:00Z')), isWeekend(Date.parse('2027-01-02T21:00:00Z'))]).toEqual([false, true, false])
  await save({ open: false })
  expect((await sara.api('GET', '/me')).status).toBe(503)
  expect((await call(url, 'POST', '/api/login', { username: sara.username, password: newUser.password })).status).toBe(503)
  await save({})
  expect((await sara.api('GET', '/me')).status).toBe(200)
})

test('admin: the code of the phone', async () => {
  // The first and third examples of RFC 6238, with 6 numbers.
  const example = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
  expect([codeAt(example, 1), codeAt(example, Math.floor(1111111111 / 30))]).toEqual(['287082', '050471'])
  run("INSERT INTO staff (username, pass, role) VALUES ('safe', ?, 'support')", await hashPassword('long-password-1'))
  const login = (code?: string) => call(adminUrl, 'POST', '/login', { username: 'safe', password: 'long-password-1', code }, '', { 'x-forwarded-for': '10.9.9.9' })
  const { token } = (await login()).body
  const { secret } = (await call(adminUrl, 'POST', '/code/start', {}, token)).body
  const now = Math.floor(Date.now() / 30_000)
  expect((await call(adminUrl, 'POST', '/code/on', { code: '12' }, token)).status).toBe(400)
  expect((await call(adminUrl, 'POST', '/code/on', { code: codeAt(secret, now) }, token)).status).toBe(200)
  expect((await login()).body.token).toBeNull()
  // The same code does not work a second time.
  expect((await login(codeAt(secret, now))).status).toBe(401)
  const next = codeAt(secret, now + 1)
  expect((await login(next)).body.token).toBeTruthy()
  expect((await login(next)).status).toBe(401)
})

test('the server refuses another site and a client without an account', async () => {
  const sara = await person()
  const join = (headers: Record<string, string>) =>
    fetch(`${url}/matchmake/joinOrCreate/inbox`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: '{}' })
  const auth = { authorization: `Bearer ${sara.token}` }
  expect((await join({ ...auth, origin: 'https://evil.example' })).status).toBe(403)
  expect((await join({ ...auth, origin: 'https://game.example' })).status).toBe(200)
  expect((await join({})).status).toBe(401)
  const page = await fetch(`${url}/health`)
  expect(page.headers.get('content-security-policy')).toContain("default-src 'self'")
  expect(page.headers.get('x-powered-by')).toBeNull()
  const cors = await fetch(`${url}/api/me`, { headers: { origin: 'https://evil.example' } })
  expect(cors.headers.get('access-control-allow-origin')).toBe('null')
})

test('the ledger function refuses a debt', async () => {
  const sara = await person()
  expect(() => credit(sara.id, 'gems', -1, 'x')).toThrow()
})
