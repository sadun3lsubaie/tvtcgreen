import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { FACE_COUNT } from '../shared/protocol.ts'
import { all, one, run, transaction } from './db.ts'
import { credit } from './economy.ts'
import { START_COINS } from '../shared/catalog.ts'
import { Fail } from './security.ts'
import { checkOpen, settings } from './settings.ts'
import { stepOf } from './totp.ts'

export type User = {
  id: number
  pid: string
  username: string
  pass: string
  name: string
  bio: string
  avatar: number
  coins: number
  gems: number
  xp: number
  hearts: number
  frame: string | null
  board: string | null
  banned_until: number
  ban_reason: string
  created: number
}
export type Staff = { id: number; username: string; role: 'owner' | 'moderator' | 'support'; safe: number }

const DAY = 86_400_000
const derive = promisify(scrypt) as (password: string, salt: Buffer, size: number) => Promise<Buffer>
const digest = (token: string) => createHash('sha256').update(token).digest('hex')

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await derive(password, salt, 32)).toString('hex')}`
}
export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':') as [string, string]
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex'), 32), Buffer.from(hash, 'hex'))
}
/** Used when the account does not exist, so the reply takes the same time. */
const decoy = await hashPassword(randomBytes(16).toString('hex'))

export function banText(user: Pick<User, 'banned_until' | 'ban_reason'>) {
  const until = new Date(user.banned_until).toLocaleDateString('ar-SA-u-ca-gregory')
  return `حسابك موقوف حتى ${until}. السبب: ${user.ban_reason}`
}

function openSession(userId: number) {
  const token = randomBytes(32).toString('base64url')
  run('INSERT INTO sessions VALUES (?, ?, ?)', digest(token), userId, Date.now() + 60 * DAY)
  return token
}

export async function register(input: { username: string; password: string; name: string; born: string }) {
  checkOpen()
  if (!settings().signup) throw new Fail(403, 'التسجيل الجديد مقفل الآن.')
  const pass = await hashPassword(input.password)
  return transaction(() => {
    if (one('SELECT 1 FROM users WHERE username = ?', input.username)) throw new Fail(409, 'اسم الدخول مستخدم. اختر اسماً آخر.')
    let pid: string
    do pid = String(randomInt(10_000_000, 100_000_000))
    while (one('SELECT 1 FROM users WHERE pid = ?', pid))
    const id = Number(
      run(
        'INSERT INTO users (pid, username, pass, name, born, avatar, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
        pid, input.username, pass, input.name, input.born, randomInt(FACE_COUNT), Date.now(),
      ).lastInsertRowid,
    )
    credit(id, 'coins', START_COINS, 'هدية البداية')
    return openSession(id)
  })
}

export async function login(username: string, password: string) {
  const user = one<User>('SELECT * FROM users WHERE username = ?', username)
  const valid = await checkPassword(password, user?.pass ?? decoy)
  if (!user || !valid) throw new Fail(401, 'اسم الدخول أو كلمة المرور غير صحيح.')
  if (user.banned_until > Date.now()) throw new Fail(403, banText(user))
  checkOpen()
  return openSession(user.id)
}

export function userOf(token: unknown): User {
  const user =
    typeof token === 'string'
      ? one<User>('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?', digest(token), Date.now())
      : undefined
  if (!user) throw new Fail(401, 'سجّل الدخول أولاً.')
  if (user.banned_until > Date.now()) throw new Fail(403, banText(user))
  checkOpen()
  return user
}
export const closeSession = (token: string) => run('DELETE FROM sessions WHERE hash = ?', digest(token))
export const closeAllSessions = (userId: number) => run('DELETE FROM sessions WHERE user_id = ?', userId)

/** Gives null when the password is right, but the code of the phone is still needed. */
export async function staffLogin(username: string, password: string, code: string) {
  const staff = one<Staff & { pass: string; totp: string | null; totp_step: number }>('SELECT * FROM staff WHERE username = ?', username)
  const valid = await checkPassword(password, staff?.pass ?? decoy)
  if (!staff || !valid) throw new Fail(401, 'بيانات الدخول غير صحيحة.')
  if (staff.totp) {
    if (!code) return null
    const step = stepOf(staff.totp, code, staff.totp_step)
    if (step === null) throw new Fail(401, 'الرمز غير صحيح. انتظر الرمز الجديد وحاول.')
    run('UPDATE staff SET totp_step = ? WHERE id = ?', step, staff.id)
  }
  const token = randomBytes(32).toString('base64url')
  run('INSERT INTO staff_sessions VALUES (?, ?, ?)', digest(token), staff.id, Date.now() + DAY / 2)
  return token
}
export const staffOf = (token: string) =>
  one<Staff>(
    'SELECT t.id, t.username, t.role, t.totp IS NOT NULL AS safe FROM staff_sessions s JOIN staff t ON t.id = s.staff_id WHERE s.hash = ? AND s.expires > ?',
    digest(token), Date.now(),
  )
export const closeStaffSession = (token: string) => run('DELETE FROM staff_sessions WHERE hash = ?', digest(token))

export function removeExpired() {
  run('DELETE FROM sessions WHERE expires < ?', Date.now())
  run('DELETE FROM staff_sessions WHERE expires < ?', Date.now())
}
export const hasOwner = () => all("SELECT 1 FROM staff WHERE role = 'owner'").length > 0
