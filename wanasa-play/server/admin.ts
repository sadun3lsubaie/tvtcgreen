import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express, { type Request, type Response } from 'express'
import helmet from 'helmet'
import { z } from 'zod'
import { closeAllSessions, closeStaffSession, hashPassword, type Staff, staffLogin, staffOf, type User } from './auth.ts'
import { all, one, run, transaction } from './db.ts'
import { credit, dayKey } from './economy.ts'
import { kick, notify, onlineCount } from './hub.ts'
import { closeVoice, peopleIn } from './rooms/VoiceRoom.ts'
import { addressOf, Fail, limitLogins, limitRequests, onError } from './security.ts'
import { userByPid } from './social.ts'
import { newSecret, stepOf } from './totp.ts'
import { addWord, cleanText, listWords, removeWord } from './text.ts'

const DAY = 86_400_000
const dist = fileURLToPath(new URL('../dist-admin', import.meta.url))
const pid = z.string().regex(/^\d{8}$/, 'رقم الحساب 8 أرقام.')
const reason = cleanText(3, 200, 'اكتب السبب.')
const roles = { support: 0, moderator: 1, owner: 2 }

function log(staff: Staff, action: string, detail: string) {
  run('INSERT INTO audit (staff, action, detail, created) VALUES (?, ?, ?, ?)', staff.username, action, detail, Date.now())
}

/** The staff panel. It has its own port, its own accounts and no connection to the app accounts. */
export function createAdmin() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  const api = express.Router()
  api.use(async (req, res, next) => (res.set('Cache-Control', 'no-store'), await limitRequests(`staff-${addressOf(req)}`), next()))
  api.use(express.json({ limit: '16kb' }))

  api.post('/login', async (req, res) => {
    const body = z.object({ username: z.string().trim().toLowerCase().max(100), password: z.string().max(200), code: z.string().trim().max(6).default('') }).parse(req.body)
    await limitLogins(`staff-${addressOf(req)}`)
    await limitLogins(`staff-name-${body.username}`)
    res.json({ token: await staffLogin(body.username, body.password, body.code) })
  })
  /** Secrets that wait for the first right code. */
  const pending = new Map<number, string>()
  const route = (method: 'get' | 'post' | 'delete', path: string, role: Staff['role'], work: (staff: Staff, req: Request) => unknown) =>
    api[method](path, async (req: Request, res: Response) => {
      const staff = staffOf(req.header('authorization')?.replace(/^Bearer /, '') ?? '')
      if (!staff) throw new Fail(401, 'سجّل الدخول أولاً.')
      if (roles[staff.role] < roles[role]) throw new Fail(403, 'صلاحيتك لا تسمح.')
      res.json((await work(staff, req)) ?? { ok: true })
    })

  route('post', '/logout', 'support', (_staff, req) => void closeStaffSession(req.header('authorization')!.slice(7)))
  route('post', '/code/start', 'support', (staff) => {
    if (staff.safe) throw new Fail(409, 'التحقق بخطوتين شغال.')
    const secret = newSecret()
    pending.set(staff.id, secret)
    return { secret }
  })
  route('post', '/code/on', 'support', (staff, req) => {
    const { code } = z.object({ code: z.string().trim() }).parse(req.body)
    const secret = pending.get(staff.id)
    const step = secret ? stepOf(secret, code, 0) : null
    if (!secret || step === null) throw new Fail(400, 'الرمز غير صحيح. انتظر الرمز الجديد وحاول.')
    pending.delete(staff.id)
    run('UPDATE staff SET totp = ?, totp_step = ? WHERE id = ?', secret, step, staff.id)
    log(staff, 'أمان', 'شغّل التحقق بخطوتين')
  })
  route('get', '/week', 'support', () =>
    Array.from({ length: 7 }, (_, i) => {
      const day = dayKey(Date.now() - (6 - i) * DAY)
      const start = Date.parse(`${day}T00:00:00+03:00`)
      return {
        day,
        players: one<{ n: number }>("SELECT COUNT(*) AS n FROM counters WHERE day = ? AND key = 'play'", day)!.n,
        accounts: one<{ n: number }>('SELECT COUNT(*) AS n FROM users WHERE created >= ? AND created < ?', start, start + DAY)!.n,
      }
    }))
  route('get', '/overview', 'support', (staff) => {
    const n = (sql: string, ...values: (string | number)[]) => one<{ n: number }>(sql, ...values)!.n
    return {
      staff: { username: staff.username, role: staff.role, safe: !!staff.safe },
      users: n('SELECT COUNT(*) AS n FROM users'),
      online: onlineCount(),
      newUsers: n('SELECT COUNT(*) AS n FROM users WHERE created > ?', Date.now() - 7 * DAY),
      matches: n("SELECT COALESCE(SUM(n), 0) AS n FROM counters WHERE day = ? AND key = 'play'", dayKey()),
      reports: n("SELECT COUNT(*) AS n FROM reports WHERE status = 'open'"),
      banned: n('SELECT COUNT(*) AS n FROM users WHERE banned_until > ?', Date.now()),
      coins: n('SELECT COALESCE(SUM(coins), 0) AS n FROM users'),
      gems: n('SELECT COALESCE(SUM(gems), 0) AS n FROM users'),
      /** Users with a balance that is not the sum of their ledger. It must be 0. */
      mismatches: n(
        `SELECT COUNT(*) AS n FROM users u WHERE coins <> (SELECT COALESCE(SUM(amount), 0) FROM ledger WHERE user_id = u.id AND currency = 'coins')
         OR gems <> (SELECT COALESCE(SUM(amount), 0) FROM ledger WHERE user_id = u.id AND currency = 'gems')`,
      ),
    }
  })

  route('get', '/reports', 'support', (_staff, req) => {
    const { status, kind } = z.object({ status: z.enum(['open', 'resolved', 'rejected', '']).default(''), kind: z.enum(['abuse', 'cheat', 'spam', 'content', 'other', '']).default('') }).parse(req.query)
    return all(
      `SELECT r.id, r.kind, r.note, r.evidence, r.status, r.created, t.pid, t.name, t.banned_until AS bannedUntil, s.name AS reporter
       FROM reports r JOIN users t ON t.id = r.target LEFT JOIN users s ON s.id = r.reporter
       WHERE ? IN ('', r.status) AND ? IN ('', r.kind) ORDER BY r.status = 'open' DESC, r.id DESC LIMIT 100`, status, kind,
    )
  })
  route('post', '/reports/:id', 'moderator', (staff, req) => {
    const { status } = z.object({ status: z.enum(['open', 'resolved', 'rejected']) }).parse(req.body)
    const id = z.coerce.number().int().parse(req.params.id)
    if (run('UPDATE reports SET status = ? WHERE id = ?', status, id).changes === 0) throw new Fail(404, 'البلاغ غير موجود.')
    log(staff, 'بلاغ', `رقم ${id}: ${{ open: 'مفتوح', resolved: 'تم الحل', rejected: 'مرفوض' }[status]}`)
  })

  route('get', '/users', 'support', (_staff, req) => {
    const q = z.string().trim().max(40).catch('').parse(req.query.q)
    const like = `%${q.replace(/[%_\\]/g, '\\$&')}%`
    return all(
      `SELECT pid, name, coins, gems, xp, hearts, created, banned_until AS bannedUntil, ban_reason AS banReason
       FROM users WHERE pid = ? OR name LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT 50`, q, like,
    )
  })
  route('get', '/users/:pid/ledger', 'support', (_staff, req) =>
    all('SELECT id, currency, amount, reason, created FROM ledger WHERE user_id = ? ORDER BY id DESC LIMIT 100', userByPid(pid.parse(req.params.pid)).id))
  route('post', '/users/:pid/ban', 'moderator', (staff, req) => {
    const user = userByPid(pid.parse(req.params.pid))
    const body = z.object({ days: z.int().min(1).max(3650), reason }).parse(req.body)
    run('UPDATE users SET banned_until = ?, ban_reason = ? WHERE id = ?', Date.now() + body.days * DAY, body.reason, user.id)
    closeAllSessions(user.id)
    kick(user.id)
    log(staff, 'إيقاف', `${user.pid} لمدة ${body.days} يوم: ${body.reason}`)
  })
  route('post', '/users/:pid/unban', 'moderator', (staff, req) => {
    const user = userByPid(pid.parse(req.params.pid))
    run("UPDATE users SET banned_until = 0, ban_reason = '' WHERE id = ?", user.id)
    log(staff, 'رفع الإيقاف', user.pid)
  })
  route('post', '/users/:pid/grant', 'owner', (staff, req) => {
    const user: User = userByPid(pid.parse(req.params.pid))
    const body = z.object({ currency: z.enum(['coins', 'gems']), amount: z.int().min(-100_000).max(100_000).refine((n) => n !== 0, 'اكتب المبلغ.'), reason }).parse(req.body)
    transaction(() => {
      credit(user.id, body.currency, body.amount, `الإدارة: ${body.reason}`)
      log(staff, 'رصيد', `${user.pid}: ${body.amount} ${body.currency === 'coins' ? 'عملة' : 'جوهرة'}، ${body.reason}`)
    })
    notify(user.id, 'wallet')
  })

  route('get', '/rooms', 'support', () =>
    all<{ id: number }>('SELECT r.id, r.name, r.notice, r.xp, r.closed, u.pid, u.name AS owner FROM rooms r JOIN users u ON u.id = r.owner ORDER BY r.id DESC LIMIT 200')
      .map((room) => ({ ...room, people: peopleIn(room.id) })))
  route('post', '/rooms/:id', 'moderator', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    const { closed } = z.object({ closed: z.boolean() }).parse(req.body)
    if (run('UPDATE rooms SET closed = ? WHERE id = ?', closed ? 1 : 0, id).changes === 0) throw new Fail(404, 'الغرفة غير موجودة.')
    if (closed) closeVoice(id)
    log(staff, closed ? 'إغلاق غرفة' : 'فتح غرفة', String(id))
  })

  route('get', '/posts', 'support', () => all('SELECT * FROM posts ORDER BY id DESC LIMIT 100'))
  route('post', '/posts', 'moderator', (staff, req) => {
    const body = z.object({
      kind: z.enum(['news', 'event']), title: cleanText(3, 60, 'العنوان من 3 إلى 60 حرفاً.'), body: cleanText(3, 600, 'النص من 3 إلى 600 حرف.'),
      days: z.int().min(1).max(365).nullable(),
    }).parse(req.body)
    run('INSERT INTO posts (kind, title, body, ends, created) VALUES (?, ?, ?, ?, ?)', body.kind, body.title, body.body, body.days && Date.now() + body.days * DAY, Date.now())
    log(staff, 'نشر', body.title)
  })
  route('delete', '/posts/:id', 'moderator', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    run('DELETE FROM posts WHERE id = ?', id)
    log(staff, 'حذف منشور', String(id))
  })

  route('get', '/words', 'moderator', () => listWords())
  route('post', '/words', 'moderator', (staff, req) => {
    const { word, on } = z.object({ word: cleanText(2, 30, 'الكلمة من 2 إلى 30 حرفاً.'), on: z.boolean() }).parse(req.body)
    if (on) addWord(word)
    else removeWord(word)
    log(staff, on ? 'منع كلمة' : 'سماح كلمة', word)
  })

  route('get', '/staff', 'owner', () => all('SELECT id, username, role, totp IS NOT NULL AS safe FROM staff ORDER BY id'))
  route('post', '/staff', 'owner', async (staff, req) => {
    const body = z.object({
      username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'اسم الدخول: حروف إنجليزية وأرقام، من 3 إلى 20.'),
      password: z.string().min(12, 'كلمة المرور 12 حرفاً على الأقل.').max(200), role: z.enum(['moderator', 'support']),
    }).parse(req.body)
    if (one('SELECT 1 FROM staff WHERE username = ?', body.username)) throw new Fail(409, 'الاسم مستخدم.')
    run('INSERT INTO staff (username, pass, role) VALUES (?, ?, ?)', body.username, await hashPassword(body.password), body.role)
    log(staff, 'موظف جديد', `${body.username} (${body.role})`)
  })
  route('delete', '/staff/:id', 'owner', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    if (run("DELETE FROM staff WHERE id = ? AND role <> 'owner'", id).changes === 0) throw new Fail(400, 'لا يمكن حذف هذا الحساب.')
    log(staff, 'حذف موظف', String(id))
  })
  /** For a person who lost the phone. */
  route('delete', '/staff/:id/code', 'owner', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    if (run("UPDATE staff SET totp = NULL WHERE id = ? AND role <> 'owner'", id).changes === 0) throw new Fail(400, 'لا يمكن تغيير هذا الحساب.')
    run('DELETE FROM staff_sessions WHERE staff_id = ?', id)
    log(staff, 'أمان', `ألغى التحقق بخطوتين للموظف ${id}`)
  })
  route('get', '/audit', 'owner', (_staff, req) => {
    const { q, all: every } = z.object({ q: z.string().trim().max(60).default(''), all: z.string().optional() }).parse(req.query)
    const like = `%${q.replace(/[%_\\]/g, '\\$&')}%`
    return all("SELECT * FROM audit WHERE staff LIKE ? ESCAPE '\\' OR action LIKE ? ESCAPE '\\' OR detail LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT ?", like, like, like, every ? 10_000 : 200)
  })
  api.use(() => {
    throw new Fail(404, 'غير موجود.')
  })

  app.use('/api', api)
  if (existsSync(dist)) app.use(express.static(dist))
  app.use(onError)
  return app
}
