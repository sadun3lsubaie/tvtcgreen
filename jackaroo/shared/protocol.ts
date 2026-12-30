import { z } from 'zod'

export const TABLE_ROOM = 'table'
export const SEATS = 4

/** Letters, digits, spaces and a few joining marks. No HTML and no control characters. */
export const playerName = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[\p{L}\p{M}\p{N} ._-]+$/u)

export const joinOptions = z.object({ name: playerName })
export const readyMessage = z.object({ ready: z.boolean() }).strict()
