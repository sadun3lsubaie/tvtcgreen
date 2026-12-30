import { expect, test } from 'vitest'
import { botMove, cellOf, type Game, HOME, legalMoves, type Mode, newGame, play, rank } from '../shared/jackaroo.ts'

function seeded(seed: number) {
  let s = seed
  return (max: number) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return Math.floor((s / 2 ** 32) * max)
  }
}
/** The card with this rank, in the first suit. */
const c = (r: number) => r - 1
function board(marbles: Partial<Record<number, number[]>>, hand: number[], mode: Mode = 'team'): Game {
  const game = newGame(mode, seeded(1))
  game.turn = 0
  game.marbles = [0, 1, 2, 3].map((seat) => marbles[seat] ?? [HOME, HOME, HOME, HOME])
  game.hands = [0, 1, 2, 3].map((seat) => (game.seats.includes(seat) ? [c(2)] : []))
  game.hands[0] = hand
  return game
}
const H = HOME

test('only an ace or a king takes a marble out', () => {
  for (let r = 1; r <= 13; r++) {
    const kinds = legalMoves(board({}, [c(r)])).map((move) => move.kind)
    // A 10 can always burn a card of the next player.
    expect(kinds).toEqual(r === 1 || r === 13 ? ['out'] : r === 10 ? ['burn'] : ['discard'])
  }
})

test('a player with a legal move cannot discard', () => {
  expect(legalMoves(board({}, [c(2), c(1)])).map((move) => move.kind)).toEqual(['out'])
})

test('a marble that lands on another marble sends it home', () => {
  // Seat 1 starts at cell 19, so its progress 1 is cell 20.
  const game = board({ 0: [18, H, H, H], 1: [1, H, H, H] }, [c(2)])
  const blocked = legalMoves(game)
  expect(blocked[0]).toMatchObject({ kind: 'walk', hits: [{ seat: 1, marble: 0 }] })
  play(game, blocked[0]!, seeded(1))
  expect(game.marbles[1]![0]).toBe(HOME)
  expect(game.marbles[0]![0]).toBe(20)
})

test('nobody can pass a marble on its own start cell, and nobody can pass their own marble', () => {
  expect(legalMoves(board({ 0: [18, H, H, H], 1: [0, H, H, H] }, [c(2)]))[0]!.kind).toBe('discard')
  const own = legalMoves(board({ 0: [10, 12, H, H] }, [c(3)]))
  expect(own.map((move) => move.to[0]!.marble)).toEqual([1])
})

test('a king sends home each marble on its way, but another card does not', () => {
  const marbles = { 0: [20, H, H, H], 1: [3, 5, H, H] }
  expect(legalMoves(board(marbles, [c(13)])).find((move) => move.kind === 'walk')!.hits).toHaveLength(2)
  expect(legalMoves(board(marbles, [c(12)]))[0]!.hits).toHaveLength(0)
})

test('a 4 goes back, and from the start cell it goes near the safe lane', () => {
  expect(legalMoves(board({ 0: [0, H, H, H] }, [c(4)]))[0]!.to[0]!.p).toBe(72)
})

test('the safe lane needs an exact count', () => {
  expect(legalMoves(board({ 0: [75, H, H, H] }, [c(3)]))[0]!.to[0]!.p).toBe(78)
  expect(legalMoves(board({ 0: [75, H, H, H] }, [c(5)]))[0]!.kind).toBe('discard')
  expect(legalMoves(board({ 0: [75, 77, H, H] }, [c(3)]))[0]!.kind).toBe('discard')
})

test('a jack swaps 2 marbles, but not with a marble on its own start cell', () => {
  const game = board({ 0: [10, H, H, H], 1: [30, 0, H, H] }, [c(11)])
  const moves = legalMoves(game)
  expect(moves).toHaveLength(1)
  play(game, moves[0]!, seeded(1))
  expect(cellOf(0, game.marbles[0]![0]!)).toBe(49)
  expect(cellOf(1, game.marbles[1]![0]!)).toBe(10)
})

test('a 7 can split between 2 marbles, and a 5 can push another player', () => {
  const split = legalMoves(board({ 0: [10, 40, H, H] }, [c(7)])).filter((move) => move.kind === 'split')
  expect(split.map((move) => move.steps)).toEqual(
    expect.arrayContaining([[1, 6], [6, 1], [3, 4]]),
  )
  expect(split).toHaveLength(6)
  const push = legalMoves(board({ 1: [74, H, H, H] }, [c(5)]))
  expect(push[0]).toMatchObject({ kind: 'push', to: [{ seat: 1, p: 3 }] })
})

test('a 10 burns a card of the next player, who also loses the turn', () => {
  const game = board({}, [c(10), c(3)])
  play(game, legalMoves(game)[0]!, seeded(1))
  expect(game.hands[1]).toHaveLength(0)
  expect(game.turn).toBe(2)
})

test('a player who is done plays for the partner', () => {
  const game = board({ 0: [76, 77, 78, 79], 2: [5, H, H, H] }, [c(6)])
  expect(legalMoves(game)[0]!.to[0]).toEqual({ seat: 2, marble: 0, p: 11 })
})

test.each(['solo', 'team'] as const)('300 %s games end, and each board stays valid', (mode) => {
  for (let seed = 1; seed <= 300; seed++) {
    const random = seeded(seed)
    const game = newGame(mode, random, seed % 2 === 0)
    while (!game.winner) {
      expect(game.turnNo).toBeLessThan(3000)
      const moves = legalMoves(game)
      expect(moves.length).toBeGreaterThan(0)
      // Some random moves, so that the test also reaches unusual boards.
      play(game, random(4) === 0 ? moves[random(moves.length)]! : botMove(game, moves), random)
      const cells = game.marbles.flatMap((row, seat) =>
        row.flatMap((p) => (p === HOME ? [] : [p >= 76 ? `${seat}-${p}` : cellOf(seat, p)])),
      )
      if (new Set(cells).size !== cells.length) throw new Error(`two marbles on one cell, seed ${seed}`)
      const sizes = new Set(game.seats.map((seat) => game.hands[seat]!.length))
      if (sizes.size > 2) throw new Error('hands are not equal')
    }
    expect(game.winner).toHaveLength(mode === 'team' ? 2 : 1)
    expect(rank(game.hands[game.seats[0]!]![0] ?? 0)).toBeGreaterThan(0)
  }
}, 120_000)
