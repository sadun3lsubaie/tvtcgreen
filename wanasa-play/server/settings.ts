import { z } from 'zod'
import { REWARDS } from '../shared/catalog.ts'
import { all, run, transaction } from './db.ts'
import { Fail } from './security.ts'

const coins = z.int('اكتب رقماً صحيحاً.').min(0, 'المكافأة من 0 إلى 1000.').max(1000, 'المكافأة من 0 إلى 1000.')
/** What the owner can change while the app runs. The server reads each one at the moment of use. */
export const settingsShape = z.object({
  open: z.boolean(), signup: z.boolean(), secretRooms: z.boolean(), gifts: z.boolean(),
  winCoins: coins, loseCoins: coins, weekend: z.boolean(), staffCode: z.boolean(),
})
export type Settings = z.infer<typeof settingsShape>
export const DEFAULTS: Settings = {
  open: true, signup: true, secretRooms: true, gifts: true, winCoins: REWARDS.winCoins, loseCoins: REWARDS.loseCoins, weekend: false, staffCode: false,
}

let kept: Settings | null = null
export const settings = (): Settings =>
  (kept ??= settingsShape.parse({ ...DEFAULTS, ...Object.fromEntries(all<{ key: string; value: string }>('SELECT key, value FROM settings').filter(({ key }) => key in DEFAULTS).map(({ key, value }) => [key, JSON.parse(value)])) }))
export function saveSettings(next: Settings) {
  transaction(() => {
    for (const [key, value] of Object.entries(next)) run('INSERT INTO settings VALUES (?, ?) ON CONFLICT DO UPDATE SET value = excluded.value', key, JSON.stringify(value))
  })
  kept = null
}
export function checkOpen() {
  if (!settings().open) throw new Fail(503, 'التطبيق في صيانة الآن. ارجع بعد شوي.')
}
/** Friday and Saturday in Riyadh. */
export const isWeekend = (time = Date.now()) => [5, 6].includes(new Date(time + 3 * 3_600_000).getUTCDay())
