import type { NextFunction, Request, Response } from 'express'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import { ZodError } from 'zod'

/** An error with a text that the user can read. */
export class Fail extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
)
/** Browsers always send an origin here. A client that is not a browser can leave it out. */
export const isAllowedOrigin = (origin: string | null) => origin === null || allowedOrigins.has(origin)

function limiter(points: number, duration: number) {
  const limit = new RateLimiterMemory({ points, duration })
  return async (key: string) => {
    try {
      await limit.consume(key)
    } catch {
      throw new Fail(429, 'محاولات كثيرة. انتظر قليلاً ثم حاول.')
    }
  }
}
/**
 * The address comes from x-forwarded-for when that header exists, so the host's proxy must overwrite it.
 * The limits are in memory, so they work for one server process only.
 */
export const limitJoins = limiter(Number(process.env.JOINS_PER_MINUTE ?? 40), 60)
export const limitRequests = limiter(Number(process.env.REQUESTS_PER_MINUTE ?? 300), 60)
export const limitLogins = limiter(10, 15 * 60)
export const limitAccounts = limiter(Number(process.env.ACCOUNTS_PER_HOUR ?? 5), 3600)
export const limitChat = limiter(12, 10)

/** Only a wrong table code counts here, so nobody can try all the codes. */
const wrongCodes = new RateLimiterMemory({ points: 20, duration: 600 })
export async function checkCodes(address: string) {
  if (((await wrongCodes.get(address))?.consumedPoints ?? 0) >= 20) throw new Fail(429, 'رموز غلط كثيرة. انتظر 10 دقائق ثم حاول.')
}
export const countWrongCode = (address: string) => void wrongCodes.penalty(address)

/** Some hosts add to x-forwarded-for, so a user can write the first address. ADDRESS_HEADER names a header that the host writes. */
const addressHeader = process.env.ADDRESS_HEADER
export const addressOf = (req: Request) =>
  (addressHeader && req.header(addressHeader)) || req.header('x-forwarded-for')?.split(',')[0]!.trim() || req.socket.remoteAddress || 'unknown'

export function onError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof Fail) return void res.status(error.status).json({ error: error.message })
  if (error instanceof ZodError) return void res.status(400).json({ error: error.issues[0]?.message ?? 'بيانات غير صحيحة.' })
  const status = (error as { status?: number }).status
  if (status && status < 500) return void res.status(status).json({ error: 'طلب غير صحيح.' })
  console.error(error)
  res.status(500).json({ error: 'صار خطأ عندنا. حاول مرة أخرى.' })
}
