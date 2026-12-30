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
export function dates() {
  const spots = [[0, 0.1, 0], [0.26, 0.1, 0.08], [-0.26, 0.1, 0.05], [0.1, 0.1, 0.28], [-0.14, 0.1, 0.3], [0.05, 0.28, 0.12], [-0.12, 0.27, 0.16], [0.2, 0.26, 0.2]]
  return group(
    lathe([[0, 0], [0.42, 0], [0.58, 0.1], [0.55, 0.11], [0.4, 0.03], [0, 0.03]], C.brass()),
    spots.map(([x, y, z], i) => ball(0.12, mat(i % 3 ? '#5a2410' : '#8a3d14', { roughness: 0.16, clearcoat: 1 }), x, y, z, [0.85, 0.85, 1.5], [0.2, i * 1.9, 0])),
  )
}
export const datesCoffee = () => group(at(dallah(), -0.15, 0, -0.2, [0, 0.35, 0]), at(cup(), 0.95, 0, 0.55, [0, 0, 0], 1.15), at(dates(), -0.45, 0, 1.0, [0, 0, 0], 0.95))

export function rose() {
  const petals = []
  // [petals, radius, height, how far the edge opens, angle of one petal]
  const rings = [[2, 0.1, 0.62, 0.02, 3.4], [3, 0.19, 0.66, 0.06, 2.5], [3, 0.3, 0.66, 0.13, 2.4], [4, 0.42, 0.62, 0.22, 2.0], [5, 0.55, 0.54, 0.34, 1.7], [5, 0.68, 0.42, 0.5, 1.65]]
  rings.forEach(([count, radius, tall, open, wide], r) => {
    const map = paint(8, 256, (ctx) => {
      const shade = ctx.createLinearGradient(0, 0, 0, 256)
      shade.addColorStop(0, ['#f06a94', '#f47ba0', '#f78cac', '#fa9db8', '#fcaec4', '#ffbfd0'][r]), shade.addColorStop(0.35, '#e8507f'), shade.addColorStop(1, '#a81f4e')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, 8, 256)
    })
    for (let i = 0; i < count; i++) {
      const petal = sheet((u, v) => {
        const side = (u - 0.5) * 2
        const a = side * wide * 0.5 * Math.min(1, 0.45 + v)
        const top = tall * (1 - 0.3 * Math.abs(side) ** 2.6)
        const curl = Math.max(0, v - 0.72) / 0.28
        const out = radius * (0.35 + 0.65 * Math.sin(Math.min(1, v * 1.5) * PI * 0.5)) + open * v * v * 0.5 + curl ** 2 * (0.05 + open * 0.2) + side * 0.035
        return [Math.sin(a) * out, top * v - curl ** 2 * 0.09, Math.cos(a) * out]
      }, mat('#ffffff', { map, side: T.DoubleSide, roughness: 0.55, sheen: 1, sheenColor: '#ffd0de', clearcoat: 0.1 }), 30, 36)
      petals.push(at(petal, 0, 0, 0, [0, (i / count) * PI * 2 + r * 1.1, 0]))
    }
  })
  const leaf = (x, y, turn) => {
    const s = new T.Shape()
    s.moveTo(0, 0), s.quadraticCurveTo(0.34, 0.3, 0, 0.95), s.quadraticCurveTo(-0.34, 0.3, 0, 0)
    return at(plate(s, 0.02, C.leaf(), 0.02), x, y, 0, turn)
  }
  return group(
    at(group(petals), 0, 1.25, 0, [0.5, 0, 0.12], 1.35),
    tube([[0.05, 1.32, 0], [0.02, 0.7, 0.03], [-0.06, 0, 0], [-0.02, -0.7, 0]], 0.06, C.leaf(), 0.045),
    leaf(0, 0.35, [0.3, 0.3, -1]), leaf(-0.03, 0.05, [0.3, -0.3, 1.05]),
    Array.from({ length: 5 }, (_, i) => cone(0.09, 0.5, C.leaf(), Math.sin(i * 1.257) * 0.2, 1.2, Math.cos(i * 1.257) * 0.2, [Math.cos(i * 1.257) * 1.9, 0, -Math.sin(i * 1.257) * 1.9])),
  )
}

export function censer() {
  const wood = mat('#6b2f22', { roughness: 0.3, clearcoat: 1 })
  const brass = C.brass()
  const flat = (points, material) => at(lathe(points, material, { smooth: false, sides: 4 }), 0, 0, 0, [0, PI / 4, 0])
  wood.flatShading = brass.flatShading = true
  const studs = []
  for (let side = 0; side < 4; side++) {
    const g = new T.Group()
    for (let i = -2; i <= 2; i++) g.add(ball(0.035, C.brass(), i * 0.15, 1.47, 0.575 - 0))
    g.add(at(mesh(new T.OctahedronGeometry(0.15), C.brass()), 0, 0.3, 0.45, [-0.42, 0, 0], [0.8, 1.1, 0.3]))
    g.add(cone(0.17, 0.42, C.brass(), -0.56, 1.86, 0.56, [0, PI / 4, 0], 1, 4))
    g.rotation.y = (side * PI) / 2
    studs.push(g)
  }
  const smoke = (x, tall, w) => tube([[x, 1.75, 0], [x + 0.18, 2.1, 0], [x - 0.16, 2.5, 0.05], [x + 0.2, 2.95, 0], [x + 0.02, 1.75 + tall, 0]], w, mat('#efe2ff', { transparent: true, opacity: 0.4, roughness: 1, clearcoat: 0, emissive: '#cbb2e8', emissiveIntensity: 0.35, depthWrite: false }), 0.015)
  return group(
    flat([[0, 0], [0.85, 0], [0.85, 0.12], [0.3, 0.85], [0.3, 0.95]], wood), flat([[0.31, 0.84], [0.42, 0.9], [0.42, 1], [0.31, 1.06]], brass),
    flat([[0.3, 1.02], [0.82, 1.36], [0.82, 1.62], [0.72, 1.62], [0.66, 1.42], [0, 1.4]], wood), flat([[0.8, 1.6], [0.87, 1.6], [0.87, 1.68], [0.7, 1.68], [0.7, 1.6]], brass), flat([[0.86, 0], [0.92, 0], [0.92, 0.1], [0.86, 0.1]], brass),
    studs,
    Array.from({ length: 16 }, (_, i) => ball(0.12, mat(i % 2 ? '#ff7b1c' : '#3a1a14', { emissive: i % 2 ? '#ff4a00' : '#401000', emissiveIntensity: 0.9, roughness: 0.9 }), ((i * 7) % 5) * 0.17 - 0.34, 1.52 + (i % 3) * 0.04, ((i * 3) % 5) * 0.17 - 0.34, [1, 0.8, 1])),
    smoke(-0.18, 1.7, 0.1), smoke(0.2, 1.35, 0.07),
  )
}

const feathers = (base, mark) => paint(256, 256, (ctx) => {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = mark
  for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) {
    ctx.beginPath()
    ctx.ellipse(x * 32 + (y % 2) * 16, y * 32 + 16, 4.5, 9, 0, 0, 7)
    ctx.fill()
  }
}, [3, 2])
export function falcon() {
  const brown = mat('#6d4a34', { map: feathers('#ffffff', '#a98468'), roughness: 0.6 })
  const cream = mat('#ffffff', { map: feathers('#fff1dc', '#8a5a3a'), roughness: 0.7 })
  const hood = mat('#a3182f', { roughness: 0.3, clearcoat: 0.8 })
  const wing = (s) => group(
    ball(0.5, brown, s * 0.5, 1.2, -0.08, [0.42, 1.35, 0.8], [0.12, 0, s * 0.12]),
    [0, 1, 2].map((i) => ball(0.3, mat(['#523626', '#432b1f', '#35211a'][i]), s * (0.46 - i * 0.07), 0.78 - i * 0.2, -0.26 - i * 0.06, [0.32, 1.7, 0.45], [0.18, 0, s * 0.1])),
  )
  return group(
    ball(0.62, cream, 0, 1.18, 0.06, [0.92, 1.25, 0.86], [-0.08, 0, 0]), wing(1), wing(-1), ball(0.44, brown, 0, 1.98, 0.02),
    ball(0.462, hood, 0, 2.03, 0.0, [1, 0.96, 1]), ring(0.43, 0.035, C.brass(), 0, 1.86, 0.02),
    [1, -1].map((s) => [ball(0.17, mat('#1f7a55', { roughness: 0.3, clearcoat: 1 }), s * 0.3, 2.06, 0.27, [0.8, 1, 0.6]), ring(0.14, 0.02, C.brass(), s * 0.335, 2.07, 0.335, [0, s * 0.75, 0])]),
    cone(0.13, 0.32, mat('#3a3440', { roughness: 0.15, clearcoat: 1 }), 0, 1.88, 0.52, [2.1, 0, 0], [1, 1, 0.9]), ball(0.1, mat('#f0b93c'), 0, 1.95, 0.42, [1.1, 0.8, 0.8]),
    pole(0.05, 0.08, 0.14, C.brass(), 0, 2.5, 0), [-0.5, 0, 0.5].map((a) => ball(0.09, mat(a ? '#e2b769' : '#f5ead6'), a * 0.26, 2.72 - Math.abs(a) * 0.12, 0, [0.6, 2, 0.6], [0, 0, -a])),
    [1, -1].map((s) => [pole(0.09, 0.07, 0.3, mat('#e6ae3a'), s * 0.22, 0.42, 0.1), [-0.09, 0, 0.09].map((d) => ball(0.07, mat('#e6ae3a'), s * 0.22 + d, 0.27, 0.27, [0.7, 0.8, 1.7]))]),
    pole(0.5, 0.44, 0.2, mat('#1c6b4c', { roughness: 0.85 }), 0, 0.13, 0), ring(0.5, 0.05, C.brass(), 0, 0.2, 0), ring(0.45, 0.04, C.brass(), 0, 0.04, 0),
    lathe([[0.4, 0.03], [0.1, -0.15], [0.07, -0.4], [0.13, -0.5], [0.06, -0.62], [0.08, -0.8], [0.45, -0.95], [0.48, -1]], C.brass()),
  )
}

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

export function coin() {
  const s = new T.Shape()
  for (let i = 0; i <= 16; i++) { const a = (i * PI) / 8, r = i % 2 ? 0.413 : 0.54; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r) }
  const gold = mat('#ffbe35', { metalness: 0.55, roughness: 0.3, clearcoat: 1, emissive: '#c27a00', emissiveIntensity: 0.25 })
  return at(group(at(lathe([[0, -0.1], [0.86, -0.1], [0.96, -0.13], [1, -0.06], [1, 0.06], [0.96, 0.13], [0.86, 0.1], [0.84, 0.05], [0, 0.05]], gold, { smooth: false }), 0, 0, 0, [PI / 2, 0, 0]), at(plate(s, 0.1, gold, 0.03), 0, 0, 0.07), ball(0.2, mat('#7a3fa0', { roughness: 0.08, clearcoat: 1 }), 0, 0, 0.14, [1, 1, 0.6])), 0, 0, 0, [-0.1, 0.42, 0.06])
}
export function gem() {
  const g = lathe([[0, 0.42], [0.5, 0.42], [0.88, 0.1], [0, -0.85]], mat('#8f9dff', { roughness: 0.02, metalness: 0.15, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, emissive: '#4b2ad0', emissiveIntensity: 0.45, flatShading: true }), { smooth: false, sides: 8 })
  return at(g, 0, 0.12, 0, [0.38, 0.2, 0.1])
}

export function card(name, sign, color) {
  const s = new T.Shape()
  const [w, h, r] = [0.5, 0.72, 0.09]
  s.moveTo(-w + r, -h), s.lineTo(w - r, -h), s.quadraticCurveTo(w, -h, w, -h + r), s.lineTo(w, h - r), s.quadraticCurveTo(w, h, w - r, h), s.lineTo(-w + r, h), s.quadraticCurveTo(-w, h, -w, h - r), s.lineTo(-w, -h + r), s.quadraticCurveTo(-w, -h, -w + r, -h)
  const face = paint(256, 368, (ctx) => {
    ctx.fillStyle = '#fff8ea'; ctx.fillRect(0, 0, 256, 368)
    ctx.strokeStyle = '#e2b769'; ctx.lineWidth = 6; ctx.strokeRect(16, 16, 224, 336)
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.font = 'bold 150px serif'; ctx.fillText(name, 128, 170); ctx.font = '130px serif'; ctx.fillText(sign, 128, 312)
  })
  const front = mesh(new T.PlaneGeometry(0.97, 1.4), mat('#ffffff', { map: face, roughness: 0.35 }))
  front.position.z = 0.03
  return group(plate(s, 0.03, mat('#fff8ea'), 0.008), front)
}
export const icon = () => at(dallah(), 0, 0, 0, [0, 0.3, 0])
