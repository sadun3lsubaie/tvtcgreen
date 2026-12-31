import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

const path = process.env.DB_PATH ?? 'data/wanasa.db'
if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
const db = new DatabaseSync(path)

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, pid TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE, pass TEXT NOT NULL,
  name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '', avatar INTEGER NOT NULL DEFAULT 0,
  born TEXT NOT NULL,
  coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
  gems INTEGER NOT NULL DEFAULT 0 CHECK (gems >= 0),
  xp INTEGER NOT NULL DEFAULT 0, hearts INTEGER NOT NULL DEFAULT 0,
  frame TEXT, board TEXT,
  banned_until INTEGER NOT NULL DEFAULT 0, ban_reason TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  currency TEXT NOT NULL CHECK (currency IN ('coins', 'gems')),
  amount INTEGER NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ledger_user ON ledger (user_id, id);
CREATE INDEX IF NOT EXISTS ledger_time ON ledger (created);
CREATE INDEX IF NOT EXISTS users_time ON users (created);
CREATE TABLE IF NOT EXISTS items (
  user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, item TEXT NOT NULL,
  PRIMARY KEY (user_id, item)
);
CREATE TABLE IF NOT EXISTS checkins (
  user_id INTEGER PRIMARY KEY REFERENCES users ON DELETE CASCADE, day TEXT NOT NULL, streak INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS counters (
  user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, day TEXT NOT NULL, key TEXT NOT NULL,
  n INTEGER NOT NULL, PRIMARY KEY (user_id, day, key)
);
CREATE TABLE IF NOT EXISTS friends (
  a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  accepted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (a, b)
);
CREATE TABLE IF NOT EXISTS blocks (
  a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  PRIMARY KEY (a, b)
);
CREATE TABLE IF NOT EXISTS chats (
  id INTEGER PRIMARY KEY, name TEXT, owner INTEGER REFERENCES users ON DELETE SET NULL, pair TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS chat_members (
  chat_id INTEGER NOT NULL REFERENCES chats ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  read_id INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (chat_id, user_id)
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY, chat_id INTEGER NOT NULL REFERENCES chats ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, text TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_chat ON messages (chat_id, id);
CREATE TABLE IF NOT EXISTS rooms (
  id INTEGER PRIMARY KEY, owner INTEGER NOT NULL UNIQUE REFERENCES users ON DELETE CASCADE,
  name TEXT NOT NULL, notice TEXT NOT NULL DEFAULT '', pass TEXT, xp INTEGER NOT NULL DEFAULT 0,
  closed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS gift_log (
  id INTEGER PRIMARY KEY, sender INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  receiver INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  gift TEXT NOT NULL, room_id INTEGER, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS wins (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  week TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS wins_week ON wins (week, user_id);
CREATE TABLE IF NOT EXISTS settled (week TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY, reporter INTEGER REFERENCES users ON DELETE SET NULL,
  target INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  kind TEXT NOT NULL, note TEXT NOT NULL, evidence TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open', created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('news', 'event')),
  title TEXT NOT NULL, body TEXT NOT NULL, ends INTEGER, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS words (word TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, pass TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'moderator', 'support'))
);
CREATE TABLE IF NOT EXISTS staff_sessions (
  hash TEXT PRIMARY KEY, staff_id INTEGER NOT NULL REFERENCES staff ON DELETE CASCADE, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY, staff TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, created INTEGER NOT NULL
);
`)

// Columns that came after the first version.
const columns = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(({ name }) => name)
const staffColumns = columns('staff')
if (!staffColumns.includes('totp')) db.exec("ALTER TABLE staff ADD COLUMN totp TEXT; ALTER TABLE staff ADD COLUMN totp_step INTEGER NOT NULL DEFAULT 0")
if (!staffColumns.includes('seen')) db.exec('ALTER TABLE staff ADD COLUMN seen INTEGER NOT NULL DEFAULT 0')
if (!columns('audit').includes('target')) db.exec("ALTER TABLE audit ADD COLUMN target TEXT NOT NULL DEFAULT ''")
if (!columns('words').includes('hits')) db.exec("ALTER TABLE words ADD COLUMN hits INTEGER NOT NULL DEFAULT 0; ALTER TABLE words ADD COLUMN staff TEXT NOT NULL DEFAULT ''; ALTER TABLE words ADD COLUMN created INTEGER NOT NULL DEFAULT 0")

const cache = new Map<string, ReturnType<typeof db.prepare>>()
function statement(sql: string) {
  let found = cache.get(sql)
  if (!found) cache.set(sql, (found = db.prepare(sql)))
  return found
}
export const all = <T>(sql: string, ...values: SQLInputValue[]) => statement(sql).all(...values) as T[]
export const one = <T>(sql: string, ...values: SQLInputValue[]) =>
  statement(sql).get(...values) as T | undefined
export const run = (sql: string, ...values: SQLInputValue[]) => statement(sql).run(...values)

let depth = 0
/** All changes in `work` are stored together, or none of them. */
export function transaction<T>(work: () => T): T {
  if (depth > 0) return work()
  db.exec('BEGIN IMMEDIATE')
  depth++
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  } finally {
    depth--
  }
}
