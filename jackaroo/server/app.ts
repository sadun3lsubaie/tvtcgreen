import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { matchMaker, Server } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import express from 'express'
import helmet from 'helmet'
import { TABLE_ROOM } from '../shared/protocol.ts'
import { isAllowedOrigin } from './security.ts'
import { TableRoom } from './TableRoom.ts'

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
      maxPayload: 4 * 1024,
      beforeUpgrade: (_request, context) =>
        isAllowedOrigin(context.headers.get('origin'))
          ? undefined
          : new Response(null, { status: 403 }),
    }),
    express: (app) => {
      app.disable('x-powered-by')
      app.use(helmet())
      app.get('/health', (_req, res) => {
        res.json({ ok: true })
      })
      if (existsSync(dist)) app.use(express.static(dist))
    },
  })
  server.define(TABLE_ROOM, TableRoom)
  return server
}
