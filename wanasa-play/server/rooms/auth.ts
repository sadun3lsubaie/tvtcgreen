import type { AuthContext } from '@colyseus/core'
import { ServerError } from '@colyseus/core'
import { type User, userOf } from '../auth.ts'
import { Fail, isAllowedOrigin, limitJoins } from '../security.ts'

/** Runs a check, and gives the client a text that it can show. */
export async function asServerError<T>(work: () => T | Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof Fail) throw new ServerError(error.status, error.message)
    throw error
  }
}
export const joinUser = (token: string, context: AuthContext): Promise<User> =>
  asServerError(async () => {
    if (!isAllowedOrigin(context.headers.get('origin'))) throw new Fail(403, 'هذا الموقع غير مسموح.')
    await limitJoins(String(context.ip))
    return userOf(token)
  })
