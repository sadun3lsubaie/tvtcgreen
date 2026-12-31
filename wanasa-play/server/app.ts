import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ErrorCode, matchMaker, Server, ServerError } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import express from 'express'
import helmet from 'helmet'
import { INBOX_ROOM, TABLE_ROOM, VOICE_ROOM } from '../shared/protocol.ts'
import { createAdmin } from './admin.ts'
import { api } from './api.ts'
import { InboxRoom } from './rooms/InboxRoom.ts'
import { TableRoom } from './rooms/TableRoom.ts'
import { VoiceRoom } from './rooms/VoiceRoom.ts'
import { asServerError } from './rooms/auth.ts'
import { checkCodes, countWrongCode, isAllowedOrigin, onError } from './security.ts'

const dist = fileURLToPath(new URL('../dist', import.meta.url))

export function createServer() {
  matchMaker.controller.getCorsHeaders = (headers) => {
    const origin = headers.get('origin')
    return {
      'Access-Control-Allow-Origin': origin && isAllowedOrigin(origin) ? origin : 'null',
      Vary: 'Origin',
    }
  }

  const invoke = matchMaker.controller.invokeMethod.bind(matchMaker.controller)
  // The search for a code runs before the check of the account, so the limit must be here.
  matchMaker.controller.invokeMethod = async (method, name, options, context) => {
    if (method !== 'joinById') return invoke(method, name, options, context)
    const address = String(context?.ip)
    await asServerError(() => checkCodes(address))
    try {
      return await invoke(method, name, options, context)
    } catch (error) {
      if (!(error instanceof ServerError) || error.code !== ErrorCode.MATCHMAKE_INVALID_ROOM_ID) throw error
      countWrongCode(address)
      throw new ServerError(404, 'ما لقينا طاولة مفتوحة بهذا الرمز.')
    }
  }

  const server = new Server({
    greet: false,
    transport: new WebSocketTransport({
      maxPayload: 16 * 1024,
      beforeUpgrade: (_request, context) =>
        isAllowedOrigin(context.headers.get('origin'))
          ? undefined
          : new Response(null, { status: 403 }),
    }),
    express: (app) => {
      app.disable('x-powered-by')
      app.use(helmet({ contentSecurityPolicy: { directives: { mediaSrc: ["'self'", 'blob:', 'mediastream:'] } } }))
      app.get('/health', (_req, res) => {
        res.json({ ok: true })
      })
      app.use('/api', api())
      if (process.env.STAFF_PATH) app.use(process.env.STAFF_PATH, createAdmin())
      if (existsSync(dist)) app.use(express.static(dist))
      app.use('/api', onError)
    },
  })
  server.define(TABLE_ROOM, TableRoom).filterBy(['mode', 'open', 'quick'])
  server.define(VOICE_ROOM, VoiceRoom).filterBy(['room'])
  server.define(INBOX_ROOM, InboxRoom)
  return server
}
