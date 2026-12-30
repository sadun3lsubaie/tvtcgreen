import { at, ball, box, C, cone, group, lathe, mat, mesh, paint, plate, pole, ring, sadu, saduMap, sheet, T, tube } from './kit.js'
const PI = Math.PI

export function dallah(material = C.brass()) {
  const dark = C.darkBrass()
  const body = lathe([[0, 0], [0.56, 0], [0.62, 0.06], [0.74, 0.3], [0.7, 0.62], [0.42, 0.98], [0.32, 1.2], [0.36, 1.42], [0.5, 1.62], [0.52, 1.68]], material)
  const lid = lathe([[0.55, 1.68], [0.54, 1.74], [0.4, 1.92], [0.2, 2.06], [0.09, 2.16], [0.07, 2.24], [0.13, 2.32], [0.07, 2.42], [0.035, 2.5], [0.07, 2.57], [0.02, 2.68], [0, 2.8]], material)
  // The long curved beak is the sign of the Arabian coffee pot.
  const beak = new T.Shape()
  beak.moveTo(-0.3, 1.02)
  beak.bezierCurveTo(-0.62, 1.05, -0.95, 1.32, -1.28, 1.86)
  beak.bezierCurveTo(-0.98, 1.72, -0.72, 1.7, -0.44, 1.66)
  beak.lineTo(-0.3, 1.02)
  const handle = tube([[0.45, 1.6, 0], [0.82, 1.68, 0], [1.04, 1.4, 0], [0.98, 0.98, 0], [0.8, 0.62, 0], [0.68, 0.4, 0]], 0.075, material, 0.055)
  const dots = Array.from({ length: 14 }, (_, i) => ball(0.045, dark, Math.sin((i / 14) * PI * 2) * 0.735, 0.44, Math.cos((i / 14) * PI * 2) * 0.735))
  return group(body, lid, plate(beak, 0.13, material, 0.05), handle, dots, ring(0.33, 0.035, dark, 0, 1.2, 0), ring(0.53, 0.035, dark, 0, 1.67, 0), ring(0.6, 0.04, dark, 0, 0.04, 0))
}
export const cup = () => group(
  lathe([[0, 0], [0.16, 0], [0.18, 0.04], [0.25, 0.2], [0.32, 0.42], [0.295, 0.42], [0.22, 0.2], [0, 0.1]], mat('#fffdf6', { roughness: 0.12, clearcoat: 1 })),
  ring(0.307, 0.017, C.brass(), 0, 0.42, 0), ring(0.235, 0.014, C.brass(), 0, 0.17, 0),
  pole(0.28, 0.28, 0.01, mat('#b8782a', { roughness: 0.05, clearcoat: 1 }), 0, 0.35, 0),
)
export function tent() {
  const stripes = paint(512, 512, (ctx) => {
    ctx.fillStyle = '#2b1a24'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 64; i++) (ctx.fillStyle = i % 2 ? '#35212d' : '#22141d'), ctx.fillRect(0, i * 8, 512, 8)
    for (const y of [40, 236, 416]) for (let x = 0; x < 512; x += 64) sadu(ctx, x, y, 1.6)
  }, [2, 1])
  const cloth = mat('#ffffff', { map: stripes, side: T.DoubleSide, roughness: 0.9, clearcoat: 0 })
  const roof = (u) => 1.12 + 0.42 * Math.abs(Math.cos(u * PI * 2)) ** 1.4
  const wood = mat('#8a5a30')
  const cushion = (x) => group(ball(0.3, mat('#ffffff', { map: saduMap(3), roughness: 0.9 }), x, 0.2, 0.35, [1.15, 0.55, 0.7]))
  return group(
    sheet((u, v) => [(u - 0.5) * 3.5, roof(u) * (1 - (Math.abs(v - 0.5) * 2) ** 1.5 * 0.42), (v - 0.5) * 2.3], cloth),
    sheet((u, v) => [(u - 0.5) * 3.46, v * roof(u) * 0.6, -1.1 + v * 0.02], cloth),
    [1, -1].map((s) => sheet((u, v) => [s * (1.72 + (1 - v) * 0.12), v * roof(0) * (1 - (Math.abs(u - 0.5) * 2) ** 1.5 * 0.42), (u - 0.5) * 2.25], cloth)),
    [-1.6, 0, 1.6].map((x) => pole(0.04, 0.04, x ? 0.95 : 0.98, wood, x, 0.46, 1.1)), [-1.6, 1.6].map((x) => tube([[x, 0.92, 1.12], [x * 1.18, 0.45, 1.5], [x * 1.3, 0, 1.75]], 0.016, mat('#e9d8b4'))),
    box(3.3, 0.05, 1.9, mat('#ffffff', { map: paint(512, 256, (ctx) => { ctx.fillStyle = '#7a3fa0'; ctx.fillRect(0, 0, 512, 256); for (let x = 0; x < 512; x += 64) sadu(ctx, x, 0, 1.6), sadu(ctx, x, 192, 1.6) }), roughness: 0.95 }), 0, 0, 0.1),
    cushion(-1.1), cushion(1.1), at(dallah(), 0.05, 0.03, 0.35, [0, 0.4, 0], 0.27), at(cup(), 0.4, 0.03, 0.6, [0, 0, 0], 0.4),
    pole(0.09, 0.09, 0.16, mat('#ffd58a', { emissive: '#ffae3d', emissiveIntensity: 2.2 }), 0, 1.02, 0.75), cone(0.13, 0.12, C.brass(), 0, 1.16, 0.75),
  )
}

export function palace() {
  const mud = mat('#d59a62', { roughness: 0.95, clearcoat: 0 })
  const light = mat('#fff0d8', { roughness: 0.9, clearcoat: 0 })
  const dark = mat('#4a2817', { roughness: 0.9 })
  const crest = (x, y, z, turn = 0, s = 1) => group(at(group(box(0.17, 0.09, 0.1, light, 0, 0.045, 0), box(0.115, 0.09, 0.1, light, 0, 0.135, 0), box(0.055, 0.09, 0.1, light, 0, 0.225, 0)), x, y, z, [0, turn, 0], s))
  const vent = (x, y, z, turn = 0) => at(cone(0.075, 0.13, dark, 0, 0, 0, [0, 0, 0], [1, 1, 0.4], 3), x, y, z, [0, turn, 0])
  const tower = (x, z, tall, r) => at(group(
    pole(r * 0.8, r, tall, mud, 0, tall / 2, 0), pole(r * 0.86, r * 0.83, 0.07, light, 0, tall, 0), ring(r * 0.86, 0.022, light, 0, tall * 0.78, 0),
    Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * PI * 2; return crest(Math.sin(a) * r * 0.76, tall + 0.03, Math.cos(a) * r * 0.76, a) }),
    [-0.9, 0, 0.9].map((a) => [vent(Math.sin(a) * r * 0.86, tall * 0.88, Math.cos(a) * r * 0.86, a), vent(Math.sin(a) * r * 0.92, tall * 0.55, Math.cos(a) * r * 0.92, a)]),
  ), x, 0, z)
  const wall = (w, h, x, z, turn) => at(group(box(w, h, 0.22, mud, 0, h / 2, 0), box(w, 0.06, 0.27, light, 0, h, 0), Array.from({ length: Math.round(w / 0.24) }, (_, i, n = Math.round(w / 0.24)) => crest((i - (n - 1) / 2) * 0.24, h + 0.02, 0))), x, 0, z, [0, turn, 0])
  const door = paint(256, 384, (ctx) => {
    ctx.fillStyle = '#7a4320'; ctx.fillRect(0, 0, 256, 384)
    for (let y = 0; y < 5; y++) { ctx.fillStyle = ['#1d6f55', '#a02038', '#e2b769'][y % 3]; ctx.fillRect(14, 16 + y * 74, 228, 56); ctx.fillStyle = '#fff0d8'; for (let x = 0; x < 4; x++) { ctx.beginPath(); ctx.moveTo(20 + x * 56, 66 + y * 74); ctx.lineTo(48 + x * 56, 24 + y * 74); ctx.lineTo(76 + x * 56, 66 + y * 74); ctx.fill() } }
    ctx.fillStyle = '#3a1d0e'; ctx.fillRect(124, 0, 8, 384)
  })
  const palm = (x, z, s) => at(group(
    tube([[0, 0, 0], [0.05, 0.6, 0], [0, 1.25, 0]], 0.085, mat('#8a5d38', { roughness: 1 }), 0.055),
    Array.from({ length: 11 }, (_, i) => { const a = i * 0.571; return at(sheet((u, v) => { const d = v * 0.75; return [(u - 0.5) * 0.22 * Math.sin(Math.min(1, v * 1.5 + 0.1) * PI * 0.72), 0.22 * Math.sin(v * 2.6) - d * d * 0.55 - Math.abs(u - 0.5) * 0.12, d] }, C.leaf(), 8, 16), 0, 1.25, 0, [i % 2 ? -0.35 : 0, a, 0]) }),
    [0, 1, 2].map((i) => ball(0.07, mat('#c8641c'), Math.sin(i * 2) * 0.1, 1.15, Math.cos(i * 2) * 0.1 + 0.05, [1, 1.4, 1])),
  ), x, 0, z, [0, 0, 0], s)
  return group(
    pole(2.0, 2.08, 0.1, mat('#c98d58', { roughness: 1 }), 0, -0.05, 0),
    wall(2, 0.95, 0, 0.95, 0), wall(1.9, 0.95, -1, 0, PI / 2), wall(1.9, 0.95, 1, 0, PI / 2), tower(-1, 0.95, 1.5, 0.36), tower(1, 0.95, 1.5, 0.36), tower(-1, -0.9, 1.5, 0.34), tower(1, -0.9, 1.5, 0.34),
    at(group(box(0.95, 2, 0.95, mud, 0, 1, 0), box(1.02, 0.07, 1.02, light, 0, 2, 0), [0, 1, 2, 3].map((i) => at(group([-0.36, -0.12, 0.12, 0.36].map((x) => crest(x, 2.03, 0.45)), [-0.25, 0, 0.25].map((x) => [vent(x, 1.75, 0.48), vent(x, 1.45, 0.48)])), 0, 0, 0, [0, (i * PI) / 2, 0]))), 0, 0, -0.25),
    box(0.52, 0.72, 0.06, mat('#fff0d8'), 0, 0.36, 1.06), box(0.42, 0.64, 0.05, mat('#ffffff', { map: door, roughness: 0.6 }), 0, 0.33, 1.09), [-0.55, 0.55].map((x) => vent(x, 0.68, 1.07)),
    palm(-1.45, 1.35, 0.85), palm(1.55, 1.25, 0.7),
  )
}

export const icon = () => at(dallah(), 0, 0, 0, [0, 0.3, 0])
