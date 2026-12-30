/**
 * Jackaroo rules engine. Pure functions, so the server, the bots and the tests share it.
 *
 * A marble position is its progress from the start cell of its own seat:
 * -1 = home, 0 to 75 = track (0 is the start cell), 76 to 79 = safe lane.
 */
export const TRACK = 76
export const GAP = 19
export const HOME = -1
export const DONE = TRACK
export const LAST = TRACK + 3

export type Mode = 'solo' | 'team'
export type Spot = { seat: number; marble: number; p: number }
export type Kind = 'out' | 'walk' | 'back' | 'split' | 'swap' | 'push' | 'burn' | 'discard'
export type Move = {
  card: number
  kind: Kind
  /** Where each moved marble stops. Marbles that go home are in `hits`. */
  to: Spot[]
  hits: Spot[]
  steps?: number[]
}
export type Game = {
  mode: Mode
  seats: number[]
  marbles: number[][]
  hands: number[][]
  deck: number[]
  deal: number
  turn: number
  turnNo: number
  winner: number[] | null
}

export const rank = (card: number) => (card % 13) + 1
export const suit = (card: number) => Math.floor(card / 13)
export const cellOf = (seat: number, p: number) => (seat * GAP + p) % TRACK
const progressAt = (seat: number, cell: number) => (cell - seat * GAP + TRACK) % TRACK
const onTrack = (p: number) => p >= 0 && p < TRACK

export type Random = (max: number) => number

/** In a quick game, 2 marbles of each player are already safe. */
export function newGame(mode: Mode, random: Random, quick = false): Game {
  const game: Game = {
    mode,
    seats: mode === 'team' ? [0, 1, 2, 3] : [0, 2],
    marbles: Array.from({ length: 4 }, () => (quick ? [HOME, HOME, DONE + 2, LAST] : [HOME, HOME, HOME, HOME])),
    hands: [[], [], [], []],
    deck: [],
    deal: 0,
    turn: 0,
    turnNo: 1,
    winner: null,
  }
  game.turn = game.seats[random(game.seats.length)]!
  dealCards(game, random)
  return game
}

/** Deals 4, 4 and then 5 cards. After that, the full pack is mixed again. */
function dealCards(game: Game, random: Random) {
  if (game.deal % 3 === 0) {
    game.deck = Array.from({ length: 52 }, (_, card) => card)
    for (let i = 51; i > 0; i--) {
      const j = random(i + 1)
      ;[game.deck[i], game.deck[j]] = [game.deck[j]!, game.deck[i]!]
    }
  }
  const size = game.deal % 3 === 2 ? 5 : 4
  for (const seat of game.seats) game.hands[seat] = game.deck.splice(0, size)
  game.deal++
}

export const partnerOf = (seat: number) => (seat + 2) % 4
export const teamOf = (game: Pick<Game, 'mode'>, seat: number) =>
  game.mode === 'team' ? [seat, partnerOf(seat)] : [seat]
const finished = (marbles: number[][], seat: number) => marbles[seat]!.every((p) => p >= DONE)

/** A player whose 4 marbles are safe plays the marbles of the partner. */
export const controlledSeat = (game: Pick<Game, 'mode' | 'marbles'>, seat: number) =>
  game.mode === 'team' && finished(game.marbles, seat) ? partnerOf(seat) : seat

export function nextSeat(game: Pick<Game, 'seats'>, seat: number) {
  return game.seats[(game.seats.indexOf(seat) + 1) % game.seats.length]!
}

function occupant(marbles: number[][], cell: number): Spot | null {
  for (let seat = 0; seat < 4; seat++) {
    for (let marble = 0; marble < 4; marble++) {
      const p = marbles[seat]![marble]!
      if (onTrack(p) && cellOf(seat, p) === cell) return { seat, marble, p }
    }
  }
  return null
}

type Travel = { to: Spot; hits: Spot[] } | null

/** Moves one marble step by step. Returns null if something blocks the way. */
function travel(
  marbles: number[][],
  seat: number,
  marble: number,
  steps: number,
  how: { crush?: boolean; stayOnTrack?: boolean } = {},
): Travel {
  const start = marbles[seat]![marble]!
  if (start === HOME || (steps < 0 && !onTrack(start))) return null
  const hits: Spot[] = []
  const count = Math.abs(steps)
  let p = start
  for (let i = 1; i <= count; i++) {
    p = start + Math.sign(steps) * i
    if (steps < 0 || how.stayOnTrack) p = (p + TRACK) % TRACK
    if (p > LAST) return null
    if (p >= DONE) {
      if (marbles[seat]!.includes(p)) return null
      continue
    }
    const there = occupant(marbles, cellOf(seat, p))
    if (!there) continue
    // A marble on its own start cell is a wall. A player cannot pass their own marble.
    if (there.seat === seat || there.p === 0) return null
    if (i === count || how.crush) hits.push(there)
  }
  return { to: { seat, marble, p }, hits }
}

function place(marbles: number[][], move: Pick<Move, 'to' | 'hits'>) {
  const next = marbles.map((row) => [...row])
  for (const hit of move.hits) next[hit.seat]![hit.marble] = HOME
  for (const spot of move.to) next[spot.seat]![spot.marble] = spot.p
  return next
}

function movesForCard(game: Game, seat: number, card: number): Move[] {
  const { marbles } = game
  const mine = controlledSeat(game, seat)
  const r = rank(card)
  const moves: Move[] = []
  const walk = (steps: number, kind: Kind = 'walk', crush = false) => {
    for (let marble = 0; marble < 4; marble++) {
      const trip = travel(marbles, mine, marble, steps, { crush })
      if (trip) moves.push({ card, kind, to: [trip.to], hits: trip.hits, steps: [Math.abs(steps)] })
    }
  }

  if (r === 1 || r === 13) {
    const marble = marbles[mine]!.indexOf(HOME)
    if (marble >= 0 && !marbles[mine]!.includes(0)) {
      const there = occupant(marbles, cellOf(mine, 0))
      moves.push({ card, kind: 'out', to: [{ seat: mine, marble, p: 0 }], hits: there ? [there] : [] })
    }
  }
  if (r === 1) {
    walk(1)
    walk(11)
  } else if (r === 13) walk(13, 'walk', true)
  else if (r === 4) walk(-4, 'back')
  else if (r === 11) {
    for (let marble = 0; marble < 4; marble++) {
      const p = marbles[mine]![marble]!
      if (!onTrack(p)) continue
      for (const other of game.seats) {
        if (other === mine) continue
        for (let target = 0; target < 4; target++) {
          const q = marbles[other]![target]!
          if (!onTrack(q) || q === 0) continue
          moves.push({
            card,
            kind: 'swap',
            to: [
              { seat: mine, marble, p: progressAt(mine, cellOf(other, q)) },
              { seat: other, marble: target, p: progressAt(other, cellOf(mine, p)) },
            ],
            hits: [],
          })
        }
      }
    }
  } else walk(r)

  if (r === 5) {
    for (const other of game.seats) {
      if (other === mine) continue
      for (let marble = 0; marble < 4; marble++) {
        const p = marbles[other]![marble]!
        if (!onTrack(p) || p === 0) continue
        const trip = travel(marbles, other, marble, 5, { stayOnTrack: true })
        if (trip) moves.push({ card, kind: 'push', to: [trip.to], hits: trip.hits, steps: [5] })
      }
    }
  }
  if (r === 7) moves.push(...splits(marbles, mine, card))
  if (r === 10 && game.hands[nextSeat(game, seat)]!.length > 0) {
    moves.push({ card, kind: 'burn', to: [], hits: [] })
  }
  return moves
}

function splits(marbles: number[][], seat: number, card: number) {
  const found = new Map<string, Move>()
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      if (a === b) continue
      for (let steps = 1; steps <= 6; steps++) {
        const first = travel(marbles, seat, a, steps)
        if (!first) continue
        const second = travel(place(marbles, { to: [first.to], hits: first.hits }), seat, b, 7 - steps)
        if (!second) continue
        const parts = [
          { to: first.to, steps },
          { to: second.to, steps: 7 - steps },
        ].sort((x, y) => x.to.marble - y.to.marble)
        const key = parts.map((part) => `${part.to.marble}:${part.steps}`).join()
        if (found.has(key)) continue
        found.set(key, {
          card,
          kind: 'split',
          to: parts.map((part) => part.to),
          hits: [...first.hits, ...second.hits],
          steps: parts.map((part) => part.steps),
        })
      }
    }
  }
  return [...found.values()]
}

/** All moves of a player. If no card can move, the player must discard one card. */
export function legalMoves(game: Game, seat = game.turn): Move[] {
  if (game.winner) return []
  const hand = game.hands[seat]!
  const moves = hand.flatMap((card) => movesForCard(game, seat, card))
  return moves.length > 0
    ? moves
    : hand.map((card) => ({ card, kind: 'discard' as const, to: [], hits: [] }))
}

/** Plays a move that came from `legalMoves`. Changes the game. Returns the burned card, if any. */
export function play(game: Game, move: Move, random: Random): { burned: number | null } {
  const seat = game.turn
  const hand = game.hands[seat]!
  hand.splice(hand.indexOf(move.card), 1)
  game.marbles = place(game.marbles, move)
  let next = nextSeat(game, seat)
  let burned: number | null = null
  if (move.kind === 'burn') {
    const victim = game.hands[next]!
    burned = victim.splice(random(victim.length), 1)[0]!
    next = nextSeat(game, next)
  }
  for (const player of game.seats) {
    const team = teamOf(game, player)
    if (team.every((member) => finished(game.marbles, member))) {
      game.winner = team
      return { burned }
    }
  }
  if (game.seats.every((player) => game.hands[player]!.length === 0)) dealCards(game, random)
  game.turn = next
  game.turnNo++
  return { burned }
}

const worth = (p: number) => (p === HOME ? 0 : p >= DONE ? 130 + p - DONE : 25 + p)
const keep: Record<number, number> = { 1: 30, 13: 30, 4: 12, 11: 10, 7: 8, 10: 6, 5: 5 }

/** Picks the move that leaves the best board. It sees only what a player can see. */
export function botMove(game: Game, moves = legalMoves(game)): Move {
  const seat = game.turn
  const team = teamOf(game, seat)
  const score = (move: Move) => {
    const board = place(game.marbles, move)
    let total = -(keep[rank(move.card)] ?? 0)
    for (const player of game.seats) {
      const sum = board[player]!.reduce((all, p) => all + worth(p), 0)
      total += team.includes(player) ? sum : -sum
    }
    return total + (move.kind === 'burn' ? 14 : 0)
  }
  return moves.reduce((best, move) => (score(move) > score(best) ? move : best))
}
