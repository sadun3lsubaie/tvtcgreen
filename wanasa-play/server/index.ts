import { createAdmin } from './admin.ts'
import { createServer } from './app.ts'
import { hasOwner, hashPassword, removeExpired } from './auth.ts'
import { run } from './db.ts'
import { settleWeek } from './economy.ts'

const port = Number(process.env.PORT ?? 2567)
const host = process.env.HOST ?? '127.0.0.1'
const adminPort = Number(process.env.ADMIN_PORT ?? 2568)
const adminHost = process.env.ADMIN_HOST ?? '127.0.0.1'

// A host without a command line gets its first owner from these 2 variables.
const { OWNER_NAME, OWNER_PASSWORD } = process.env
if (OWNER_NAME && OWNER_PASSWORD && !hasOwner()) {
  if (OWNER_PASSWORD.length < 12) throw new Error('OWNER_PASSWORD needs 12 characters or more.')
  run("INSERT INTO staff (username, pass, role) VALUES (?, ?, 'owner')", OWNER_NAME.toLowerCase(), await hashPassword(OWNER_PASSWORD))
}

await createServer().listen(port, host)
// STAFF_PATH puts the panel on the port of the app. It is for a trial only.
if (!process.env.STAFF_PATH) createAdmin().listen(adminPort, adminHost)

const hourly = () => {
  settleWeek()
  removeExpired()
}
hourly()
setInterval(hourly, 3_600_000).unref()

console.log(`App: http://${host}:${port}`)
console.log(`Admin panel: ${process.env.STAFF_PATH ?? `http://${adminHost}:${adminPort}`}`)
if (!hasOwner()) console.log('No staff account yet. Run: npm run staff:owner -- <name>')
