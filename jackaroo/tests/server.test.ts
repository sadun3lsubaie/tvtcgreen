import { createServer as createNetServer } from 'node:net'
import { Client, CloseCode, type Room } from '@colyseus/sdk'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'
import { TABLE_ROOM } from '../shared/protocol.ts'

process.env.ALLOWED_ORIGINS = 'https://game.example'
process.env.JOINS_PER_MINUTE = '25'
const { createServer } = await import('../server/app.ts')

const server = createServer()
let url: string
const rooms: Room[] = []

async function freePort() {
  const probe = createNetServer()
  await new Promise<void>((done) => probe.listen(0, '127.0.0.1', done))
  const { port } = probe.address() as { port: number }
  await new Promise((done) => probe.close(done))
  return port
}

/** Each test uses its own address, so the join limit of one test does not affect another. */
const client = (ip: string) => new Client(url, { headers: { 'x-forwarded-for': ip } })
const keep = (room: Room) => (rooms.push(room), room)
const create = async (ip: string, name = 'سارة') =>
  keep(await client(ip).create(TABLE_ROOM, { name }))
const join = async (ip: string, id: string, name: string) =>
  keep(await client(ip).joinById(id, { name }))
const matchmake = (headers: Record<string, string>, body: unknown = { name: 'سارة' }) =>
  fetch(`${url}/matchmake/create/${TABLE_ROOM}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const port = await freePort()
  await server.listen(port, '127.0.0.1')
  url = `http://127.0.0.1:${port}`
})
afterEach(async () => {
  await Promise.all(rooms.splice(0).map((room) => room.leave().catch(() => {})))
})
afterAll(() => server.gracefullyShutdown(false))

test('four players share one table, and a fifth player cannot join', async () => {
  const first = await create('10.0.0.1')
  for (const name of ['نورة', 'خالد', 'فهد']) await join('10.0.0.1', first.roomId, name)
  await vi.waitFor(() => expect(first.state.players.size).toBe(4))
  const seats = [...first.state.players.values()].map((player: { seat: number }) => player.seat)
  expect(seats.sort()).toEqual([0, 1, 2, 3])
  await expect(join('10.0.0.1', first.roomId, 'خامس')).rejects.toThrow()
})

test('a ready change reaches the other player, and a free seat is used again', async () => {
  const first = await create('10.0.0.2')
  const second = await join('10.0.0.2', first.roomId, 'نورة')
  second.send('ready', { ready: true })
  await vi.waitFor(() => expect(first.state.players.get(second.sessionId)?.ready).toBe(true))
  await second.leave()
  await vi.waitFor(() => expect(first.state.players.size).toBe(1))
  const third = await join('10.0.0.2', first.roomId, 'خالد')
  await vi.waitFor(() => expect(first.state.players.get(third.sessionId)?.seat).toBe(1))
})

test('the server removes a player who sends a bad message', async () => {
  const first = await create('10.0.0.3')
  const second = await join('10.0.0.3', first.roomId, 'نورة')
  await vi.waitFor(() => expect(first.state.players.size).toBe(2))
  const left = new Promise<number>((done) => second.onLeave(done))
  second.send('ready', { ready: 'yes', seat: 0 })
  expect(await left).toBe(CloseCode.WITH_ERROR)
  await vi.waitFor(() => expect([...first.state.players.keys()]).toEqual([first.sessionId]))
})

test('the server refuses a name with HTML', async () => {
  await expect(create('10.0.0.4', '<img src=x>')).rejects.toThrow('name')
})

test('the server refuses a page from another site', async () => {
  const bad = await matchmake({ origin: 'https://evil.example', 'x-forwarded-for': '10.0.0.5' })
  expect(bad.status).toBe(403)
  expect(bad.headers.get('access-control-allow-origin')).toBe('null')
  const good = await matchmake({ origin: 'https://game.example', 'x-forwarded-for': '10.0.0.5' })
  expect(good.status).toBe(200)
  expect(good.headers.get('access-control-allow-origin')).toBe('https://game.example')
})

test('the server limits joins from one address', async () => {
  const send = () => matchmake({ 'x-forwarded-for': '10.0.0.6' }, { name: '<' })
  const replies = await Promise.all(Array.from({ length: 30 }, send))
  expect(replies.filter((reply) => reply.status === 429)).toHaveLength(5)
})

test('pages have the security headers', async () => {
  const reply = await fetch(`${url}/health`)
  expect(await reply.json()).toEqual({ ok: true })
  expect(reply.headers.get('content-security-policy')).toContain("default-src 'self'")
  expect(reply.headers.get('x-content-type-options')).toBe('nosniff')
  expect(reply.headers.get('x-powered-by')).toBeNull()
})
