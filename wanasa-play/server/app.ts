import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { matchMaker, Server } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import express from 'express'
import helmet from 'helmet'
import { INBOX_ROOM, TABLE_ROOM, VOICE_ROOM } from '../shared/protocol.ts'
import { api } from './api.ts'
import { InboxRoom } from './rooms/InboxRoom.ts'
import { TableRoom } from './rooms/TableRoom.ts'
import { VoiceRoom } from './rooms/VoiceRoom.ts'
import { isAllowedOrigin, onError } from './security.ts'

const dist = fileURLToPath(new URL('../dist', import.meta.url))

export function createServer() {
  matchMaker.controller.getCorsHeaders = (headers) => {
    const origin = headers.get('origin')
    return {
      'Access-Control-Allow-Origin': origin && isAllowedOrigin(origin) ? origin : 'null',
      Vary: 'Origin',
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
      if (existsSync(dist)) app.use(express.static(dist))
      app.use('/api', onError)
    },
  })
  server.define(TABLE_ROOM, TableRoom).filterBy(['mode', 'open', 'quick'])
  server.define(VOICE_ROOM, VoiceRoom).filterBy(['room'])
  server.define(INBOX_ROOM, InboxRoom)
  return server
}
