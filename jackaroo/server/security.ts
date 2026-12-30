import { RateLimiterMemory } from 'rate-limiter-flexible'

const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
)

/** Browsers always send an origin here. A client that is not a browser can leave it out. */
export function isAllowedOrigin(origin: string | null) {
  return origin === null || allowedOrigins.has(origin)
}

const joins = new RateLimiterMemory({
  points: Number(process.env.JOINS_PER_MINUTE ?? 30),
  duration: 60,
})

/**
 * Limits joins for each address. The address comes from x-forwarded-for when that header exists,
 * so the host's proxy must overwrite the header.
 */
export async function allowJoin(ip: string) {
  try {
    await joins.consume(ip)
    return true
  } catch {
    return false
  }
}
