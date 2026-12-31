import { useCallback, useEffect, useRef, useState } from 'react'

// The token stays in this tab only. A new tab must sign in again.
const KEY = 'wanasa-staff'
let token = sessionStorage.getItem(KEY)
export const isIn = () => token !== null
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const reply = await fetch(`/api${path}`, {
    method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null)
  const data = await reply?.json().catch(() => null)
  if (reply?.status === 401 && token) signOut()
  if (!reply?.ok) throw new Error(data?.error ?? 'ما قدرنا نتصل بالخادم.')
  return data
}
export function signIn(next: string) {
  sessionStorage.setItem(KEY, next)
  location.reload()
}
export function signOut() {
  token = null
  sessionStorage.removeItem(KEY)
  location.reload()
}

export type Role = 'owner' | 'moderator' | 'support'
export type Overview = {
  staff: { username: string; role: Role; safe: boolean }
  uptime: number; online: number; users: number; newUsers: number; oldUsers: number; rooms: number; listeners: number; moves: number; matches: number
  reports: number; reportsToday: number; urgent: number; closed: number; banned: number; coins: number; gems: number; mismatches: number
}
export type Status = 'open' | 'resolved' | 'rejected'
export type Report = { id: number; kind: string; note: string; evidence: string; status: Status; created: number; pid: string; name: string; avatar: number; frame: string | null; bannedUntil: number; reporter: string | null }

export const ROLES: Record<Role, string> = { owner: 'المالك', moderator: 'مشرف', support: 'دعم' }
export const LEVEL: Record<Role, number> = { support: 0, moderator: 1, owner: 2 }
export const KINDS: Record<string, string> = { abuse: 'إساءة أو تحرش', content: 'محتوى غير لائق', cheat: 'غش', spam: 'إزعاج', other: 'سبب آخر' }
export const STATUS: Record<Status, string> = { open: 'قيد المراجعة', resolved: 'تمت المعالجة', rejected: 'مرفوض' }

/** Loads data, and loads it again each `every` seconds while the page is in view. */
export function useList<T>(path: string, every = 5) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [lost, setLost] = useState('')
  const now = useRef(path)
  now.current = path
  const load = useCallback(async () => {
    try {
      const next = await api<T>('GET', path)
      // A slow reply for an old search must not replace the new one.
      if (now.current === path) (setData(next), setLost(''))
    } catch (problem) {
      if (now.current === path) setLost((problem as Error).message)
    }
  }, [path])
  useEffect(() => {
    void load()
    if (!every) return
    const timer = setInterval(() => document.hidden || void load(), every * 1000)
    const back = () => document.hidden || void load()
    document.addEventListener('visibilitychange', back)
    return () => (clearInterval(timer), document.removeEventListener('visibilitychange', back))
  }, [load, every])
  const act = async (method: string, target: string, body?: unknown) => {
    setError('')
    try {
      await api(method, target, body)
      await load()
      return true
    } catch (problem) {
      setError((problem as Error).message)
      return false
    }
  }
  return { data, error: error || lost, act, load }
}

const local = 'ar-SA-u-ca-gregory-nu-latn'
export const dateOf = (at: number) => new Date(at).toLocaleDateString(local, { day: 'numeric', month: 'short', year: 'numeric' })
export const whenOf = (at: number) => {
  const time = new Date(at).toLocaleTimeString(local, { hour: 'numeric', minute: '2-digit' })
  return new Date(at).toDateString() === new Date().toDateString() ? `اليوم، ${time}` : `${new Date(at).toLocaleDateString(local, { day: 'numeric', month: 'short' })}، ${time}`
}
const plural = (n: number, one: string, two: string, few: string, many: string) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`)
/** For example "3 دقائق". */
export function span(seconds: number) {
  if (seconds < 60) return 'أقل من دقيقة'
  if (seconds < 3600) return plural(Math.floor(seconds / 60), 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')
  if (seconds < 86_400) return plural(Math.floor(seconds / 3600), 'ساعة', 'ساعتين', 'ساعات', 'ساعة')
  return plural(Math.floor(seconds / 86_400), 'يوم', 'يومين', 'أيام', 'يوم')
}
export const agoOf = (at: number) => (Date.now() - at < 15_000 ? 'الآن' : `قبل ${span((Date.now() - at) / 1000)}`)

/** A sheet program must not run a text that starts with a sign, so the text gets a quote first. */
const cell = (value: string | number) => {
  const text = String(value)
  return `"${(typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`
}
export function saveCsv(name: string, lines: (string | number)[][]) {
  const link = document.createElement('a')
  // The first character tells Excel that the file is UTF-8.
  link.href = URL.createObjectURL(new Blob([`\ufeff${lines.map((line) => line.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' }))
  link.download = `${name}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
