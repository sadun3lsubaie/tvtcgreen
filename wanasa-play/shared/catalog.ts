/** Prices and rewards. The server reads this file, and the app shows it. */
export type Currency = 'coins' | 'gems'
export type Price = { currency: Currency; amount: number }

export const START_COINS = 500

export const GIFTS = [
  { id: 'dates', name: 'تمر وقهوة', currency: 'coins', amount: 10 },
  { id: 'rose', name: 'وردة طائفية', currency: 'coins', amount: 30 },
  { id: 'oud', name: 'بخور عود', currency: 'coins', amount: 80 },
  { id: 'falcon', name: 'صقر', currency: 'coins', amount: 250 },
  { id: 'tent', name: 'خيمة', currency: 'gems', amount: 20 },
  { id: 'palace', name: 'قصر', currency: 'gems', amount: 100 },
] as const satisfies readonly ({ id: string; name: string } & Price)[]

export type ItemKind = 'frame' | 'board'
export const ITEMS = [
  { id: 'frame-rose', kind: 'frame', name: 'إطار وردي', color: '#f2a3bd', currency: 'coins', amount: 300 },
  { id: 'frame-mint', kind: 'frame', name: 'إطار نعناعي', color: '#5ee6b8', currency: 'coins', amount: 600 },
  { id: 'frame-gold', kind: 'frame', name: 'إطار ذهبي', color: '#ffc65c', currency: 'gems', amount: 60 },
  { id: 'board-night', kind: 'board', name: 'لوح الليل', color: '#22305f', currency: 'coins', amount: 400 },
  { id: 'board-palm', kind: 'board', name: 'لوح النخيل', color: '#17523c', currency: 'coins', amount: 800 },
  { id: 'board-dune', kind: 'board', name: 'لوح الكثبان', color: '#7a4c26', currency: 'gems', amount: 40 },
] as const satisfies readonly ({ id: string; kind: ItemKind; name: string; color: string } & Price)[]

/** Day 7 also gives gems. After day 7, the count starts again. */
export const CHECKIN = [20, 25, 30, 40, 50, 60, 100]
export const CHECKIN_GEMS = 5

export const CHALLENGES = [
  { id: 'play', name: 'العب 3 مباريات', goal: 3, coins: 40 },
  { id: 'win', name: 'اكسب مباراة ضد لاعبين', goal: 1, coins: 60 },
  { id: 'gift', name: 'أرسل هدية', goal: 1, coins: 30 },
  { id: 'room', name: 'ادخل غرفة صوتية', goal: 1, coins: 20 },
] as const
export type ChallengeId = (typeof CHALLENGES)[number]['id']

/** Weekly prizes for the players with the most wins against people. */
export const WEEKLY_GEMS = [100, 50, 25]

export const REWARDS = {
  winCoins: 50,
  winXp: 30,
  loseCoins: 10,
  loseXp: 12,
  botCoins: 5,
  botXp: 5,
  /** Matches after this number give no coins on the same day. */
  dailyMatches: 20,
}

export const RANKS = [
  { from: 1, name: 'ضيف' },
  { from: 3, name: 'ونيس' },
  { from: 7, name: 'راعي مجلس' },
  { from: 15, name: 'نجم الوناسة' },
  { from: 30, name: 'أسطورة' },
]
/** Level n starts at 50 * (n - 1)^2 points. */
export const levelOf = (xp: number) => Math.floor(Math.sqrt(xp / 50)) + 1
export const levelStart = (level: number) => 50 * (level - 1) ** 2
/** The place of a level in RANKS, from 0. */
export const rankAt = (level: number) => RANKS.findLastIndex((rank) => level >= rank.from)
export const rankName = (xp: number) => RANKS[rankAt(levelOf(xp))]!.name
