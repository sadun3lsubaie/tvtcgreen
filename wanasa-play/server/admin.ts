import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express, { type Request, type Response } from 'express'
import helmet from 'helmet'
import { z } from 'zod'
import { closeAllSessions, closeStaffSession, hashPassword, type Staff, staffLogin, staffOf, type User } from './auth.ts'
import { all, one, run, transaction } from './db.ts'
import { ITEMS, levelOf, levelStart } from '../shared/catalog.ts'
import { credit, dayKey, ownedItems } from './economy.ts'
import { isOnline, kick, kickAll, notify, onlineCount } from './hub.ts'
import { closeVoice, crowds, peopleIn } from './rooms/VoiceRoom.ts'
import { addressOf, Fail, limitLogins, limitRequests, onError } from './security.ts'
import { DEFAULTS, isWeekend, saveSettings, settings, type Settings, settingsShape } from './settings.ts'
import { cardOf, userByPid } from './social.ts'
import { newSecret, stepOf } from './totp.ts'
import { addWord, cleanText, removeWord } from './text.ts'

const DAY = 86_400_000
const dist = fileURLToPath(new URL('../dist-admin', import.meta.url))
const pid = z.string().regex(/^\d{8}$/, 'رقم الحساب 8 أرقام.')
const reason = cleanText(3, 200, 'اكتب السبب.')
const roles = { support: 0, moderator: 1, owner: 2 }

const SETTING_NAMES: Record<keyof Settings, string> = {
  open: 'التطبيق', signup: 'التسجيل', secretRooms: 'الغرف برمز', gifts: 'الهدايا', winCoins: 'مكافأة الفوز', loseCoins: 'مكافأة الخسارة', weekend: 'مضاعفة نهاية الأسبوع', staffCode: 'إلزام التحقق بخطوتين',
}
type LiveEvent = { id: string; kind: 'join' | 'win' | 'gift' | 'report'; pid: string; name: string; other: string; extra: string; created: number }

/** `target` is the number of the account that the action changed. */
function log(staff: Staff, action: string, detail: string, target = '') {
  run('INSERT INTO audit (staff, action, detail, target, created) VALUES (?, ?, ?, ?, ?)', staff.username, action, detail, target, Date.now())
}
const n = (sql: string, ...values: (string | number)[]) => one<{ n: number }>(sql, ...values)!.n
const staffName = (id: number) => one<{ username: string }>('SELECT username FROM staff WHERE id = ?', id)?.username ?? String(id)
/** The start of today in Riyadh. */
const dayStart = () => Date.parse(`${dayKey()}T00:00:00+03:00`)

/** The staff panel. It has its own port, its own accounts and no connection to the app accounts. */
export function createAdmin() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  const api = express.Router()
  /** The people online in the last 30 minutes, one point each 5 seconds. It starts again with the server. */
  const samples = [{ at: Date.now(), online: onlineCount() }]
  setInterval(() => {
    samples.push({ at: Date.now(), online: onlineCount() })
    if (samples.length > 360) samples.shift()
  }, 5_000).unref()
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
      if (settings().staffCode && !staff.safe && !['/overview', '/code/start', '/code/on', '/logout'].includes(path)) throw new Fail(403, 'المالك يطلب التحقق بخطوتين. شغّله من صفحة أمان حسابي.')
      run('UPDATE staff SET seen = ? WHERE id = ? AND seen < ?', Date.now(), staff.id, Date.now() - 20_000)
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
        players: n("SELECT COUNT(*) AS n FROM counters WHERE day = ? AND key = 'play'", day),
        rooms: n("SELECT COUNT(*) AS n FROM counters WHERE day = ? AND key = 'room'", day),
        gifts: n("SELECT COUNT(*) AS n FROM counters WHERE day = ? AND key = 'gift'", day),
        accounts: n('SELECT COUNT(*) AS n FROM users WHERE created >= ? AND created < ?', start, start + DAY),
      }
    }))
  /** The slow sums. They read all the accounts, so they run at most one time in 20 seconds. */
  let sums = { at: 0, coins: 0, gems: 0, mismatches: 0 }
  function balances() {
    if (Date.now() - sums.at > 20_000) {
      sums = {
        at: Date.now(),
        ...one<{ coins: number; gems: number }>('SELECT COALESCE(SUM(coins), 0) AS coins, COALESCE(SUM(gems), 0) AS gems FROM users')!,
        /** Users with a balance that is not the sum of their ledger. It must be 0. */
        mismatches: n(
          `SELECT COUNT(*) AS n FROM users u WHERE coins <> (SELECT COALESCE(SUM(amount), 0) FROM ledger WHERE user_id = u.id AND currency = 'coins')
           OR gems <> (SELECT COALESCE(SUM(amount), 0) FROM ledger WHERE user_id = u.id AND currency = 'gems')`,
        ),
      }
    }
    return { coins: sums.coins, gems: sums.gems, mismatches: sums.mismatches }
  }
  route('get', '/overview', 'support', (staff) => {
    const now = Date.now()
    const today = dayStart()
    const people = [...crowds().values()]
    return {
      staff: { username: staff.username, role: staff.role, safe: !!staff.safe },
      uptime: Math.floor(process.uptime()),
      online: onlineCount(),
      users: n('SELECT COUNT(*) AS n FROM users'),
      newUsers: n('SELECT COUNT(*) AS n FROM users WHERE created > ?', now - 7 * DAY),
      oldUsers: n('SELECT COUNT(*) AS n FROM users WHERE created > ? AND created <= ?', now - 14 * DAY, now - 7 * DAY),
      rooms: people.filter((count) => count > 0).length,
      listeners: people.reduce((sum, count) => sum + count, 0),
      moves: n('SELECT COUNT(*) AS n FROM ledger WHERE created >= ?', today),
      matches: n("SELECT COALESCE(SUM(n), 0) AS n FROM counters WHERE day = ? AND key = 'play'", dayKey()),
      reports: n("SELECT COUNT(*) AS n FROM reports WHERE status = 'open'"),
      reportsToday: n('SELECT COUNT(*) AS n FROM reports WHERE created >= ?', today),
      urgent: n("SELECT COUNT(*) AS n FROM reports WHERE status = 'open' AND kind IN ('abuse', 'content')"),
      closed: n("SELECT COUNT(*) AS n FROM reports WHERE status <> 'open'"),
      banned: n('SELECT COUNT(*) AS n FROM users WHERE banned_until > ?', now),
      ...balances(),
    }
  })
  /** The home page asks for this each 3 seconds. */
  route('get', '/live', 'support', () => {
    const crowd = crowds()
    const names = new Map(all<{ id: number; name: string; owner: string }>('SELECT r.id, r.name, u.name AS owner FROM rooms r JOIN users u ON u.id = r.owner WHERE r.closed = 0').map((room) => [room.id, room]))
    return {
      samples: [...samples, { at: Date.now(), online: onlineCount() }],
      rooms: [...crowd].filter(([id, people]) => people > 0 && names.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, people]) => ({ ...names.get(id)!, people })),
      kinds: all('SELECT kind, COUNT(*) AS n FROM reports WHERE created > ? GROUP BY kind ORDER BY n DESC', Date.now() - 30 * DAY),
      events: all<LiveEvent>(
        `SELECT * FROM (SELECT 'join-' || id AS id, 'join' AS kind, pid, name, '' AS other, '' AS extra, created FROM users ORDER BY id DESC LIMIT 12)
         UNION ALL SELECT * FROM (SELECT 'win-' || w.id, 'win', u.pid, u.name, '', '', w.created FROM wins w JOIN users u ON u.id = w.user_id ORDER BY w.id DESC LIMIT 12)
         UNION ALL SELECT * FROM (SELECT 'gift-' || g.id, 'gift', a.pid, a.name, b.name, g.gift, g.created FROM gift_log g JOIN users a ON a.id = g.sender JOIN users b ON b.id = g.receiver ORDER BY g.id DESC LIMIT 12)
         UNION ALL SELECT * FROM (SELECT 'report-' || r.id, 'report', u.pid, u.name, '', r.kind, r.created FROM reports r JOIN users u ON u.id = r.target ORDER BY r.id DESC LIMIT 12)
         ORDER BY created DESC LIMIT 12`,
      ),
    }
  })

  route('get', '/reports', 'support', (_staff, req) => {
    const { status, kind } = z.object({ status: z.enum(['open', 'resolved', 'rejected', '']).default(''), kind: z.enum(['abuse', 'cheat', 'spam', 'content', 'other', '']).default('') }).parse(req.query)
    return all(
      `SELECT r.id, r.kind, r.note, r.evidence, r.status, r.created, t.pid, t.name, t.avatar, t.frame, t.banned_until AS bannedUntil, s.name AS reporter
       FROM reports r JOIN users t ON t.id = r.target LEFT JOIN users s ON s.id = r.reporter
       WHERE ? IN ('', r.status) AND ? IN ('', r.kind) ORDER BY r.status = 'open' DESC, r.id DESC LIMIT 200`, status, kind,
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
    return all<{ id: number; xp: number }>(
      `SELECT id, pid, name, avatar, frame, coins, gems, xp, hearts, created, banned_until AS bannedUntil, ban_reason AS banReason
       FROM users WHERE pid = ? OR name LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT 50`, q, like,
    ).map(({ id, xp, ...user }) => ({ ...user, level: levelOf(xp), online: isOnline(id) }))
  })
  route('get', '/users/:pid', 'support', (_staff, req) => {
    const user = userByPid(pid.parse(req.params.pid))
    return {
      ...cardOf(user), bio: user.bio, coins: user.coins, gems: user.gems, hearts: user.hearts, xp: user.xp, created: user.created,
      bannedUntil: user.banned_until, banReason: user.ban_reason, online: isOnline(user.id), items: ownedItems(user.id),
      wins: n('SELECT COUNT(*) AS n FROM wins WHERE user_id = ?', user.id),
      reports: all('SELECT id, kind, note, evidence, status, created FROM reports WHERE target = ? ORDER BY id DESC LIMIT 20', user.id),
      actions: all('SELECT id, staff, action, detail, created FROM audit WHERE target = ? ORDER BY id DESC LIMIT 30', user.pid),
    }
  })
  /** The new level starts at its first point. */
  route('post', '/users/:pid/level', 'owner', (staff, req) => {
    const user = userByPid(pid.parse(req.params.pid))
    const { level } = z.object({ level: z.int().min(1, 'المستوى من 1 إلى 100.').max(100, 'المستوى من 1 إلى 100.') }).parse(req.body)
    run('UPDATE users SET xp = ? WHERE id = ?', levelStart(level), user.id)
    log(staff, 'مستوى', `من ${levelOf(user.xp)} إلى ${level}`, user.pid)
    notify(user.id, 'wallet')
  })
  route('post', '/users/:pid/item', 'owner', (staff, req) => {
    const user = userByPid(pid.parse(req.params.pid))
    const { item, on } = z.object({ item: z.string().max(20), on: z.boolean() }).parse(req.body)
    const found = ITEMS.find(({ id }) => id === item)
    if (!found) throw new Fail(404, 'المنتج غير موجود.')
    transaction(() => {
      if (on) run('INSERT OR IGNORE INTO items VALUES (?, ?)', user.id, item)
      else {
        run('DELETE FROM items WHERE user_id = ? AND item = ?', user.id, item)
        run(`UPDATE users SET ${found.kind} = NULL WHERE id = ? AND ${found.kind} = ?`, user.id, item)
      }
      log(staff, on ? 'فتح منتج' : 'سحب منتج', found.name, user.pid)
    })
    notify(user.id, 'wallet')
  })
  route('get', '/users/:pid/ledger', 'support', (_staff, req) =>
    all('SELECT id, currency, amount, reason, created FROM ledger WHERE user_id = ? ORDER BY id DESC LIMIT 100', userByPid(pid.parse(req.params.pid)).id))
  route('post', '/users/:pid/ban', 'moderator', (staff, req) => {
    const user = userByPid(pid.parse(req.params.pid))
    const body = z.object({ days: z.int().min(1).max(3650), reason }).parse(req.body)
    run('UPDATE users SET banned_until = ?, ban_reason = ? WHERE id = ?', Date.now() + body.days * DAY, body.reason, user.id)
    closeAllSessions(user.id)
    kick(user.id)
    log(staff, 'إيقاف', `لمدة ${body.days} يوم: ${body.reason}`, user.pid)
  })
  route('post', '/users/:pid/unban', 'moderator', (staff, req) => {
    const user = userByPid(pid.parse(req.params.pid))
    run("UPDATE users SET banned_until = 0, ban_reason = '' WHERE id = ?", user.id)
    log(staff, 'رفع الإيقاف', user.name, user.pid)
  })
  route('post', '/users/:pid/grant', 'owner', (staff, req) => {
    const user: User = userByPid(pid.parse(req.params.pid))
    const body = z.object({ currency: z.enum(['coins', 'gems']), amount: z.int().min(-100_000).max(100_000).refine((n) => n !== 0, 'اكتب المبلغ.'), reason }).parse(req.body)
    transaction(() => {
      credit(user.id, body.currency, body.amount, `الإدارة: ${body.reason}`)
      log(staff, 'رصيد', `${body.amount > 0 ? 'إضافة' : 'خصم'} ${Math.abs(body.amount)} ${body.currency === 'coins' ? 'عملة' : 'جوهرة'}، ${body.reason}`, user.pid)
    })
    notify(user.id, 'wallet')
  })

  route('get', '/rooms', 'support', () =>
    all<{ id: number }>('SELECT r.id, r.name, r.notice, r.xp, r.closed, r.pass IS NOT NULL AS secret, u.avatar, u.frame, u.pid, u.name AS owner FROM rooms r JOIN users u ON u.id = r.owner ORDER BY r.id DESC LIMIT 200')
      .map((room) => ({ ...room, people: peopleIn(room.id) })))
  route('post', '/rooms/:id', 'moderator', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    const { closed } = z.object({ closed: z.boolean() }).parse(req.body)
    if (run('UPDATE rooms SET closed = ? WHERE id = ?', closed ? 1 : 0, id).changes === 0) throw new Fail(404, 'الغرفة غير موجودة.')
    if (closed) closeVoice(id)
    log(staff, closed ? 'إغلاق غرفة' : 'فتح غرفة', one<{ name: string }>('SELECT name FROM rooms WHERE id = ?', id)!.name)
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
  route('post', '/posts/:id', 'moderator', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    const body = z.object({ title: cleanText(3, 60, 'العنوان من 3 إلى 60 حرفاً.'), body: cleanText(3, 600, 'النص من 3 إلى 600 حرف.'), days: z.int().min(0).max(365).nullable() }).parse(req.body)
    if (run('UPDATE posts SET title = ?, body = ?, ends = ? WHERE id = ?', body.title, body.body, body.days === null ? null : Date.now() + body.days * DAY, id).changes === 0) throw new Fail(404, 'المنشور غير موجود.')
    log(staff, body.days === 0 ? 'إيقاف منشور' : 'تعديل منشور', body.title)
  })
  route('delete', '/posts/:id', 'moderator', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    const post = one<{ title: string }>('SELECT title FROM posts WHERE id = ?', id)
    if (!post) throw new Fail(404, 'المنشور غير موجود.')
    run('DELETE FROM posts WHERE id = ?', id)
    log(staff, 'حذف منشور', post.title)
  })

  route('get', '/words', 'moderator', () => all('SELECT word, hits, staff, created FROM words ORDER BY created DESC, word'))
  route('post', '/words', 'moderator', (staff, req) => {
    const { word, on } = z.object({ word: cleanText(2, 30, 'الكلمة من 2 إلى 30 حرفاً.'), on: z.boolean() }).parse(req.body)
    if (on) addWord(word, staff.username)
    else removeWord(word)
    log(staff, on ? 'منع كلمة' : 'سماح كلمة', word)
  })

  route('get', '/staff', 'owner', () => all(
    'SELECT id, username, role, seen, totp IS NOT NULL AS safe, (SELECT COUNT(*) FROM audit a WHERE a.staff = s.username AND a.created >= ?) AS actions FROM staff s ORDER BY id', dayStart()))
  route('post', '/staff', 'owner', async (staff, req) => {
    const body = z.object({
      username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'اسم الدخول: حروف إنجليزية وأرقام، من 3 إلى 20.'),
      password: z.string().min(12, 'كلمة المرور 12 حرفاً على الأقل.').max(200), role: z.enum(['moderator', 'support']),
    }).parse(req.body)
    if (one('SELECT 1 FROM staff WHERE username = ?', body.username)) throw new Fail(409, 'الاسم مستخدم.')
    run('INSERT INTO staff (username, pass, role) VALUES (?, ?, ?)', body.username, await hashPassword(body.password), body.role)
    log(staff, 'موظف جديد', `${body.username}، ${body.role === 'moderator' ? 'مشرف' : 'دعم'}`)
  })
  route('delete', '/staff/:id', 'owner', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    const name = staffName(id)
    if (run("DELETE FROM staff WHERE id = ? AND role <> 'owner'", id).changes === 0) throw new Fail(400, 'لا يمكن حذف هذا الحساب.')
    log(staff, 'حذف موظف', name)
  })
  route('post', '/staff/:id', 'owner', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    const { role } = z.object({ role: z.enum(['moderator', 'support']) }).parse(req.body)
    if (run("UPDATE staff SET role = ? WHERE id = ? AND role <> 'owner'", role, id).changes === 0) throw new Fail(400, 'لا يمكن تغيير هذا الحساب.')
    log(staff, 'صلاحية', `${staffName(id)}: ${role === 'moderator' ? 'مشرف' : 'دعم'}`)
  })
  route('get', '/settings', 'owner', () => ({
    values: settings(), defaults: DEFAULTS, weekendNow: isWeekend(),
    saved: one("SELECT staff, created FROM audit WHERE action = 'إعدادات' ORDER BY id DESC LIMIT 1") ?? null,
  }))
  route('post', '/settings', 'owner', (staff, req) => {
    const next = settingsShape.parse(req.body)
    if (next.staffCode && !staff.safe) throw new Fail(400, 'شغّل التحقق بخطوتين لحسابك أولاً.')
    const old = settings()
    const changed = (Object.keys(next) as (keyof Settings)[]).filter((key) => next[key] !== old[key])
    if (changed.length === 0) return
    saveSettings(next)
    log(staff, 'إعدادات', changed.map((key) => `${SETTING_NAMES[key]}: ${typeof next[key] === 'boolean' ? (next[key] ? 'شغال' : 'مقفل') : next[key]}`).join('، '))
    if (old.open && !next.open) kickAll()
  })
  /** For a person who lost the phone. */
  route('delete', '/staff/:id/code', 'owner', (staff, req) => {
    const id = z.coerce.number().int().parse(req.params.id)
    if (run("UPDATE staff SET totp = NULL WHERE id = ? AND role <> 'owner'", id).changes === 0) throw new Fail(400, 'لا يمكن تغيير هذا الحساب.')
    run('DELETE FROM staff_sessions WHERE staff_id = ?', id)
    log(staff, 'أمان', `ألغى التحقق بخطوتين: ${staffName(id)}`)
  })
  route('get', '/audit', 'owner', (_staff, req) => {
    const { q, all: every, action } = z.object({ q: z.string().trim().max(60).default(''), all: z.string().optional(), action: z.string().max(30).default('') }).parse(req.query)
    const like = `%${q.replace(/[%_\\]/g, '\\$&')}%`
    return all("SELECT id, staff, action, detail, target, created FROM audit WHERE (staff LIKE ? ESCAPE '\\' OR action LIKE ? ESCAPE '\\' OR detail LIKE ? ESCAPE '\\' OR target = ?) AND ? IN ('', action) ORDER BY id DESC LIMIT ?", like, like, like, q, action, every ? 10_000 : 200)
  })
  route('get', '/audit/today', 'owner', () => all('SELECT action, COUNT(*) AS n FROM audit WHERE created >= ? GROUP BY action', dayStart()))
  api.use(() => {
    throw new Fail(404, 'غير موجود.')
  })

  app.use('/api', api)
  if (existsSync(dist)) app.use(express.static(dist))
  app.use(onError)
  return app
}
