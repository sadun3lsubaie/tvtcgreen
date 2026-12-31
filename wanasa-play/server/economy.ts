import {
  CHALLENGES, type ChallengeId, CHECKIN, CHECKIN_GEMS, type Currency, GIFTS, ITEMS, REWARDS, WEEKLY_GEMS,
} from '../shared/catalog.ts'
import { all, one, run, transaction } from './db.ts'
import { Fail } from './security.ts'
import { isWeekend, settings } from './settings.ts'

const HOUR = 3_600_000
const DAY = 24 * HOUR
/** The day in Riyadh, for example 2026-12-30. */
export const dayKey = (time = Date.now()) => new Date(time + 3 * HOUR).toISOString().slice(0, 10)
/** The Sunday that starts the week in Riyadh. */
export function weekKey(time = Date.now()) {
  return dayKey(time - new Date(time + 3 * HOUR).getUTCDay() * DAY)
}

/** The only way to change a balance. Each change has a line in the ledger. */
export function credit(userId: number, currency: Currency, amount: number, reason: string) {
  transaction(() => {
    const { changes } = run(
      `UPDATE users SET ${currency} = ${currency} + ? WHERE id = ? AND ${currency} + ? >= 0`,
      amount, userId, amount,
    )
    if (changes !== 1) throw new Fail(402, currency === 'coins' ? 'عملاتك لا تكفي.' : 'جواهرك لا تكفي.')
    run('INSERT INTO ledger (user_id, currency, amount, reason, created) VALUES (?, ?, ?, ?, ?)', userId, currency, amount, reason, Date.now())
  })
}

export function count(userId: number, key: string) {
  run('INSERT INTO counters VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', userId, dayKey(), key)
}
const counted = (userId: number, key: string) =>
  one<{ n: number }>('SELECT n FROM counters WHERE user_id = ? AND day = ? AND key = ?', userId, dayKey(), key)?.n ?? 0

export function checkinState(userId: number) {
  const last = one<{ day: string; streak: number }>('SELECT day, streak FROM checkins WHERE user_id = ?', userId)
  const done = last?.day === dayKey()
  const kept = done || last?.day === dayKey(Date.now() - DAY)
  const streak = kept ? last!.streak : 0
  return { done, streak: !done && streak === CHECKIN.length ? 0 : streak }
}
export function checkin(userId: number) {
  return transaction(() => {
    const { done, streak } = checkinState(userId)
    if (done) throw new Fail(409, 'أخذت مكافأة اليوم. ارجع بكرة.')
    run('INSERT INTO checkins VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET day = excluded.day, streak = excluded.streak', userId, dayKey(), streak + 1)
    credit(userId, 'coins', CHECKIN[streak]!, `حضور يوم ${streak + 1}`)
    if (streak + 1 === CHECKIN.length) credit(userId, 'gems', CHECKIN_GEMS, 'حضور أسبوع كامل')
    return checkinState(userId)
  })
}

export const challengeState = (userId: number) =>
  CHALLENGES.map((challenge) => ({
    id: challenge.id,
    n: Math.min(counted(userId, challenge.id), challenge.goal),
    claimed: counted(userId, `claim-${challenge.id}`) > 0,
  }))
export function claimChallenge(userId: number, id: ChallengeId) {
  transaction(() => {
    const state = challengeState(userId).find((challenge) => challenge.id === id)!
    const { goal, coins, name } = CHALLENGES.find((challenge) => challenge.id === id)!
    if (state.claimed) throw new Fail(409, 'أخذت هذه الجائزة اليوم.')
    if (state.n < goal) throw new Fail(409, 'التحدي لم يكتمل بعد.')
    count(userId, `claim-${id}`)
    credit(userId, 'coins', coins, `تحدي: ${name}`)
  })
}

export const ownedItems = (userId: number) =>
  all<{ item: string }>('SELECT item FROM items WHERE user_id = ?', userId).map((row) => row.item)
export function buyItem(userId: number, id: string) {
  const item = ITEMS.find((entry) => entry.id === id)
  if (!item) throw new Fail(404, 'المنتج غير موجود.')
  transaction(() => {
    if (ownedItems(userId).includes(id)) throw new Fail(409, 'عندك هذا المنتج.')
    credit(userId, item.currency, -item.amount, `شراء: ${item.name}`)
    run('INSERT INTO items VALUES (?, ?)', userId, id)
  })
}
/** An empty id takes the item off. */
export function wearItem(userId: number, kind: 'frame' | 'board', id: string | null) {
  if (id && (!ownedItems(userId).includes(id) || ITEMS.find((item) => item.id === id)?.kind !== kind)) {
    throw new Fail(403, 'اشتر المنتج أولاً.')
  }
  run(`UPDATE users SET ${kind} = ? WHERE id = ?`, id, userId)
}

/** The receiver gets hearts, not money. So nobody can move money between accounts with gifts. */
export function sendGift(senderId: number, receiverId: number, giftId: string, roomId: number | null) {
  if (!settings().gifts) throw new Fail(403, 'الهدايا متوقفة الآن.')
  const gift = GIFTS.find((entry) => entry.id === giftId)
  if (!gift) throw new Fail(404, 'الهدية غير موجودة.')
  if (senderId === receiverId) throw new Fail(400, 'ما تقدر ترسل هدية لنفسك.')
  const hearts = gift.currency === 'coins' ? gift.amount : gift.amount * 20
  transaction(() => {
    credit(senderId, gift.currency, -gift.amount, `هدية: ${gift.name}`)
    run('UPDATE users SET hearts = hearts + ? WHERE id = ?', hearts, receiverId)
    run('INSERT INTO gift_log (sender, receiver, gift, room_id, created) VALUES (?, ?, ?, ?, ?)', senderId, receiverId, giftId, roomId, Date.now())
    if (roomId) run('UPDATE rooms SET xp = xp + ? WHERE id = ?', hearts, roomId)
    count(senderId, 'gift')
  })
  return { gift, hearts }
}

export function rewardMatch(userId: number, won: boolean, againstPeople: boolean) {
  return transaction(() => {
    const paid = counted(userId, 'play') < REWARDS.dailyMatches
    const { winCoins, loseCoins, weekend } = settings()
    const coins = !paid ? 0 : !againstPeople ? REWARDS.botCoins : (won ? winCoins : loseCoins) * (weekend && isWeekend() ? 2 : 1)
    const xp = !againstPeople ? REWARDS.botXp : won ? REWARDS.winXp : REWARDS.loseXp
    count(userId, 'play')
    if (coins) credit(userId, 'coins', coins, won ? 'فوز في جاكارو' : 'مباراة جاكارو')
    run('UPDATE users SET xp = xp + ? WHERE id = ?', xp, userId)
    if (won && againstPeople) {
      count(userId, 'win')
      run('INSERT INTO wins (user_id, week, created) VALUES (?, ?, ?)', userId, weekKey(), Date.now())
    }
    return { coins, xp }
  })
}

type Rank = { id: number; pid: string; name: string; avatar: number; frame: string | null; score: number }
export const weekRanks = (week = weekKey(), limit = 50) =>
  all<Rank>(
    `SELECT u.id, u.pid, u.name, u.avatar, u.frame, COUNT(*) AS score FROM wins w JOIN users u ON u.id = w.user_id
     WHERE w.week = ? AND u.banned_until < ? GROUP BY u.id ORDER BY score DESC, MAX(w.id) LIMIT ?`,
    week, Date.now(), limit,
  )
export const heartRanks = () =>
  all<Rank>(
    'SELECT id, pid, name, avatar, frame, hearts AS score FROM users WHERE hearts > 0 AND banned_until < ? ORDER BY hearts DESC LIMIT 50',
    Date.now(),
  )
/** Pays the prizes of last week one time. */
export function settleWeek(now = Date.now()) {
  const week = weekKey(now - 7 * DAY)
  transaction(() => {
    if (run('INSERT OR IGNORE INTO settled VALUES (?)', week).changes === 0) return
    weekRanks(week, WEEKLY_GEMS.length).forEach((user, index) => {
      credit(user.id, 'gems', WEEKLY_GEMS[index]!, `المركز ${index + 1} في تصنيف الأسبوع`)
    })
  })
}
