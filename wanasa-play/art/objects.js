import { at, ball, C, group, lathe, plate, ring, T, tube } from './kit.js'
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
export const icon = () => at(dallah(), 0, 0, 0, [0, 0.3, 0])
