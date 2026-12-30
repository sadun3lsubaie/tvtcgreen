/** The live gift shows. The app loads this file only when a person sends a gift. */
import { at, group, paint, pole, T } from './kit.js'

const PI = Math.PI
const part = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)))
const soft = (k) => k * k * (3 - 2 * k)
/** Goes a little too far, then comes back. */
const back = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2
const any = (from, to) => from + Math.random() * (to - from)
const one = (list) => list[Math.floor(Math.random() * list.length)]

let tools
function prepare() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  const shape = (work) => paint(64, 64, work)
  const glow = (hard) => shape((ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#ffffff'), g.addColorStop(hard, '#ffffffaa'), g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  const star = shape((ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 31, a = (i * PI) / 4; ctx.lineTo(32 + Math.sin(a) * r, 32 - Math.cos(a) * r) }
    ctx.fill()
  })
  const petal = shape((ctx) => {
    const g = ctx.createLinearGradient(0, 0, 64, 64)
    g.addColorStop(0, '#ffffff'), g.addColorStop(1, '#ffb0c8')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(32, 62), ctx.bezierCurveTo(-6, 40, 8, 4, 32, 10), ctx.bezierCurveTo(56, 4, 70, 40, 32, 62)
    ctx.fill()
  })
  return { renderer, maps: { dot: glow(0.2), smoke: glow(0.05), star, petal } }
}

const loaded = {}
/** Loads one picture of a gift, and keeps it for the next show. */
async function load(name, url) {
  if (loaded[name]) return
  const map = await new T.TextureLoader().loadAsync(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  loaded[name] = map
}
/** A picture that stands in the scene. `foot` puts its lower edge on the position. */
function picture(name, tall, { foot = false, more = {} } = {}) {
  const map = loaded[name]
  const geometry = new T.PlaneGeometry((tall * map.image.width) / map.image.height, tall)
  if (foot) geometry.translate(0, tall / 2, 0)
  return new T.Mesh(geometry, new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.02, side: T.DoubleSide, ...more }))
}

/** The pictures of each gift. */
const NEEDS = { dates: ['pot', 'cup', 'plate'], rose: ['rose'], oud: ['censer'], falcon: ['falcon'], tent: ['tent'], palace: ['palace'] }
/** The parts of one show. Each returns the model and its motion. `t` is the time in seconds. */
const SHOWS = {
  // The coffee pot leans, and fills the cup.
  dates({ emit }) {
    const pot = picture('pot', 2.4), glass = at(picture('cup', 0.8), -0.85, -1, 0.3), plate = at(picture('plate', 0.72), 0.75, -1.15, 0.4)
    const coffee = pole(0.045, 0.03, 1, new T.MeshBasicMaterial({ color: '#8a5220' }), 0, 0, 0)
    coffee.visible = false
    return { model: group(pot, glass, plate, coffee), size: 3.1, step(t) {
      const lean = soft(part(t, 0.6, 1.2)) - soft(part(t, 3.1, 3.7))
      at(pot, 0.35 - lean * 0.22, 0.05 + lean * 1.05 + Math.sin(t * 2) * 0.02, 0, [0, 0, lean * 0.6])
      const pours = t > 1.15 && t < 3.15
      coffee.visible = pours
      if (pours) {
        const top = 0.7, low = top - (top + 0.74) * part(t, 1.15, 1.4)
        at(coffee, -0.775, (top + low) / 2, 0.35, [0, 0, 0], [1, Math.max(0.01, top - low), 1])
        emit('dot', { at: [-0.775, -0.66, 0.5], go: [any(-0.6, 0.6), any(0.4, 1.1), 0.2], pull: 3, life: 0.5, size: 0.06, color: '#c98a45' }, 0.4)
      }
      if (t > 1.6) emit('smoke', { at: [-0.85 + any(-0.15, 0.15), -0.55, 0.5], go: [any(-0.1, 0.1), 0.7, 0], sway: 0.4, life: 1.5, size: 0.3, grow: 0.6, color: '#ffffff', fade: 0.28 }, 0.3)
    } }
  },
  // The rose grows, moves in the wind, and the petals fall.
  rose({ emit }) {
    const flower = at(picture('rose', 3, { foot: true }), 0, -1.6, 0)
    return { model: flower, size: 3, step(t) {
      flower.rotation.set(0, Math.sin(t * 0.9) * 0.35, Math.sin(t * 1.5) * 0.07)
      emit('petal', { at: [any(-1.9, 1.9), 3.6, any(-1, 1.5)], go: [any(-0.4, 0.4), any(-1.6, -1), 0], sway: 1.2, life: 4, size: any(0.2, 0.42), spin: any(-3, 3), color: one(['#ff8fae', '#ffb3c8', '#f0708f']) }, 0.34)
    } }
  },
  // The oud smoke goes up, and the coal is hot.
  oud({ emit }) {
    const box = picture('censer', 2.3)
    return { model: at(group(box), 0, -0.55, 0), size: 2.9, step(t) {
      box.rotation.y = Math.sin(t * 0.8) * 0.3
      emit('smoke', { at: [any(-0.25, 0.25), 0.45, 0.2], go: [any(-0.25, 0.25), any(0.7, 1.2), 0], sway: 0.6, life: 3, size: 0.4, grow: 1.1, color: one(['#e9d8ff', '#ffffff', '#fff0dc']), fade: 0.36 }, 0.45)
      emit('dot', { at: [any(-0.4, 0.4), 0.42, 0.3], go: [any(-0.3, 0.3), any(0.8, 1.8), 0], sway: 0.8, life: 1.6, size: any(0.04, 0.1), color: '#ff8a2a', light: true }, 0.35)
    } }
  },
  // The medal of the falcon flies around, then lands. Dark layers make it thick.
  falcon({ emit }) {
    const medal = group(at(picture('falcon', 2.6), 0, 0, 0.09), at(picture('falcon', 2.6), 0, 0, -0.09, [0, PI, 0]), Array.from({ length: 7 }, (_, i) => at(picture('falcon', 2.58, { more: { color: '#6b4208', alphaTest: 0.5 } }), 0, 0, -0.07 + i * 0.023)))
    return { model: medal, size: 2.9, step(t) {
      const k = soft(part(t, 0, 1.6)), away = 1 - k, a = away * 5.5
      medal.position.set(Math.sin(a) * away * 1.6, Math.sin(away * PI) * 1.3 + away * 1.6, -away * 4)
      medal.rotation.set(0, away * 9 + Math.sin(t * 1.3) * 0.35 * k, Math.sin(a) * 0.5 * away)
      emit('star', { at: [medal.position.x + any(-0.7, 0.7), medal.position.y + any(-0.7, 0.7), medal.position.z - 0.3], go: [any(-0.3, 0.3), any(-0.6, 0.1), 0], life: 1, size: any(0.08, 0.24), spin: 2, color: one(['#ffd37a', '#fff1c2']), light: true }, k < 1 ? 0.8 : 0.15)
    }, boom: 1.6 }
  },
  // The tent goes up below the stars, with a warm light.
  tent({ emit }) {
    const home = at(picture('tent', 2.55, { foot: true }), 0, -1.4, 0)
    return { model: home, size: 3.3, step(t) {
      home.scale.set(1, Math.max(0.01, back(part(t, 0.1, 0.9))), 1)
      home.rotation.y = Math.sin(t * 0.8) * 0.22
      emit('star', { at: [any(-2.2, 2.2), any(1.3, 3.8), -1], go: [0, 0, 0], life: 1.4, size: any(0.08, 0.26), color: one(['#ffffff', '#ffe9b0', '#cfe0ff']), light: true }, 0.35)
      emit('dot', { at: [any(-0.6, 0.6), -0.8, 0.5], go: [any(-0.4, 0.4), any(0.8, 1.7), 0], sway: 1, life: 1.7, size: any(0.05, 0.1), color: '#ffa03c', light: true }, 0.35)
    } }
  },
  // The palace grows out of the sand, then the fireworks start.
  palace({ emit, burst }) {
    const home = at(picture('palace', 2.6, { foot: true }), 0, -1.6, 0)
    let next = 1.3
    return { model: home, size: 3.4, step(t) {
      const k = soft(part(t, 0, 1.2))
      home.position.x = k < 1 ? Math.sin(t * 60) * 0.02 : 0
      home.scale.set(1, 0.03 + 0.97 * k, 1)
      home.rotation.y = Math.sin(t * 0.8) * 0.2
      if (k < 1) emit('smoke', { at: [any(-1.4, 1.4), -1.3, any(0.2, 0.8)], go: [any(-0.8, 0.8), any(0.1, 0.6), 0], life: 1.2, size: 0.5, grow: 0.8, color: '#e0b07a', fade: 0.5 }, 0.9)
      if (t > next) (next += 0.42, burst(any(-1.2, 1.2), any(1.6, 3), one(['#ffd37a', '#ff7fc1', '#7fe3ff', '#9dffb0'])))
    } }
  },
}

/** Plays a show inside `host`. `urlOf` gives the address of a picture. Returns a hand to repeat the burst, and to stop. */
export async function playShow(host, gift, urlOf, onReady) {
  tools ??= prepare()
  const { renderer, maps } = tools
  await Promise.all(NEEDS[gift].map((name) => load(name, urlOf(name))))
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 60)
  const live = []
  const emit = (kind, how, chance = 1) => {
    if (live.length > 130 || Math.random() > chance) return
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: maps[kind], color: how.color, transparent: true, depthWrite: false, toneMapped: false, blending: how.light ? T.AdditiveBlending : T.NormalBlending }))
    sprite.position.set(...how.at)
    scene.add(sprite)
    live.push({ sprite, age: 0, seed: any(0, 6), pull: 0, sway: 0, grow: 0, spin: 0, fade: 1, ...how })
  }
  const burst = (x, y, color, n = 26) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2, power = any(1.4, 2.6)
      emit('star', { at: [x, y, 0.6], go: [Math.cos(a) * power, Math.sin(a) * power, any(-0.5, 0.8)], pull: 1.6, life: any(0.7, 1.2), size: any(0.1, 0.26), spin: 3, color, light: true })
    }
  }
  const { model, size, step, boom = 0.5 } = SHOWS[gift]({ emit, burst })
  const holder = group(model)
  scene.add(holder)

  let width = 0
  const fit = () => {
    width = host.clientWidth
    const height = host.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, height)
    camera.aspect = width / height
    // The show is as wide as the phone. A wide screen uses its height.
    const away = (Math.max(size / camera.aspect, 6.2) / 2 / Math.tan((15 * PI) / 180)) + 1
    camera.position.set(0, -0.35, away)
    camera.updateProjectionMatrix()
  }
  let frame = 0, t = 0, last = 0, bump = 0, first = true, boomed = false
  const loop = (now) => {
    frame = requestAnimationFrame(loop)
    if (width !== host.clientWidth) fit()
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
    last = now
    t += dt
    step(t)
    if (!boomed && t > boom) (boomed = true, burst(0, 0, '#ffd37a', 32))
    bump = Math.max(0, bump - dt * 3)
    holder.scale.setScalar((gift === 'falcon' ? 1 : Math.max(0.01, back(part(t, 0, 0.5)))) * (1 + bump * 0.16))
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i]
      p.age += dt
      const k = p.age / p.life
      if (k >= 1) {
        scene.remove(p.sprite), p.sprite.material.dispose(), live.splice(i, 1)
        continue
      }
      p.go[1] -= p.pull * dt
      p.sprite.position.x += (p.go[0] + Math.sin(p.age * 2.4 + p.seed) * p.sway * 0.5) * dt
      p.sprite.position.y += p.go[1] * dt
      p.sprite.position.z += p.go[2] * dt
      p.sprite.scale.setScalar(p.size + p.grow * p.age)
      p.sprite.material.rotation = p.seed + p.spin * p.age
      p.sprite.material.opacity = p.fade * Math.min(1, k * 8) * (1 - k ** 2)
    }
    renderer.render(scene, camera)
    if (first) (first = false, onReady())
  }
  host.replaceChildren(renderer.domElement)
  frame = requestAnimationFrame(loop)
  return {
    hit() {
      bump = 1
      burst(any(-0.8, 0.8), any(-0.2, 1.4), one(['#ffd37a', '#ff7fc1', '#7fe3ff']), 22)
    },
    stop() {
      cancelAnimationFrame(frame)
      if (host.contains(renderer.domElement)) host.replaceChildren()
      for (const p of live) p.sprite.material.dispose()
      // The pictures stay for the next show.
      model.traverse((piece) => (piece.geometry?.dispose(), piece.material?.dispose()))
    },
  }
}
