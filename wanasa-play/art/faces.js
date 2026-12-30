import { at, ball, C, cone, group, lathe, mat, mesh, paint, plate, ring, saduMap, shemagh, T, tube } from './kit.js'
const PI = Math.PI
const skin = (color) => mat(color, { roughness: 0.55, sheen: 0.6, sheenColor: '#ffb28a' })

const eyes = ({ x = 0.3, y = 0.06, z = 0.86, r = 0.125, lash = false, lid } = {}) =>
  [1, -1].map((s) => [
    ball(r, C.shine(), s * x, y, z, [0.85, 1.15, 0.6], [0, s * 0.3, 0]),
    ball(r * 0.32, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }), s * x + r * 0.32, y + r * 0.45, z + r * 0.56), ball(r * 0.16, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), s * x - r * 0.3, y - r * 0.35, z + r * 0.56),
    lash && [0, 1, 2].map((i) => tube([[s * (x + r * 0.55), y + r * (0.95 - i * 0.35), z + 0.02], [s * (x + r * 1.35), y + r * (1.35 - i * 0.4), z + 0.03]], 0.017, C.ink(), 0.006)),
    lid && ball(r * 1.18, lid, s * x, y + r * 0.42, z - 0.045, [1, 0.95, 0.6], [0, s * 0.3, 0]),
  ])
const cheeks = (color, x = 0.5, y = -0.2, z = 0.74) => [1, -1].map((s) => ball(0.14, mat(color, { roughness: 0.9, transparent: true, opacity: 0.75, clearcoat: 0 }), s * x, y, z, [1, 0.65, 0.35], [0, s * 0.55, 0]))
const smile = (y = -0.26, z = 0.935, w = 0.17, material = mat('#7a2230')) => ring(w, 0.025, material, 0, y + 0.08, z, [0.18, 0, PI + 0.35], 1, PI - 0.7)
const brows = (material, y = 0.31, tilt = 0.1) => [1, -1].map((s) => tube([[s * 0.19, y + 0.03, 0.915], [s * 0.31, y + 0.075, 0.875], [s * 0.45, y - tilt * 0.3, 0.8]], 0.034, material, 0.02))
const head = (tone) => group(ball(0.95, skin(tone), 0, 0, 0, [0.97, 1, 0.96]), ball(0.085, skin(tone), 0, -0.07, 0.95, [1, 0.85, 0.8]))
const thobe = (material, extra) => group(ball(1, material, 0, -1.62, -0.05, [1.12, 0.85, 0.72]), extra)
/** A cloth around the whole head, open at the face. `open` is the size of the opening. */
const wrap = (material, open, r = 1.05, s = [1.02, 1.05, 1.02]) => at(mesh(new T.SphereGeometry(r, 96, 64, 0, PI * 2, open, PI - open), material), 0, 0.04, -0.02, [PI / 2, 0, 0], [s[0], s[2], s[1]])

function man({ tone, cloth, beard, collar = C.white(), brow = C.ink() }) {
  const fabric = mat('#ffffff', { map: cloth, roughness: 0.85, clearcoat: 0, side: T.DoubleSide })
  const side = lathe([[1.02, 0.42], [1.09, -0.1], [1.14, -0.8], [1.22, -1.35], [1.3, -1.62]], fabric, { from: 0.72, turn: PI * 2 - 1.44 })
  const top = mesh(new T.SphereGeometry(1.06, 96, 48, 0, PI * 2, 0, 1.24), fabric)
  const band = mat('#120a16', { roughness: 0.65 })
  const beardMat = mat('#2a1712', { roughness: 0.85, clearcoat: 0 })
  return group(
    head(tone), eyes(), brows(brow), cheeks('#ff8f78'), smile(),
    beard && [at(mesh(new T.SphereGeometry(0.965, 64, 48, 0.55, PI - 1.1, 1.93, 0.72), beardMat), 0, 0, 0, [0, 0, 0]), tube([[-0.26, -0.13, 0.93], [-0.1, -0.1, 0.985], [0, -0.125, 0.99], [0.1, -0.1, 0.985], [0.26, -0.13, 0.93]], 0.04, beardMat)],
    at(top, 0, 0.0, -0.02, [-0.12, 0, 0]), at(side, 0, 0.12, -0.02),
    ring(0.93, 0.065, band, 0, 0.53, -0.07, [PI / 2 - 0.12, 0, 0]), ring(0.86, 0.065, band, 0, 0.65, -0.08, [PI / 2 - 0.12, 0, 0]),
    thobe(collar, [ring(0.36, 0.06, collar, 0, -0.98, 0.18, [PI / 2 - 0.35, 0, 0]), [0, 1].map((i) => ball(0.045, C.brass(), 0, -1.2 - i * 0.2, 0.66 + i * 0.01))]),
  )
}
export const sultan = () => man({ tone: '#d99b6c', cloth: shemagh(), beard: true })
export const saif = () => man({ tone: '#a86a42', cloth: paint(8, 8, (ctx) => { ctx.fillStyle = '#fffaf2'; ctx.fillRect(0, 0, 8, 8) }), collar: mat('#5a3a22', { roughness: 0.8 }) })

function woman({ tone, color, sheen, band }) {
  const cloth = mat(color, { roughness: 0.7, sheen: 1, sheenColor: sheen, sheenRoughness: 0.4, clearcoat: 0, side: T.DoubleSide })
  return group(
    head(tone), eyes({ lash: true, r: 0.135 }), brows(mat('#3a2018'), 0.33, 0.05), cheeks('#ff7f8c'), smile(-0.27, 0.93, 0.13, mat('#c22c4c')),
    wrap(cloth, 0.93), ring(0.845, 0.055, cloth, 0, 0.04, 0.63, [0, 0, 0], [1.02, 1.05, 1]), band && ring(0.835, 0.024, C.brass(), 0, 0.045, 0.685, [0, 0, 0], [1.02, 1.05, 1]),
    lathe([[0.62, -0.72], [0.8, -0.92], [0.98, -1.15], [1.12, -1.5], [1.14, -1.8]], cloth), tube([[-0.72, -0.62, 0.52], [-0.2, -1.05, 0.88], [0.45, -1.18, 0.86], [0.95, -1.5, 0.5]], 0.12, cloth, 0.05), tube([[0.72, -0.62, 0.52], [0.25, -0.98, 0.84], [-0.4, -1.24, 0.88]], 0.1, cloth, 0.05),
    band && at(mesh(new T.OctahedronGeometry(0.1), C.brass()), 0, 0.96, 0.75, [0.3, 0, 0], [0.8, 1.2, 0.5]),
  )
}
export const reem = () => woman({ tone: '#e8b08a', color: '#9a68d0', sheen: '#e6ccff', band: true })
export const noura = () => woman({ tone: '#c98a5e', color: '#1f7d62', sheen: '#a8f0d0' })

export function camel() {
  const fur = mat('#dba868', { roughness: 0.85, sheen: 1, sheenColor: '#ffe0b0' })
  const pale = mat('#f2cf9d', { roughness: 0.9 })
  const strap = mat('#ffffff', { map: saduMap(12), roughness: 0.8 })
  return group(
    ball(0.8, fur, 0, 0.28, -0.05, [0.98, 0.95, 0.95]), ball(0.62, pale, 0, -0.36, 0.38, [1.0, 0.82, 1]), eyes({ x: 0.42, y: 0.34, z: 0.6, r: 0.15, lash: true, lid: fur }),
    [1, -1].map((s) => [ball(0.065, C.ink(), s * 0.19, -0.18, 0.955, [1.4, 0.6, 0.5], [0, 0, s * 0.5]), ball(0.26, fur, s * 0.78, 0.78, -0.12, [0.6, 1.15, 0.4], [0, 0, -s * 0.75]), ball(0.17, mat('#e89a86'), s * 0.79, 0.78, -0.02, [0.55, 1.15, 0.3], [0, 0, -s * 0.75])]),
    [-0.22, 0, 0.22].map((x) => ball(0.22, mat('#a8713a', { roughness: 1 }), x, 1.0, 0.02, [0.9, 0.95, 0.9])), smile(-0.52, 0.97, 0.2, mat('#7a4a28')), cheeks('#ff9f7a', 0.56, -0.05, 0.62),
    at(ring(0.645, 0.06, strap, 0, 0, 0, [0, 0, 0], [1, 0.86, 1.2]), 0, -0.3, 0.3, [0.12, 0, 0]), [1, -1].map((s) => [ball(0.09, C.brass(), s * 0.64, -0.28, 0.33), tube([[s * 0.66, -0.25, 0.3], [s * 0.8, 0.2, 0.08], [s * 0.74, 0.62, -0.1]], 0.045, mat('#a02038')), ball(0.09, mat('#a02038'), s * 0.68, -0.52, 0.36, [1, 1.6, 1])]),
    lathe([[0.5, -0.5], [0.52, -1.1], [0.66, -1.6], [0.9, -2.1]], fur), at(ring(0.6, 0.11, strap, 0, 0, 0), 0, -1.25, 0),
  )
}
export function hawk() {
  const brown = mat('#7a5236', { roughness: 0.75 })
  const cream = mat('#fff0da', { roughness: 0.8 })
  return group(
    ball(0.95, brown, 0, 0, 0), ball(0.8, cream, 0, -0.3, 0.25, [0.95, 0.85, 0.95]),
    [1, -1].map((s) => [ball(0.29, mat('#ffcf4d', { roughness: 0.3 }), s * 0.37, 0.14, 0.7, [1, 1, 0.55], [0, s * 0.42, 0]), ball(0.21, C.shine(), s * 0.385, 0.14, 0.8, [1, 1, 0.55], [0, s * 0.42, 0]), ball(0.06, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }), s * 0.385 + 0.07, 0.23, 0.91), tube([[s * 0.1, 0.27, 0.93], [s * 0.4, 0.42, 0.86], [s * 0.72, 0.38, 0.6]], 0.075, mat('#3e2619'), 0.03), tube([[s * 0.4, -0.12, 0.88], [s * 0.45, -0.35, 0.85], [s * 0.38, -0.55, 0.78]], 0.09, mat('#4a2d1d'), 0.03)]),
    ball(0.17, mat('#ffc93c', { roughness: 0.3 }), 0, -0.02, 0.98, [1.1, 0.8, 0.7]), at(cone(0.15, 0.42, mat('#4a4450', { roughness: 0.15, clearcoat: 1 }), 0, 0, 0), 0, -0.17, 1.12, [2.75, 0, 0], [1, 1, 0.9]),
    [-0.3, 0, 0.3].map((a) => ball(0.13, brown, a * 0.5, 0.97 - Math.abs(a) * 0.2, -0.05, [0.6, 1.9, 0.6], [-0.4, 0, -a])), ball(1, brown, 0, -1.6, -0.1, [1, 0.95, 0.75]), ball(0.8, cream, 0, -1.5, 0.18, [0.8, 0.95, 0.7]),
    [[-0.3, -1.05], [0, -1.1], [0.3, -1.05], [-0.15, -1.3], [0.17, -1.3]].map(([x, y]) => ball(0.05, mat('#7a5236'), x, y, 0.72, [0.9, 1.5, 0.5])),
  )
}
export function cat() {
  const fur = mat('#f0c48a', { roughness: 0.85, sheen: 1, sheenColor: '#fff0d0' })
  const pale = mat('#fff3e0', { roughness: 0.9 })
  const mark = mat('#a8693a', { roughness: 0.9 })
  return group(
    ball(0.95, fur, 0, 0, 0, [1.06, 0.92, 0.92]), eyes({ x: 0.38, y: 0.08, z: 0.78, r: 0.165 }), [1, -1].map((s) => [ball(0.24, pale, s * 0.16, -0.27, 0.79, [1, 0.8, 0.7]),
      cone(0.42, 0.68, fur, s * 0.66, 0.84, -0.05, [-0.05, 0, -s * 0.42], [1, 1, 0.5]), cone(0.26, 0.46, mat('#f09a8c'), s * 0.655, 0.8, 0.12, [-0.05, 0, -s * 0.42], [1, 1, 0.3]),
      [0, 1].map((i) => tube([[s * 0.72, -0.08 - i * 0.16, 0.66], [s * 0.93, -0.06 - i * 0.2, 0.42]], 0.045, mark, 0.015)), [0, 1].map((i) => tube([[s * 0.34, -0.24 - i * 0.09, 0.95], [s * 0.75, -0.2 - i * 0.16, 0.98]], 0.012, pale, 0.004))]),
    ball(0.075, mat('#c4506a', { roughness: 0.2 }), 0, -0.15, 0.98, [1.3, 0.85, 0.7]), [1, -1].map((s) => ring(0.085, 0.02, mat('#7a3a2a'), s * 0.085, -0.27, 0.975, [0, 0, PI], 1, PI)), [-0.17, 0, 0.17].map((x) => tube([[x, 0.42, 0.83], [x * 0.9, 0.68, 0.6]], 0.05, mark, 0.025)),
    ball(0.9, fur, 0, -1.55, -0.1, [0.95, 0.95, 0.75]), at(ring(0.55, 0.1, mat('#ffffff', { map: saduMap(11), roughness: 0.8 }), 0, 0, 0), 0, -0.88, 0.05, [0.12, 0, 0]), ball(0.14, C.brass(), 0, -1.02, 0.62), ball(0.6, pale, 0, -1.6, 0.35, [0.8, 1, 0.6]),
  )
}
export function oryx() {
  const white = mat('#fff9f0', { roughness: 0.8, sheen: 1, sheenColor: '#ffffff' })
  const dark = mat('#4a2c22', { roughness: 0.8 })
  const horn = mat('#2c2028', { roughness: 0.35, clearcoat: 0.7 })
  return group(
    ball(0.78, white, 0, 0.15, 0, [0.95, 1, 0.92]), ball(0.5, white, 0, -0.42, 0.4, [0.92, 0.9, 1]), ball(0.4, dark, 0, -0.42, 0.62, [0.75, 0.55, 0.72]), ball(0.3, dark, 0, 0.42, 0.56, [0.75, 1, 0.5], [-0.45, 0, 0]),
    eyes({ x: 0.4, y: 0.16, z: 0.6, r: 0.145, lash: true }), ball(0.1, C.shine(), 0, -0.36, 0.92, [1.5, 0.75, 0.6]), smile(-0.6, 0.86, 0.13, mat('#1f1216')), cheeks('#ffa59a', 0.55, -0.1, 0.5),
    [1, -1].map((s) => [ball(0.27, white, s * 0.86, 0.42, -0.12, [1.25, 0.6, 0.4], [0, 0, s * 0.3]), ball(0.17, mat('#f2a898'), s * 0.88, 0.42, -0.03, [1.2, 0.5, 0.3], [0, 0, s * 0.3]), tube([[s * 0.24, 0.78, -0.02], [s * 0.36, 1.25, -0.12], [s * 0.42, 1.72, -0.3]], 0.1, horn, 0.015), [0, 1, 2, 3].map((i) => ring(0.1 - i * 0.011, 0.016, mat('#6a5866'), s * (0.265 + i * 0.03), 0.88 + i * 0.12, -0.035 - i * 0.025, [PI / 2, s * 0.2, 0]))]),
    lathe([[0.46, -0.5], [0.52, -1.0], [0.7, -1.5], [0.95, -2]], white), at(ring(0.56, 0.1, mat('#ffffff', { map: saduMap(11), roughness: 0.8 }), 0, 0, 0), 0, -1.12, 0),
  )
}
