import { mat, mesh, paint, T } from './kit.js'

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
/** The wood of the game board. */
export const plank = () => mesh(new T.PlaneGeometry(3.6, 4.24), wood('#7a4522', '#4a230c'))
