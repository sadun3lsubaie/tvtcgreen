import * as T from 'three'
export { T }

const PI = Math.PI
export const mat = (color, more = {}) =>
  new T.MeshPhysicalMaterial({ color, roughness: 0.55, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45, ...more })
export const C = {
  brass: () => mat('#f0b84e', { metalness: 0.92, roughness: 0.25, clearcoat: 0.7, emissive: '#8a5200', emissiveIntensity: 0.4 }),
  darkBrass: () => mat('#9c6a24', { metalness: 1, roughness: 0.38 }),
  ink: () => mat('#1a1020', { roughness: 0.4 }),
  shine: () => mat('#130a18', { roughness: 0.06, clearcoat: 1 }),
  white: () => mat('#fffaf0', { roughness: 0.6 }),
  lavender: () => mat('#8a5cc0', { roughness: 0.75, sheen: 1, sheenColor: '#d9b8ff', sheenRoughness: 0.5 }),
  red: () => mat('#a81f35', { roughness: 0.7 }),
  leaf: () => mat('#2f8a5b', { roughness: 0.6, side: T.DoubleSide }),
}
export function group(...parts) {
  const g = new T.Group()
  g.add(...parts.flat(9).filter(Boolean))
  return g
}
export function at(mesh, x = 0, y = 0, z = 0, r = [0, 0, 0], s = 1) {
  mesh.position.set(x, y, z)
  mesh.rotation.set(...r)
  Array.isArray(s) ? mesh.scale.set(...s) : mesh.scale.setScalar(s)
  return mesh
}
export const mesh = (geometry, material) => {
  const m = new T.Mesh(geometry, material)
  m.castShadow = m.receiveShadow = true
  return m
}
export const ball = (r, material, x, y, z, s = 1, turn = [0, 0, 0]) => at(mesh(new T.SphereGeometry(r, 64, 48), material), x, y, z, turn, s)
export const ring = (r, t, material, x, y, z, turn = [PI / 2, 0, 0], s = 1, arc = PI * 2) => at(mesh(new T.TorusGeometry(r, t, 24, 96, arc), material), x, y, z, turn, s)
export const cone = (r, h, material, x, y, z, turn = [0, 0, 0], s = 1, sides = 48) => at(mesh(new T.ConeGeometry(r, h, sides), material), x, y, z, turn, s)
export const box = (w, h, d, material, x, y, z, turn = [0, 0, 0]) => at(mesh(new T.BoxGeometry(w, h, d), material), x, y, z, turn)
export const pole = (a, b, h, material, x, y, z, turn = [0, 0, 0], sides = 64) => at(mesh(new T.CylinderGeometry(a, b, h, sides), material), x, y, z, turn)
/** Turns a smooth outline around the middle. Points are [radius, height]. */
export function lathe(points, material, { smooth = true, sides = 96, from = 0, turn = PI * 2 } = {}) {
  const path = points.map(([x, y]) => new T.Vector2(x, y))
  return mesh(new T.LatheGeometry(smooth ? new T.SplineCurve(path).getPoints(120).map((p) => (p.setX(Math.max(0, p.x)), p)) : path, sides, from, turn), material)
}
/** A tube with a thickness that changes along the way. */
export function tube(points, radius, material, end = radius) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const geometry = new T.TubeGeometry(curve, 90, 1, 24)
  const p = geometry.attributes.position
  for (let i = 0; i <= 90; i++) {
    const middle = curve.getPointAt(i / 90)
    const size = radius + (end - radius) * (i / 90)
    for (let j = 0; j <= 24; j++) {
      const n = i * 25 + j
      p.setXYZ(n, middle.x + (p.getX(n) - middle.x) * size, middle.y + (p.getY(n) - middle.y) * size, middle.z + (p.getZ(n) - middle.z) * size)
    }
  }
  geometry.computeVertexNormals()
  return mesh(geometry, material)
}
export function plate(shape, depth, material, bevel = 0.03) {
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 48 })
  geometry.translate(0, 0, -depth / 2)
  return mesh(geometry, material)
}
/** A surface from a function (u, v) => [x, y, z]. */
export function sheet(work, material, nu = 60, nv = 60) {
  const geometry = new T.PlaneGeometry(1, 1, nu, nv)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...work(uv.getX(i), uv.getY(i)))
  geometry.computeVertexNormals()
  return mesh(geometry, material)
}
export function paint(w, h, work, repeat = [1, 1]) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  work(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(...repeat)
  map.anisotropy = 8
  return map
}
/** One Sadu tile, the same drawing as src/sadu.svg. */
export function sadu(ctx, x, y, k) {
  const fill = (color, points) => {
    ctx.fillStyle = color
    ctx.beginPath()
    points.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k))
    ctx.fill()
  }
  const bar = (color, top, tall) => fill(color, [[0, top], [40, top], [40, top + tall], [0, top + tall]])
  bar('#a02038', 0, 40), bar('#160a1e', 0, 3), bar('#160a1e', 37, 3), bar('#f2e6cf', 3, 1.5), bar('#f2e6cf', 35.5, 1.5)
  for (let i = 0; i < 4; i++) fill('#160a1e', [[i * 10, 4.5], [i * 10 + 10, 4.5], [i * 10 + 5, 11]]), fill('#160a1e', [[i * 10, 35.5], [i * 10 + 10, 35.5], [i * 10 + 5, 29]])
  fill('#f2e6cf', [[20, 10], [32, 20], [20, 30], [8, 20]]), fill('#160a1e', [[20, 13], [28.4, 20], [20, 27], [11.6, 20]]), fill('#e8b85e', [[20, 16], [24.8, 20], [20, 24], [15.2, 20]])
  fill('#f2e6cf', [[0, 14], [6, 20], [0, 26]]), fill('#f2e6cf', [[40, 14], [34, 20], [40, 26]])
}
export const saduMap = (n) => paint(256, 256, (ctx) => sadu(ctx, 0, 0, 6.4), [n, 1])
/** Red and white head cloth. */
export const shemagh = (n = 9) => paint(128, 128, (ctx) => {
  ctx.fillStyle = '#fff6ee'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#c3202f'
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) ctx.fillRect(i * 32 + 3, j * 32 + 3, 27, 27)
  ctx.fillRect(0, 60, 128, 5), ctx.fillRect(60, 0, 5, 128)
}, [n, n * 0.6])
