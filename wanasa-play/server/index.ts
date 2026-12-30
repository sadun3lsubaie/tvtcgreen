import { createAdmin } from './admin.ts'
import { createServer } from './app.ts'
import { hasOwner, removeExpired } from './auth.ts'
import { settleWeek } from './economy.ts'

const port = Number(process.env.PORT ?? 2567)
const host = process.env.HOST ?? '127.0.0.1'
const adminPort = Number(process.env.ADMIN_PORT ?? 2568)
const adminHost = process.env.ADMIN_HOST ?? '127.0.0.1'

await createServer().listen(port, host)
createAdmin().listen(adminPort, adminHost)

const hourly = () => {
  settleWeek()
  removeExpired()
}
hourly()
setInterval(hourly, 3_600_000).unref()

console.log(`App: http://${host}:${port}`)
console.log(`Admin panel: http://${adminHost}:${adminPort}`)
if (!hasOwner()) console.log('No staff account yet. Run: npm run staff:owner -- <name>')
