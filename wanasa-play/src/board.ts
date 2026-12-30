import { cellOf, DONE, HOME, TRACK } from '../shared/jackaroo.ts'

/** The board is a tall loop with round corners, so that it fills a phone. */
export const W = 360
export const H = 424
const M = 13
const R = 62
const QUARTER = (Math.PI / 2) * R
const SIDE_X = W - 2 * M - 2 * R
const SIDE_Y = H - 2 * M - 2 * R
const LENGTH = 2 * (SIDE_X + SIDE_Y) + 4 * QUARTER

type Point = { x: number; y: number }

/** A point on the loop. It starts at the bottom middle and goes left, up, right and down. */
function along(distance: number): Point {
  let d = ((distance % LENGTH) + LENGTH) % LENGTH
  const corner = (cx: number, cy: number, from: number): Point => {
    const angle = from + d / R
    return { x: cx + R * Math.cos(angle), y: cy + R * Math.sin(angle) }
  }
  if (d <= SIDE_X / 2) return { x: W / 2 - d, y: H - M }
  if ((d -= SIDE_X / 2) <= QUARTER) return corner(M + R, H - M - R, Math.PI / 2)
  if ((d -= QUARTER) <= SIDE_Y) return { x: M, y: H - M - R - d }
  if ((d -= SIDE_Y) <= QUARTER) return corner(M + R, M + R, Math.PI)
  if ((d -= QUARTER) <= SIDE_X) return { x: M + R + d, y: M }
  if ((d -= SIDE_X) <= QUARTER) return corner(W - M - R, M + R, -Math.PI / 2)
  if ((d -= QUARTER) <= SIDE_Y) return { x: W - M, y: M + R + d }
  if ((d -= SIDE_Y) <= QUARTER) return corner(W - M - R, H - M - R, 0)
  d -= QUARTER
  return { x: W - M - R - d, y: H - M }
}

export const CELLS = Array.from({ length: TRACK }, (_, cell) => along(((cell + 1) / TRACK) * LENGTH))
const INWARD = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]
const HOMES = [{ x: 82, y: H - 92 }, { x: 82, y: 84 }, { x: W - 82, y: 84 }, { x: W - 82, y: H - 92 }]
export const homeOf = (place: number) => HOMES[place]!

/** The position of a marble. `place` is the seat as this player sees it: 0 is always at the bottom. */
export function spotAt(place: number, p: number, marble: number): Point {
  if (p === HOME) {
    const { x, y } = homeOf(place)
    return { x: x + (marble % 2 ? 11 : -11), y: y + (marble > 1 ? 11 : -11) }
  }
  if (p >= DONE) {
    const mouth = CELLS[(place * (TRACK / 4) + TRACK - 1) % TRACK]!
    const step = 20 * (p - DONE + 1) + 1
    return { x: mouth.x + INWARD[place]!.x * step, y: mouth.y + INWARD[place]!.y * step }
  }
  return CELLS[cellOf(place, p)]!
}

/** The outline of an 8-point star: 2 squares, one turned by 45 degrees. */
export const starPath = (cx: number, cy: number, r: number) =>
  `M${Array.from({ length: 16 }, (_, i) => {
    const angle = (i * Math.PI) / 8
    const size = i % 2 ? r * 0.7654 : r
    return `${(cx + size * Math.sin(angle)).toFixed(2)} ${(cy - size * Math.cos(angle)).toFixed(2)}`
  }).join('L')}Z`

export const SEAT_COLORS = ['#ff7d8f', '#54d8a0', '#ffc956', '#8fb8ff']
