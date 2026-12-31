import { randomInt } from 'node:crypto'
import { type AuthContext, type Client, matchMaker, Room, validate } from '@colyseus/core'
import { z } from 'zod'
import { botMove, type Game, legalMoves, type Mode, newGame, play } from '../../shared/jackaroo.ts'
import { PHRASES, type TableView, tableOptions } from '../../shared/protocol.ts'
import type { User } from '../auth.ts'
import { rewardMatch } from '../economy.ts'
import { connect, disconnect, notify } from '../hub.ts'
import { cardOf } from '../social.ts'
import { asServerError, joinUser } from './auth.ts'

type Seat = {
  /** 0 is a bot. */
  user: number
  card: ReturnType<typeof cardOf>
  client: Client | null
  misses: number
}
const TURN = Number(process.env.TURN_MS ?? 25_000)
const BOT = Number(process.env.BOT_MS ?? 1_300)
const WAIT = Number(process.env.WAIT_MS ?? 20_000)
const RETURN_SECONDS = 60
/** A shorter match gives no coins, so nobody can repeat empty matches. */
const FAIR_TURNS = 24
/** After this number of missed turns, a bot plays until the person comes back. */
const AWAY = 2
const BOTS = ['روبوت سهيل', 'روبوت نجد', 'روبوت مرجان', 'روبوت غيمة']

/** The server owns the cards. Each player gets only their own hand. */
export class TableRoom extends Room {
  maxMessagesPerSecond = 15
  private mode: Mode = 'team'
  private open = false
  private quick = false
  private seats: (Seat | null)[] = [null, null, null, null]
  private game: Game | null = null
  private moves: ReturnType<typeof legalMoves> = []
  private last: TableView['last'] = null
  private result: TableView['result'] = null
  private people = 0
  private deadline = 0
  private timer: ReturnType<typeof this.clock.setTimeout> | null = null

  messages = {
    sync: validate(z.any(), (client: Client) => this.sendView(client)),
    start: validate(z.any(), (client: Client) => {
      if (!this.game && !this.open && this.host() === client.sessionId) this.begin()
    }),
    again: validate(z.any(), (client: Client) => {
      if (this.game?.winner && !this.open && this.host() === client.sessionId) this.begin()
    }),
    move: validate(z.object({ turnNo: z.int(), index: z.int().min(0) }), (client: Client, message) => {
      const seat = this.seatOf(client)
      const move = this.moves[message.index]
      if (!this.game || !move || seat !== this.game.turn || message.turnNo !== this.game.turnNo) return
      this.seats[seat]!.misses = 0
      this.playMove(move)
    }),
    say: validate(z.object({ phrase: z.int().min(0).max(PHRASES.length - 1) }), (client: Client, message) => {
      this.broadcast('say', { seat: this.seatOf(client), phrase: message.phrase })
    }),
  }

  static async onAuth(token: string, options: unknown, context: AuthContext) {
    const user = await joinUser(token, context)
    return asServerError(() => (tableOptions.partial().parse(options), user))
  }

  async onCreate(raw: unknown) {
    const options = tableOptions.parse(raw)
    this.mode = options.mode
    this.open = options.open
    this.quick = options.quick
    this.maxClients = this.places().length
    if (!this.open) {
      // 6 numbers are easy to read and to say.
      do this.roomId = String(randomInt(100_000, 1_000_000))
      while ((await matchMaker.query({ roomId: this.roomId })).length)
      await this.setPrivate(true)
    }
    else this.wait(WAIT, () => this.begin())
  }

  onJoin(client: Client, options: { bots?: boolean }, user: User) {
    if (this.seats.some((seat) => seat?.user === user.id)) throw new Error('same user')
    // The second player sits opposite, so 2 friends are one team.
    const free = (this.mode === 'team' ? [0, 2, 1, 3] : [0, 2]).find((place) => !this.seats[place])!
    this.seats[free] = { user: user.id, card: cardOf(user), client, misses: 0 }
    connect(user.id, client)
    if (this.clients.length === this.maxClients || (!this.open && options.bots)) this.begin()
    else this.sendAll()
  }

  async onDrop(client: Client) {
    const seat = this.seats[this.seatOf(client)]
    if (seat) seat.client = null
    this.sendAll()
    if (this.game && !this.game.winner) this.schedule()
    await this.allowReconnection(client, this.game ? RETURN_SECONDS : 10)
  }
  onReconnect(client: Client) {
    const place = this.seats.findIndex((seat) => seat?.card.pid === client.auth.pid)
    const seat = this.seats[place]
    if (!seat) return
    seat.client = client
    seat.misses = 0
    connect(seat.user, client)
    this.sendAll()
    if (this.game && !this.game.winner) this.schedule()
  }
  onLeave(client: Client) {
    const place = this.seats.findIndex((seat) => seat?.card.pid === client.auth.pid)
    disconnect(client.auth.id, client)
    if (place < 0) return
    if (this.game && !this.game.winner) {
      this.seats[place] = this.bot(place)
      if (this.seats.some((seat) => seat?.user)) this.schedule()
    } else this.seats[place] = null
    this.sendAll()
  }
  onDispose() {
    this.timer?.clear()
  }

  private places = () => (this.mode === 'team' ? [0, 1, 2, 3] : [0, 2])
  private seatOf = (client: Client) => this.seats.findIndex((seat) => seat?.client?.sessionId === client.sessionId)
  private host = () => this.seats.find((seat) => seat?.client)?.client?.sessionId
  private bot = (place: number): Seat => ({
    user: 0,
    card: { pid: `bot-${place}`, name: BOTS[place]!, avatar: place + 4, frame: null, level: 1, rank: '' },
    client: null,
    misses: 0,
  })
  private wait(ms: number, work: () => void) {
    this.timer?.clear()
    this.deadline = Date.now() + ms
    this.timer = this.clock.setTimeout(work, ms)
  }

  private begin() {
    void this.lock()
    this.people = this.seats.filter((seat) => seat?.user).length
    for (const place of this.places()) this.seats[place] ??= this.bot(place)
    this.game = newGame(this.mode, randomInt, this.quick)
    this.last = null
    this.result = null
    this.nextTurn()
  }

  private nextTurn() {
    this.moves = legalMoves(this.game!)
    this.schedule()
    this.sendAll()
  }
  private schedule() {
    const seat = this.seats[this.game!.turn]!
    const away = !seat.client || seat.misses >= AWAY
    this.wait(away ? BOT : TURN, () => {
      if (!away) seat.misses++
      this.playMove(botMove(this.game!, this.moves))
    })
  }

  private playMove(move: (typeof this.moves)[number]) {
    const game = this.game!
    const seat = game.turn
    const { burned } = play(game, move, randomInt)
    this.last = { seat, move, burned, id: game.turnNo }
    if (!game.winner) return this.nextTurn()
    this.timer?.clear()
    this.moves = []
    this.finish()
  }

  private finish() {
    const game = this.game!
    const fair = this.open && this.people > 1 && game.turnNo >= FAIR_TURNS
    this.result = { winners: game.winner!, rewards: {} }
    for (const [place, seat] of this.seats.entries()) {
      if (!seat?.user) continue
      this.result.rewards[place] = game.turnNo < FAIR_TURNS || seat.misses >= AWAY
        ? { coins: 0, xp: 0 }
        : rewardMatch(seat.user, game.winner!.includes(place), fair)
      notify(seat.user, 'wallet')
    }
    // A bot leaves after the match, so that friends can take the place.
    this.sendAll()
    this.seats = this.seats.map((seat) => (seat?.user ? seat : null))
    if (!this.open) void this.unlock()
  }

  private sendAll() {
    for (const client of this.clients) this.sendView(client)
  }
  private sendView(client: Client) {
    const me = this.seatOf(client)
    if (me < 0) return
    const { game } = this
    const view: TableView = {
      mode: this.mode,
      open: this.open,
      quick: this.quick,
      code: this.roomId,
      me,
      host: this.host() === client.sessionId,
      now: Date.now(),
      deadline: this.deadline,
      seats: this.seats.map((seat) => seat && { ...seat.card, bot: !seat.user, online: !!seat.client }),
      game: game && {
        marbles: game.marbles,
        cards: game.hands.map((hand) => hand.length),
        turn: game.turn,
        turnNo: game.turnNo,
      },
      hand: game ? game.hands[me]! : [],
      moves: game?.turn === me ? this.moves : [],
      last: this.last,
      result: this.result,
    }
    client.send('view', view)
  }
}
