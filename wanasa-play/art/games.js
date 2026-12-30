import { at, ball, box, C, cone, group, lathe, mat, mesh, paint, plate, pole, ring, sadu, saduMap, sheet, T, tube } from './kit.js'
import { card, censer, cup, dallah, dates, palace, tent } from './objects.js'
const PI = Math.PI
const spin = (n, work) => Array.from({ length: n }, (_, i) => work((i / n) * PI * 2, i))
const glass = (color) => mat(color, { roughness: 0.04, clearcoat: 1, emissive: color, emissiveIntensity: 0.12 })
const COLORS = ['#f0425c', '#25b57a', '#ffb21f', '#3f7bf0']

/** Dark walnut with a fine grain. */
export const wood = (base = '#5a3017', grain = '#2f1508', repeat = [1, 1]) => mat('#ffffff', { roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, map: paint(512, 512, (ctx) => {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 150; i++) {
    const y = (i * 97.3) % 512
    ctx.strokeStyle = grain
    ctx.globalAlpha = 0.08 + ((i * 7) % 10) / 45
    ctx.lineWidth = 0.6 + (i % 4)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(170, y + Math.sin(i) * 16, 340, y - Math.cos(i * 2) * 16, 512, y)
    ctx.stroke()
  }
}, repeat) })
export const star = (r, inner = 0.7654, n = 8) => {
  const s = new T.Shape()
  for (let i = 0; i <= n * 2; i++) { const a = (i * PI) / n; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r * (i % 2 ? inner : 1), Math.cos(a) * r * (i % 2 ? inner : 1)) }
  return s
}
const round = (w, h, r) => {
  const s = new T.Shape()
  s.moveTo(-w + r, -h), s.lineTo(w - r, -h), s.quadraticCurveTo(w, -h, w, -h + r), s.lineTo(w, h - r), s.quadraticCurveTo(w, h, w - r, h), s.lineTo(-w + r, h), s.quadraticCurveTo(-w, h, -w, h - r), s.lineTo(-w, -h + r), s.quadraticCurveTo(-w, -h, -w + r, -h)
  return s
}
/** Puts a flat shape on the floor. */
const flat = (part, y = 0, turn = 0) => at(group(part), 0, y, 0, [-PI / 2, 0, turn])
const octagon = (r) => { const s = new T.Shape(); for (let i = 0; i <= 8; i++) { const a = PI / 8 + (i * PI) / 4; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r) } return s }

/** The Jackaroo board: an octagon of walnut with a brass star and glass marbles. */
export function board({ marbles = true, cards = true } = {}) {
  const hole = mat('#1a0b06', { roughness: 0.9, clearcoat: 0 })
  const spots = []
  for (let side = 0; side < 8; side++) for (let i = 0; i < 9; i++) {
    const a = PI / 8 + (side * PI) / 4, b = a + PI / 4, t = i / 9
    spots.push([(Math.sin(a) * (1 - t) + Math.sin(b) * t) * 1.98, (Math.cos(a) * (1 - t) + Math.cos(b) * t) * 1.98])
  }
  const put = (x, z, color, r = 0.115) => ball(r, glass(color), x, 0.3, z)
  const lanes = [0, 1, 2, 3].map((k) => [1.6, 1.36, 1.12, 0.88].map((d, i) => {
    const [x, z] = [Math.sin((k * PI) / 2) * d, Math.cos((k * PI) / 2) * d]
    return [ring(0.1, 0.017, mat(COLORS[k], { roughness: 0.3 }), x, 0.235, z), pole(0.09, 0.09, 0.02, hole, x, 0.226, z), marbles && i > 1 && put(x, z, COLORS[k])]
  }))
  const yards = [0, 1, 2, 3].map((k) => {
    const a = PI / 4 + (k * PI) / 2
    const [cx, cz] = [Math.sin(a) * 1.33, Math.cos(a) * 1.33]
    return [ring(0.34, 0.022, mat(COLORS[k], { roughness: 0.3 }), cx, 0.235, cz), [0, 1, 2, 3].map((i) => { const x = cx + (i % 2 ? 0.13 : -0.13), z = cz + (i > 1 ? 0.13 : -0.13); return [pole(0.09, 0.09, 0.02, hole, x, 0.226, z), marbles && i < 3 && put(x, z, COLORS[k])] })]
  })
  return group(
    flat(plate(octagon(2.32), 0.2, wood('#4a2511', '#220d05', [0.3, 0.3]), 0.05), 0.08), flat(plate(octagon(2.25), 0.03, C.brass(), 0.01), 0.195), flat(plate(octagon(2.18), 0.03, wood('#8a5229', '#4f280f', [0.3, 0.3]), 0.005), 0.21),
    flat(plate(star(0.72), 0.03, C.brass(), 0.012), 0.22), flat(plate(star(0.66), 0.03, mat('#4d2468', { roughness: 0.6 }), 0.005), 0.235),
    spots.map(([x, z]) => [ring(0.083, 0.012, C.brass(), x, 0.232, z), pole(0.076, 0.076, 0.02, hole, x, 0.226, z)]), lanes, yards,
    marbles && [[4, 0], [15, 2], [27, 3], [41, 1], [55, 0], [66, 2]].map(([i, k]) => put(spots[i][0], spots[i][1], COLORS[k])),
    cards && [at(card('10', '♥', '#b01c34'), 0.03, 0.27, 0.02, [-PI / 2, 0, 0.5], 0.52), at(card('A', '♠', '#180b22'), 0, 0.31, 0, [-PI / 2, 0, 0.12], 0.52)],
  )
}
const cushion = (x, z, turn, color) => {
  const velvet = mat(color, { roughness: 0.8, sheen: 1, sheenColor: '#ffd9ff', sheenRoughness: 0.4, clearcoat: 0 })
  const woven = mat('#ffffff', { map: saduMap(5), roughness: 0.9, clearcoat: 0, side: T.DoubleSide })
  const puff = (u, v, lift) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2; const h = Math.max(0, (1 - a ** 4) * (1 - b ** 4)) ** 0.5; return [a * 1.0 * (1 - 0.09 * (1 - b * b)), lift * h * 0.34, b * 0.62 * (1 - 0.1 * (1 - a * a))] }
  return at(group(
    sheet((u, v) => puff(u, v, 1), Object.assign(velvet, { side: T.DoubleSide })), sheet((u, v) => puff(u, v, -0.5), velvet),
    sheet((u, v) => { const p = puff(0.02 + u * 0.96, 0.36 + v * 0.28, 1); return [p[0], p[1] + 0.012, p[2]] }, woven),
    [1, -1].flatMap((s) => [1, -1].map((q) => group(ball(0.055, C.brass(), s * 0.99, 0, q * 0.61), cone(0.06, 0.2, mat('#e2b769'), s * 1.08, -0.02, q * 0.67, [PI / 2, 0, -Math.atan2(s, q)])))),
  ), x, 0.2, z, [0, turn, 0], 1.25)
}
export function lantern(lit = 1) {
  const brass = C.brass()
  const light = mat('#ffce7a', { emissive: '#ff9d2e', emissiveIntensity: 1.6 * lit, roughness: 0.4 })
  return group(
    pole(0.42, 0.48, 0.1, brass, 0, 0.05, 0, [0, 0, 0], 8), pole(0.3, 0.3, 0.75, light, 0, 0.5, 0, [0, 0, 0], 8),
    spin(8, (a) => [pole(0.028, 0.028, 0.8, brass, Math.sin(a) * 0.36, 0.5, Math.cos(a) * 0.36), at(plate(star(0.12), 0.02, brass, 0.008), Math.sin(a + PI / 8) * 0.34, 0.5, Math.cos(a + PI / 8) * 0.34, [0, a + PI / 8, 0]), ring(0.09, 0.014, brass, Math.sin(a + PI / 8) * 0.335, 0.76, Math.cos(a + PI / 8) * 0.335, [0, a + PI / 8, 0]), ring(0.09, 0.014, brass, Math.sin(a + PI / 8) * 0.335, 0.24, Math.cos(a + PI / 8) * 0.335, [0, a + PI / 8, 0])]),
    pole(0.44, 0.42, 0.07, brass, 0, 0.92, 0, [0, 0, 0], 8), at(lathe([[0.4, 0], [0.43, 0.14], [0.3, 0.32], [0.1, 0.46], [0.05, 0.56], [0.09, 0.62], [0, 0.72]], brass), 0, 0.95, 0), ring(0.1, 0.02, brass, 0, 1.76, 0, [0, 0, 0]),
  )
}
const tray = (...things) => group(lathe([[0, 0], [0.9, 0], [1.08, 0.06], [1.12, 0.12], [1.08, 0.13], [0.9, 0.05], [0, 0.05]], C.brass(), { smooth: false }), things.map((t) => (t.position.y += 0.05, t)))

/** A whole Majlis at night, seen from above. It is the place where the game is. */
export function majlis() {
  const floor = mat('#ffffff', { roughness: 0.85, clearcoat: 0.1, map: paint(1024, 1024, (ctx) => {
    ctx.fillStyle = '#4a2f77'; ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { ctx.fillStyle = `hsl(263 ${40 + ((i * 3 + j * 5) % 5) * 2}% ${31 + ((i * 7 + j * 3) % 6) * 1.1}%)`; ctx.fillRect(i * 128 + 2, j * 128 + 2, 124, 124) }
  }, [3, 3]) })
  const rug = mat('#ffffff', { roughness: 1, clearcoat: 0, map: paint(2048, 1720, (ctx) => {
    ctx.fillStyle = '#7d1c34'; ctx.fillRect(0, 0, 2048, 1720)
    for (let x = 0; x < 2048; x += 128) sadu(ctx, x, 14, 3.2), sadu(ctx, x, 1578, 3.2)
    ctx.fillStyle = '#e8c078'; ctx.fillRect(0, 156, 2048, 10), ctx.fillRect(0, 1554, 2048, 10)
    ctx.fillStyle = '#5a2a80'; ctx.fillRect(60, 200, 1928, 1320)
    ctx.strokeStyle = '#e8c078'; ctx.lineWidth = 6; ctx.strokeRect(84, 224, 1880, 1272)
    ctx.lineWidth = 3; ctx.globalAlpha = 0.5
    for (let x = 0; x < 13; x++) for (let y = 0; y < 9; y++) { ctx.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i * PI) / 8, r = i % 2 ? 40 : 53; ctx[i ? 'lineTo' : 'moveTo'](164 + x * 143 + Math.sin(a) * r, 290 + y * 143 + Math.cos(a) * r) } ctx.stroke() }
  }) })
  const g = group(
    box(30, 0.1, 30, floor, 0, -0.1, 0), sheet((u, v) => [(u - 0.5) * 9.4, 0.02 + Math.sin(u * 9) * 0.012, (0.5 - v) * 7.9], rug, 60, 60),
    Array.from({ length: 74 }, (_, i) => [1, -1].map((s) => pole(0.02, 0.012, 0.34, mat('#f0dcb4', { roughness: 1 }), -4.62 + i * 0.1265, 0.02, s * 4.1, [PI / 2, 0, Math.sin(i * 3) * 0.12]))).flat(),
    at(board(), 0, 0.03, 0.15, [0, 0, 0], 0.98),
    cushion(-1.55, -3.25, 0.1, '#7a4fc0'), cushion(1.35, -3.3, -0.08, '#a8203c'), cushion(-3.75, -1.35, PI / 2 + 0.12, '#a8203c'), cushion(3.8, 1.75, PI / 2 - 0.1, '#7a4fc0'), cushion(-3.8, 1.5, PI / 2 - 0.12, '#1f7d62'), cushion(0.1, 3.72, 0.03, '#1f7d62'),
    at(tray(at(dallah(), -0.12, 0, -0.25, [0, -0.35, 0], 0.62), at(cup(), 0.62, 0, 0.1, [0, 0, 0], 0.72), at(cup(), 0.3, 0, 0.62, [0, 0, 0], 0.72), at(dates(), -0.45, 0, 0.5, [0, 0, 0], 0.62)), 3.65, 0.04, -1.15, [0, 0, 0], 1.08),
    at(lantern(), 4.15, 0, -3.5, [0, 0.2, 0], 1.0), at(lantern(), -4.2, 0, -3.35, [0, 0.2, 0], 0.85), at(censer(), -3.1, 0.03, 3.15, [0, 0.4, 0], 0.42), at(cup(), 2.55, 0.03, 2.75, [0, 0, 0], 0.75), at(cup(), -2.75, 0.03, -2.35, [0, 0, 0], 0.75),
    [[2.35, 3.35, 0], [2.7, 3.45, 2], [-1.85, 2.95, 3]].map(([x, z, k]) => ball(0.14, glass(COLORS[k]), x, 0.17, z)),
  )
  for (const [x, z, power] of [[4.15, -3.5, 26], [-4.2, -3.35, 22]]) { const l = new T.PointLight('#ff9a3c', power, 9, 1.8); l.position.set(x, 1.3, z); g.add(l) }
  return g
}

// The pictures of the games.
export const jackarooGame = () => group(at(board({ cards: false }), 0, 0, 0, [0, 0.2, 0]), at(card('A', '♠', '#180b22'), -0.55, 1.35, -0.4, [-0.3, 0.12, 0.22], 1.15), at(card('K', '♥', '#b01c34'), 0.3, 1.38, -0.3, [-0.3, 0, -0.1], 1.15), ball(0.42, glass(COLORS[1]), 1.45, 0.65, 0.95), ball(0.3, glass(COLORS[2]), -1.6, 0.53, 1.15))
export function ludo() {
  const top = paint(600, 600, (ctx) => {
    const k = 40
    ctx.fillStyle = '#fff4df'; ctx.fillRect(0, 0, 600, 600)
    ;[[0, 0, 0], [9, 0, 1], [9, 9, 2], [0, 9, 3]].forEach(([x, y, c]) => { ctx.fillStyle = COLORS[c]; ctx.fillRect(x * k, y * k, 6 * k, 6 * k); ctx.fillStyle = '#fff4df'; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i * PI) / 8, r = i % 2 ? 78 : 102; ctx[i ? 'lineTo' : 'moveTo']((x + 3) * k + Math.sin(a) * r, (y + 3) * k + Math.cos(a) * r) } ctx.fill() })
    for (let i = 1; i < 6; i++) [[7, i, 1], [14 - i, 7, 2], [7, 14 - i, 3], [i, 7, 0]].forEach(([x, y, c]) => { ctx.fillStyle = COLORS[c]; ctx.fillRect(x * k, y * k, k, k) })
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2
    for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) if ((i > 5 && i < 9) !== (j > 5 && j < 9)) ctx.strokeRect(i * k, j * k, k, k)
    ;[[240, 240, 360, 240, 1], [360, 240, 360, 360, 2], [360, 360, 240, 360, 3], [240, 360, 240, 240, 0]].forEach(([a, b, c, d, n]) => { ctx.fillStyle = COLORS[n]; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(300, 300); ctx.fill() })
  })
  const pawn = (x, z, c, s = 1) => at(group(lathe([[0, 0], [0.24, 0], [0.26, 0.07], [0.17, 0.16], [0.1, 0.4], [0.13, 0.46], [0, 0.48]], glass(c)), ring(0.15, 0.03, C.brass(), 0, 0.45, 0), ball(0.18, glass(c), 0, 0.62, 0)), x, 0.24, z, [0, 0, 0], s)
  const face = mesh(new T.PlaneGeometry(3.5, 3.5), mat('#ffffff', { map: top, roughness: 0.4 }))
  return group(flat(plate(round(1.95, 1.95, 0.2), 0.2, wood('#4a2511', '#220d05', [0.3, 0.3]), 0.05), 0.08), flat(plate(round(1.8, 1.8, 0.05), 0.02, C.brass(), 0.01), 0.2), at(face, 0, 0.235, 0, [-PI / 2, 0, 0]),
    pawn(-1.1, -1.05, COLORS[0], 1.2), pawn(1.15, -1.0, COLORS[1], 1.2), pawn(-1.05, 1.1, COLORS[3], 1.35), pawn(-0.3, 0.45, COLORS[0], 1.2), at(die(), 1.0, 0.85, 0.95, [0.25, 0.55, 0.12], 1.25))
}
function die() {
  const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, 1], [0, 0], [-1, 1], [1, -1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] }
  const pip = (n, turn) => at(group(pips[n].map(([x, y]) => ball(0.075, C.brass(), x * 0.23, y * 0.23, 0.485, [1, 1, 0.35]))), 0, 0, 0, turn)
  return group(plate(round(0.38, 0.38, 0.12), 0.76, mat('#a81f38', { roughness: 0.15, clearcoat: 1 }), 0.09), pip(5, [0, 0, 0]), pip(3, [-PI / 2, 0, 0]), pip(6, [0, PI / 2, 0]), pip(2, [0, -PI / 2, 0]))
}
export function carrom() {
  const face = paint(800, 800, (ctx) => {
    ctx.fillStyle = '#ecc98f'; ctx.fillRect(0, 0, 800, 800)
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#b07a3c'; for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.moveTo(0, i * 9); ctx.bezierCurveTo(260, i * 9 + Math.sin(i) * 9, 520, i * 9 - 8, 800, i * 9); ctx.stroke() } ctx.globalAlpha = 1
    ctx.strokeStyle = '#5a1c28'; ctx.lineWidth = 5; ctx.strokeRect(130, 130, 540, 540); ctx.lineWidth = 2; ctx.strokeRect(155, 155, 490, 490)
    for (const [x, y] of [[142, 142], [658, 142], [142, 658], [658, 658]]) { ctx.fillStyle = '#a81f38'; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill() }
    const s = (r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i * PI) / 8, q = i % 2 ? r * 0.76 : r; ctx[i ? 'lineTo' : 'moveTo'](400 + Math.sin(a) * q, 400 + Math.cos(a) * q) } ctx.fill() }
    s(170, '#6b2f8a'), s(154, '#ecc98f'), s(140, '#a81f38'), s(60, '#e2b769')
  })
  const puck = (x, z, color, y = 0.28) => at(group(lathe([[0, 0], [0.19, 0], [0.205, 0.03], [0.205, 0.07], [0.19, 0.1], [0.13, 0.1], [0.12, 0.085], [0, 0.085]], mat(color, { roughness: 0.18, clearcoat: 1 }), { smooth: false }), ring(0.08, 0.012, C.brass(), 0, 0.09, 0)), x, y, z, [0, 0, 0], 1.12)
  const top = mesh(new T.PlaneGeometry(3.5, 3.5), mat('#ffffff', { map: face, roughness: 0.25, clearcoat: 1 }))
  const frame = wood('#4a2511', '#220d05', [0.5, 0.5])
  return group(box(4, 0.16, 4, frame, 0, 0.1, 0), at(top, 0, 0.27, 0, [-PI / 2, 0, 0]), [1, -1].map((s) => [box(4.1, 0.34, 0.3, frame, 0, 0.28, s * 1.9), box(0.3, 0.34, 4.1, frame, s * 1.9, 0.28, 0), box(3.6, 0.02, 0.05, C.brass(), 0, 0.46, s * 1.9), box(0.05, 0.02, 3.6, C.brass(), s * 1.9, 0.46, 0)]),
    [1, -1].flatMap((a) => [1, -1].map((b) => [pole(0.27, 0.27, 0.02, mat('#120608'), a * 1.5, 0.275, b * 1.5), ring(0.27, 0.035, C.brass(), a * 1.5, 0.285, b * 1.5)])),
    puck(0, 0, '#d0203c'), spin(6, (a, i) => puck(Math.sin(a) * 0.48, Math.cos(a) * 0.48, i % 2 ? '#fff3dc' : '#231418')), puck(-1.05, 0.5, '#fff3dc'), puck(0.95, -0.85, '#231418'), puck(-0.7, -1.05, '#fff3dc'), at(puck(0, 0, '#8a5cc0'), 0.75, 0.3, 1.2, [0, 0, 0], 1.6))
}
export const baloot = () => group(
  [['10', '♦', '#b01c34'], ['J', '♠', '#180b22'], ['Q', '♥', '#b01c34'], ['K', '♣', '#180b22'], ['A', '♠', '#180b22']].map(([n, s, c], i) => { const a = (2 - i) * 0.3; return at(card(n, s, c), -Math.sin(a) * 1.9, Math.cos(a) * 1.9 - 0.75, i * 0.06, [-0.12, 0, a], 1.18) }),
  at(spade(), 0.02, -0.05, 0.62, [-0.05, -0.15, 0], 0.72))
function spade() {
  const s = new T.Shape()
  s.moveTo(0, 1.05), s.bezierCurveTo(0.2, 0.65, 0.92, 0.4, 0.9, -0.12), s.bezierCurveTo(0.88, -0.6, 0.3, -0.62, 0.13, -0.28), s.quadraticCurveTo(0.14, -0.72, 0.42, -0.9), s.lineTo(-0.42, -0.9), s.quadraticCurveTo(-0.14, -0.72, -0.13, -0.28), s.bezierCurveTo(-0.3, -0.62, -0.88, -0.6, -0.9, -0.12), s.bezierCurveTo(-0.92, 0.4, -0.2, 0.65, 0, 1.05)
  return group(plate(s, 0.2, C.brass(), 0.1), at(plate(s, 0.2, mat('#5a2a80', { roughness: 0.12, clearcoat: 1 }), 0.03), 0, 0, 0.11, [0, 0, 0], [0.82, 0.82, 1]))
}
export function domino() {
  const tile = (a, b) => {
    const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [0, 0], [-1, 1], [1, -1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] }
    const half = (n, y) => spots[n].map(([p, q]) => ball(0.085, mat(['', '#a81f38', '#1f7d62', '#6b2f8a', '#a81f38', '#1f7d62', '#6b2f8a'][n], { roughness: 0.15, clearcoat: 1 }), p * 0.25, y + q * 0.25, 0.155, [1, 1, 0.3]))
    return group(plate(round(0.42, 0.92, 0.12), 0.18, mat('#fff3dc', { roughness: 0.16, clearcoat: 1 }), 0.06), at(plate(round(0.44, 0.94, 0.12), 0.05, wood('#4a2511', '#220d05'), 0.05), 0, 0, -0.15), box(0.72, 0.025, 0.02, C.brass(), 0, 0, 0.15), ball(0.07, C.brass(), 0, 0, 0.16, [1, 1, 0.5]), half(a, 0.47), half(b, -0.47))
  }
  return group(at(tile(6, 6), -0.95, 1.05, -0.2, [-0.12, 0.3, 0.22], 1.1), at(tile(5, 3), 0.42, 1.0, 0.1, [-0.12, -0.12, -0.12], 1.1), at(tile(4, 1), 0.15, 0.1, 1.15, [-1.3, 0, 1.25], 1.05))
}
export function colors() {
  const face = (n, c) => group(plate(round(0.5, 0.74, 0.1), 0.03, mat('#fff8ea'), 0.01), at(plate(round(0.42, 0.66, 0.07), 0.01, mat(c, { roughness: 0.25, clearcoat: 1 }), 0.005), 0, 0, 0.025), at(plate(star(0.33), 0.01, mat('#fff8ea'), 0.004), 0, 0, 0.04), at(mesh(new T.PlaneGeometry(0.4, 0.4), mat('#ffffff', { transparent: true, map: paint(128, 128, (ctx) => { ctx.fillStyle = c; ctx.font = '900 96px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n, 64, 98) }) })), 0, 0, 0.055))
  return group([['7', COLORS[3]], ['4', COLORS[1]], ['9', COLORS[2]], ['2', COLORS[0]]].map(([n, c], i) => { const a = (1.5 - i) * 0.34; return at(face(n, c), -Math.sin(a) * 1.7, Math.cos(a) * 1.7 - 0.6, i * 0.09, [-0.12, 0, a], 1.3) }),
    [0, 1, 2, 3].map((i) => ball(0.27, glass(COLORS[i]), -0.9 + i * 0.6, -0.18, 0.85)))
}
export function billiard() {
  const num = (x, z, c, n, stripe) => { const b = ball(0.42, mat('#ffffff', { roughness: 0.05, clearcoat: 1, map: paint(512, 256, (ctx) => { ctx.fillStyle = stripe ? '#fff6e6' : c; ctx.fillRect(0, 0, 512, 256); if (stripe) ctx.fillStyle = c, ctx.fillRect(0, 70, 512, 116); ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.arc(128, 128, 40, 0, 7); ctx.fill(); ctx.fillStyle = '#180b22'; ctx.font = '900 50px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n, 128, 146) }) }), x, 0.62, z); b.rotation.set(0.35, -PI / 2 + PI / 2 - 0.1 * x, 0); return b }
  const felt = mat('#1c7a55', { roughness: 1, clearcoat: 0, sheen: 1, sheenColor: '#7fe0b4' })
  return group(box(4, 0.2, 3.2, felt, 0, 0.1, 0), [1, -1].map((s) => [box(4.5, 0.42, 0.35, wood(), 0, 0.2, s * 1.75), box(0.35, 0.42, 3.8, wood(), s * 2.1, 0.2, 0), box(3.7, 0.02, 0.05, C.brass(), 0, 0.42, s * 1.75)]), [1, -1].flatMap((a) => [1, -1].map((b) => [pole(0.3, 0.3, 0.05, mat('#120608'), a * 1.85, 0.4, b * 1.5), ring(0.3, 0.05, C.brass(), a * 1.85, 0.42, b * 1.5)])),
    num(-0.45, 0.65, '#180b22', '8'), num(0.45, 0.65, '#d0203c', '3'), num(0, -0.1, '#e9a016', '9', true), num(-0.88, -0.1, '#6b2f8a', '4'), num(0.88, -0.1, '#2b62d8', '2'),
    at(group(pole(0.05, 0.1, 4.2, wood('#8a5229', '#4f280f'), 0, 0, 0), pole(0.052, 0.052, 0.14, mat('#3f7bf0'), 0, 2.15, 0), pole(0.105, 0.12, 0.9, mat('#5a1c28'), 0, -1.75, 0), ring(0.105, 0.02, C.brass(), 0, -1.3, 0)), 0.2, 1.25, 1.0, [0, 0.5, 1.25]))
}
export function camelRace() {
  const fur = mat('#d9a262', { roughness: 0.85, sheen: 1, sheenColor: '#ffe0b0', clearcoat: 0 }), dark = mat('#8a5a30', { roughness: 1, clearcoat: 0 })
  const leg = (x, z, knee, foot) => group(tube([[x, 1.35, z], [x + knee, 0.75, z], [x + foot, 0.1, z]], 0.17, fur, 0.085), ball(0.12, dark, x + foot - 0.04, 0.07, z, [1.4, 0.6, 1]))
  const woven = mat('#ffffff', { map: saduMap(7), roughness: 0.9, clearcoat: 0, side: T.DoubleSide })
  return group(
    ball(0.75, fur, 0, 1.6, 0, [1.45, 0.85, 0.75]), ball(0.5, fur, 0.1, 2.15, 0, [0.95, 1, 0.75]), ball(0.25, dark, 0.12, 2.58, 0, [1, 0.7, 0.9]),
    tube([[-0.8, 1.6, 0], [-1.35, 1.5, 0], [-1.65, 2.05, 0], [-1.75, 2.75, 0]], 0.36, fur, 0.2), ball(0.33, fur, -1.85, 2.85, 0, [1.05, 0.9, 0.85]), ball(0.23, mat('#f2cf9d', { roughness: 0.9 }), -2.15, 2.72, 0, [1.25, 0.8, 0.9]),
    [1, -1].map((s) => [ball(0.075, C.shine(), -1.96, 2.95, s * 0.25), ball(0.022, mat('#ffffff', { emissive: '#ffffff' }), -1.99, 2.98, s * 0.315), ball(0.035, dark, -2.4, 2.78, s * 0.07), ball(0.11, fur, -1.66, 3.12, s * 0.17, [0.5, 1.2, 0.7])]),
    ring(0.22, 0.035, mat('#a02038'), -2.08, 2.74, 0, [0, PI / 2, 0]), tube([[-1.98, 2.62, 0.2], [-1.3, 1.9, 0.42], [-0.2, 2.2, 0.35]], 0.022, mat('#a02038')),
    sheet((u, v) => { const a = (v - 0.5) * 3.3; return [0.13 + (u - 0.5) * 1.2, 1.55 + Math.cos(a) * 1.02 * (1 - Math.abs(u - 0.5) * 0.35), Math.sin(a) * 0.68] }, woven), [1, -1].map((s) => Array.from({ length: 9 }, (_, i) => cone(0.05, 0.2, mat(i % 2 ? '#e2b769' : '#a02038'), -0.4 + i * 0.132, 1.36, s * 0.7, [PI, 0, 0]))),
    at(group(ball(0.24, mat('#c9ccd8', { metalness: 0.8, roughness: 0.25 }), 0, 0, 0, [1, 1.1, 0.9]), pole(0.12, 0.17, 0.2, mat('#5a2a80'), 0, -0.24, 0), ball(0.07, glass('#25b57a'), -0.19, 0.05, 0.08)), 0.12, 2.95, 0), tube([[1.0, 1.8, 0], [1.35, 1.6, 0], [1.4, 1.2, 0]], 0.06, fur, 0.03), ball(0.09, dark, 1.4, 1.12, 0, [0.8, 1.5, 0.8]),
    leg(-0.7, 0.28, -0.35, -0.9), leg(-0.65, -0.28, 0.1, 0.35), leg(0.75, 0.28, -0.12, -0.45), leg(0.72, -0.28, 0.3, 0.85), pole(1.9, 2.0, 0.12, mat('#d9a05c', { roughness: 1, clearcoat: 0 }), -0.3, -0.06, 0, [0, 0, 0]), [[1.5, 0.14, 0.4], [1.75, 0.2, -0.1], [1.3, 0.1, -0.5]].map(([x, r, z]) => ball(r, mat('#f0c890', { roughness: 1, clearcoat: 0 }), x, r, z)))
}
/** Riddles: a magic lamp with a light. */
export function riddles() {
  const brass = C.brass()
  const mark = new T.Shape(); mark.absarc(0, 0, 0.42, PI * 0.95, -PI * 0.42, true); mark.lineTo(0.1, -0.62); mark.lineTo(-0.1, -0.62); mark.lineTo(-0.1, -0.42); mark.absarc(0, 0, 0.2, -PI * 0.35, PI * 0.95, false)
  const glow = mat('#ffd98c', { emissive: '#ffab2e', emissiveIntensity: 0.7, roughness: 0.25 })
  return group(lathe([[0, 0], [0.55, 0], [0.55, 0.06], [0.2, 0.2], [0.18, 0.34], [0.55, 0.5], [0.95, 0.85], [0.85, 1.12], [0.3, 1.24], [0.28, 1.3]], brass), at(lathe([[0.34, 0], [0.26, 0.16], [0.08, 0.26], [0.1, 0.36], [0, 0.44]], brass), 0, 1.25, 0), tube([[-0.7, 0.8, 0], [-1.25, 0.8, 0], [-1.55, 1.1, 0], [-1.9, 1.3, 0]], 0.3, brass, 0.13), ball(0.16, glow, -1.95, 1.42, 0, [0.7, 1.4, 0.7]), tube([[0.8, 1.05, 0], [1.35, 1.35, 0], [1.6, 0.9, 0], [1.15, 0.55, 0], [0.8, 0.65, 0]], 0.08, brass), ring(0.92, 0.035, C.darkBrass(), 0, 0.86, 0), spin(12, (a) => ball(0.06, glass('#a81f38'), Math.sin(a) * 0.95, 0.84, Math.cos(a) * 0.95)),
    at(plate(mark, 0.12, glow, 0.05), 0.1, 2.75, 0, [0, 0.15, -0.08], 1.1), ball(0.15, glow, 0.03, 1.87, 0))
}
/** The spy game: a magnifying glass on a masked marble. */
export const spy = () => group(
  ball(0.85, mat('#7a4fc0', { roughness: 0.12, clearcoat: 1 }), 0, 0.95, 0), at(sheet((u, v) => { const a = (u - 0.5) * 2.2, h = 0.98 + (v - 0.5) * 0.42 * (1 - Math.abs(u - 0.5) * 0.5); return [Math.sin(a) * 0.875, h + 0.12, Math.cos(a) * 0.875] }, mat('#160a1e', { side: T.DoubleSide, roughness: 0.6 })), 0, 0, 0), [1, -1].map((s) => [ball(0.15, mat('#fff8ea', { roughness: 0.2 }), s * 0.28, 1.11, 0.79, [1.1, 0.8, 0.5]), ball(0.075, C.shine(), s * 0.28 + 0.06, 1.11, 0.88, [1, 1, 0.5])]),
  lathe([[1.25, 1.52], [1.22, 1.46], [0.8, 1.5], [0.6, 1.62]], mat('#2f1b22', { roughness: 0.8, side: T.DoubleSide })), lathe([[0.72, 1.52], [0.68, 1.9], [0.6, 2.2], [0.35, 2.28], [0, 2.2]], mat('#2f1b22', { roughness: 0.8 })), ring(0.72, 0.075, mat('#a81f38'), 0, 1.62, 0, [PI / 2, 0, 0], [1, 1, 1.4]),
  at(group(ring(0.55, 0.08, C.brass(), 0, 0, 0, [0, 0, 0]), at(mesh(new T.CircleGeometry(0.52, 48), mat('#cfe4ff', { transparent: true, opacity: 0.3, roughness: 0, clearcoat: 1 })), 0, 0, 0), pole(0.09, 0.12, 0.95, wood(), 0, -1.08, 0), ring(0.1, 0.03, C.brass(), 0, -0.63, 0)), 0.95, 0.85, 1.05, [0, -0.1, 0.55]))

export function trophy() {
  const gold = mat('#ffbe35', { metalness: 0.85, roughness: 0.18, clearcoat: 1, emissive: '#a86400', emissiveIntensity: 0.35 })
  return group(pole(0.7, 0.78, 0.3, wood(), 0, 0.15, 0, [0, 0, 0], 8), ring(0.7, 0.04, gold, 0, 0.3, 0), at(lathe([[0.45, 0], [0.38, 0.12], [0.13, 0.32], [0.1, 0.55], [0.22, 0.68], [0.6, 0.95], [0.86, 1.4], [0.92, 1.95], [0.98, 2.05], [0.9, 2.05], [0.8, 1.45], [0.4, 0.95], [0, 0.85]], gold), 0, 0.3, 0),
    [1, -1].map((s) => tube([[s * 0.86, 2.15, 0], [s * 1.42, 2.25, 0], [s * 1.38, 1.6, 0], [s * 0.95, 1.35, 0], [s * 0.62, 1.4, 0]], 0.085, gold)), at(plate(star(0.36), 0.08, mat('#7a3fa0', { roughness: 0.1, clearcoat: 1 }), 0.04), 0, 1.78, 0.8, [-0.28, 0, 0]), at(plate(star(0.18), 0.05, gold, 0.03), 0, 1.79, 0.89, [-0.28, 0, 0]))
}
export function giftBox() {
  const paper = mat('#6b2f8a', { roughness: 0.25, clearcoat: 1 }), band = mat('#ffffff', { map: saduMap(4), roughness: 0.7 }), gold = mat('#ffc24a', { metalness: 0.6, roughness: 0.25, clearcoat: 1, emissive: '#8a5200', emissiveIntensity: 0.3 })
  return group(box(1.7, 1.15, 1.7, paper, 0, 0.6, 0), box(1.72, 0.36, 1.72, band, 0, 0.55, 0), box(1.86, 0.36, 1.86, mat('#8a45b0', { roughness: 0.25, clearcoat: 1 }), 0, 1.33, 0), box(0.3, 1.54, 1.9, gold, 0, 0.77, 0), box(1.9, 1.54, 0.3, gold, 0, 0.77, 0),
    [1, -1].map((s) => [at(ring(0.36, 0.11, gold, 0, 0, 0, [0, 0, 0], [1.25, 0.85, 1.5]), s * 0.42, 1.8, 0, [0, s * 0.35, s * 0.35]), tube([[0, 1.62, 0.1], [s * 0.35, 1.68, 0.5], [s * 0.6, 1.4, 0.98]], 0.09, gold, 0.05)]), ball(0.2, gold, 0, 1.68, 0.05))
}
export const calendar = () => at(group(plate(round(0.95, 0.95, 0.2), 0.22, mat('#fff3dc', { roughness: 0.4 }), 0.06), at(plate(round(0.99, 0.32, 0.16), 0.3, mat('#a81f38', { roughness: 0.25, clearcoat: 1 }), 0.05), 0, 0.72, 0), [-0.5, 0.5].map((x) => ring(0.16, 0.05, C.brass(), x, 1.05, 0.05, [0, PI / 2, 0])), at(plate(star(0.5), 0.08, mat('#ffbe35', { metalness: 0.5, roughness: 0.25, clearcoat: 1, emissive: '#a86400', emissiveIntensity: 0.3 }), 0.05), 0, -0.3, 0.2)), 0, 0, 0, [-0.1, 0.35, 0])

// The marbles and the 2 kinds of match.
const marbleArt = {}
for (const [i, name] of ['red', 'green', 'gold', 'blue'].entries()) marbleArt[name] = () => ball(1, glass(COLORS[i]), 0, 0, 0)
export const { red: marble0, green: marble1, gold: marble2, blue: marble3 } = marbleArt
export const team = () => group([[-1.05, 0, 0], [0.35, 0, 0], [-0.35, 1, 0.75], [1.05, 1, 0.75]].map(([x, t, z]) => at(buddy(t ? COLORS[3] : COLORS[0], t), x, 0, z)))
export const duel = () => group(at(buddy(COLORS[0], 0), -0.85, 0, 0, [0, 0.45, 0], 1.15), at(buddy(COLORS[3], 1), 0.85, 0, 0, [0, -0.45, 0], 1.15), at(card('A', '♠', '#180b22'), 0, 1.0, -0.65, [-0.1, 0, 0.08], 1.05))
/** A marble with a face and a head cloth. */
function buddy(color, scarf) {
  const cloth = mat('#ffffff', { map: scarf ? saduMap(9) : paint(128, 128, (ctx) => { ctx.fillStyle = '#fff6ee'; ctx.fillRect(0, 0, 128, 128); ctx.fillStyle = '#c3202f'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) ctx.fillRect(i * 32 + 3, j * 32 + 3, 27, 27) }, [6, 4]), roughness: 0.85, clearcoat: 0, side: T.DoubleSide })
  return group(ball(0.68, glass(color), 0, 0.68, 0), [1, -1].map((s) => [ball(0.105, C.shine(), s * 0.23, 0.76, 0.6, [0.85, 1.15, 0.6]), ball(0.035, mat('#ffffff', { emissive: '#ffffff' }), s * 0.23 + 0.03, 0.81, 0.665)]), ring(0.13, 0.024, mat('#2a0c14'), 0, 0.59, 0.655, [0.1, 0, PI + 0.35], 1, PI - 0.7),
    at(mesh(new T.SphereGeometry(0.745, 64, 32, 0, PI * 2, 0, 1.12), cloth), 0, 0.68, -0.02, [-0.2, 0, 0]), at(lathe([[0.7, 0.3], [0.76, 0], [0.84, -0.45]], cloth, { from: 0.8, turn: PI * 2 - 1.6 }), 0, 0.7, -0.03), ring(0.6, 0.05, mat('#120a16', { roughness: 0.6 }), 0, 1.13, -0.1, [PI / 2 - 0.2, 0, 0]), ring(0.54, 0.05, mat('#120a16', { roughness: 0.6 }), 0, 1.22, -0.12, [PI / 2 - 0.2, 0, 0]))
}
/** A night in Diriyah, for the voice room. */
export function night() {
  const sky = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ toneMapped: false, map: paint(1024, 1024, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 1024)
    g.addColorStop(0, '#120a24'), g.addColorStop(0.35, '#2a1440'), g.addColorStop(0.55, '#5c2347'), g.addColorStop(0.66, '#a8503c')
    ctx.fillStyle = g, ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 420; i++) { ctx.fillStyle = `rgba(255,240,220,${0.25 + ((i * 37) % 70) / 100})`; ctx.beginPath(); ctx.arc((i * 263.7) % 1024, (i * 151.3) % 560, 0.5 + ((i * 7) % 10) / 9, 0, 7); ctx.fill() }
  }) }))
  sky.position.set(0, 6, -16)
  const sand = mat('#a8623c', { roughness: 1, clearcoat: 0 })
  const g = group(
    sheet((u, v) => [(u - 0.5) * 34, Math.sin(u * 14 + v * 5) * 0.28 + Math.sin(v * 9 + u * 3) * 0.2 - 0.55, (0.5 - v) * 26], sand, 90, 90),
    at(palace(), 1.1, 0.02, -2.6, [0, -0.35, 0], 2.05), at(tent(), -3.3, -0.35, 0.6, [0, 0.5, 0], 0.85),
    [[-1.4, 3.4, 0.62], [0.2, 4.6, 0.7], [1.7, 3.2, 0.55], [2.6, 5.0, 0.7], [-2.3, 5.2, 0.72], [-0.6, 2.3, 0.42], [3.3, 2.6, 0.45]].map(([x, z, s]) => at(lantern(1.4), x, -0.3, z, [0, x, 0], s)),
  )
  for (const [x, z, p] of [[-1.4, 3.4, 5], [0.2, 4.6, 5], [1.7, 3.2, 5], [2.6, 5, 5], [-2.3, 5.2, 5], [-0.4, 0.8, 14], [3.2, 0.6, 12]]) { const l = new T.PointLight('#ff8a2a', p, 8, 1.9); l.position.set(x, 0.7, z + 0.6); g.add(l) }
  g.add(sky)
  return g
}
/** The wood of the game board. */
export const plank = () => mesh(new T.PlaneGeometry(3.6, 4.24), wood('#7a4522', '#4a230c'))
