import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP = 30_000

export const newSecret = () => Array.from(randomBytes(32), (byte) => ALPHABET[byte % 32]).join('')

/** The 6 numbers that an authenticator app shows for a step of 30 seconds (RFC 6238). */
export function codeAt(secret: string, step: number) {
  const bits = Array.from(secret, (letter) => ALPHABET.indexOf(letter).toString(2).padStart(5, '0')).join('')
  const key = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)))
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const hash = createHmac('sha1', key).update(counter).digest()
  return String((hash.readUInt32BE(hash[19]! & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

/** The step of a right code, or null. A step that was used before is refused, so a code works one time only. */
export function stepOf(secret: string, code: string, used: number, now = Date.now()) {
  const step = Math.floor(now / STEP)
  for (const near of [step, step - 1, step + 1])
    if (near > used && code.length === 6 && timingSafeEqual(Buffer.from(codeAt(secret, near)), Buffer.from(code))) return near
  return null
}
