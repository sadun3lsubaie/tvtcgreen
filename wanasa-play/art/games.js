import { at, ball, box, C, group, lathe, mat, mesh, paint, plate, pole, ring, saduMap, sheet, T, tube } from './kit.js'
import { palace, tent } from './objects.js'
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
export function lantern(lit = 1) {
  const brass = C.brass()
  const light = mat('#ffce7a', { emissive: '#ff9d2e', emissiveIntensity: 1.6 * lit, roughness: 0.4 })
  return group(
    pole(0.42, 0.48, 0.1, brass, 0, 0.05, 0, [0, 0, 0], 8), pole(0.3, 0.3, 0.75, light, 0, 0.5, 0, [0, 0, 0], 8),
    spin(8, (a) => [pole(0.028, 0.028, 0.8, brass, Math.sin(a) * 0.36, 0.5, Math.cos(a) * 0.36), at(plate(star(0.12), 0.02, brass, 0.008), Math.sin(a + PI / 8) * 0.34, 0.5, Math.cos(a + PI / 8) * 0.34, [0, a + PI / 8, 0]), ring(0.09, 0.014, brass, Math.sin(a + PI / 8) * 0.335, 0.76, Math.cos(a + PI / 8) * 0.335, [0, a + PI / 8, 0]), ring(0.09, 0.014, brass, Math.sin(a + PI / 8) * 0.335, 0.24, Math.cos(a + PI / 8) * 0.335, [0, a + PI / 8, 0])]),
    pole(0.44, 0.42, 0.07, brass, 0, 0.92, 0, [0, 0, 0], 8), at(lathe([[0.4, 0], [0.43, 0.14], [0.3, 0.32], [0.1, 0.46], [0.05, 0.56], [0.09, 0.62], [0, 0.72]], brass), 0, 0.95, 0), ring(0.1, 0.02, brass, 0, 1.76, 0, [0, 0, 0]),
  )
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
