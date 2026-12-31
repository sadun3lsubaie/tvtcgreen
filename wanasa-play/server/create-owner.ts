import { randomBytes } from 'node:crypto'
import { hashPassword } from './auth.ts'
import { run } from './db.ts'

const username = process.argv[2]?.toLowerCase() ?? ''
if (!/^[a-z0-9_]{3,20}$/.test(username)) {
  console.error('Use: npm run staff:owner -- <name>  (3 to 20 letters, digits or _)')
  process.exit(1)
}
const password = randomBytes(15).toString('base64url')
run(
  "INSERT INTO staff (username, pass, role) VALUES (?, ?, 'owner') ON CONFLICT (username) DO UPDATE SET pass = excluded.pass, role = 'owner', totp = NULL",
  username, await hashPassword(password),
)
console.log(`Owner: ${username}\nPassword (shown one time): ${password}`)
