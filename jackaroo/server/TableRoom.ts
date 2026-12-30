import { type AuthContext, type Client, Room, ServerError, validate } from '@colyseus/core'
import { schema, t } from '@colyseus/schema'
import { joinOptions, readyMessage, SEATS } from '../shared/protocol.ts'
import { allowJoin, isAllowedOrigin } from './security.ts'

export const Player = schema({
  name: t.string(),
  seat: t.uint8(),
  ready: t.boolean(),
}, 'Player')

export const TableState = schema({
  players: t.map(Player),
}, 'TableState')

type State = InstanceType<typeof TableState>

/** One table with 4 seats. Seats 0 and 2 are one team, and seats 1 and 3 are the other. */
export class TableRoom extends Room<{ state: State }> {
  maxClients = SEATS
  maxMessagesPerSecond = 20
  state = new TableState()

  messages = {
    ready: validate(readyMessage, (client: Client, message) => {
      const player = this.state.players.get(client.sessionId)
      if (player) player.ready = message.ready
    }),
  }

  static async onAuth(_token: string, options: unknown, context: AuthContext) {
    if (!isAllowedOrigin(context.headers.get('origin'))) throw new ServerError(403, 'origin')
    if (!(await allowJoin(String(context.ip)))) throw new ServerError(429, 'too many requests')
    const parsed = joinOptions.safeParse(options)
    if (!parsed.success) throw new ServerError(400, 'name')
    return parsed.data
  }

  async onCreate() {
    // A stranger must not find the table in a public list. Players join with the code.
    await this.setPrivate(true)
  }

  onJoin(client: Client, _options: unknown, auth: { name: string }) {
    const player = new Player()
    player.name = auth.name
    player.seat = this.freeSeat()
    player.ready = false
    this.state.players.set(client.sessionId, player)
  }

  onLeave(client: Client) {
    this.state.players.delete(client.sessionId)
  }

  private freeSeat() {
    const taken = new Set([...this.state.players.values()].map((player) => player.seat))
    for (let seat = 0; seat < SEATS; seat++) if (!taken.has(seat)) return seat
    throw new ServerError(409, 'full')
  }
}
