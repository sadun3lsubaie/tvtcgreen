/** Draws all pictures of the app with three.js. Use: node art/render.mjs [name ...] */
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const root = fileURLToPath(new URL('..', import.meta.url))
const face = { up: 0.06, turn: -0.2, crop: -1.42 }
const PICTURES = {
  majlis: [1080, 1000, { view: { look: [0, 0.2, -0.15], from: [0, 17.5, 13.5] }, samples: 48 }],
  datesCoffee: [320, 320, { up: 0.22 }], rose: [320, 320, { up: 0.3, turn: 0.2 }], censer: [320, 320, { up: 0.25, turn: 0.5 }],
  falcon: [320, 320, { up: 0.1, turn: 0.4 }], tent: [320, 320, { up: 0.3, turn: 0.3, zoom: 1.15 }], palace: [320, 320, { up: 0.42, turn: 0.45 }],
  icon: [512, 512, { up: 0.2 }],
  night: [720, 1280, { view: { look: [0, 2.6, 0], from: [0, 3.6, 30], dim: 0.28 }, samples: 40 }], plank: [540, 636, { up: 0, zoom: 1.02, samples: 4 }],
  ...Object.fromEntries(['jackarooGame', 'ludo', 'carrom', 'billiard'].map((name) => [name, [360, 360, { up: 0.72, turn: 0.45, floor: true, zoom: 1.14 }]])),
  ...Object.fromEntries(['baloot', 'domino', 'colors', 'riddles', 'spy'].map((name) => [name, [360, 360, { up: 0.16 }]])),
  camelRace: [360, 360, { up: 0.2, turn: 0.45 }], team: [420, 260, { up: 0.2 }], duel: [420, 260, { up: 0.16 }],
  trophy: [160, 160, { up: 0.15 }], giftBox: [160, 160, { up: 0.35, turn: 0.5 }], calendar: [160, 160, { up: 0.1 }],
  marble0: [96, 96, { up: 0.9 }], marble1: [96, 96, { up: 0.9 }], marble2: [96, 96, { up: 0.9 }], marble3: [96, 96, { up: 0.9 }],
  coin: [96, 96, { up: 0 }], gem: [96, 96, { up: 0.1 }],
  sultan: [256, 256, face], reem: [256, 256, face], saif: [256, 256, face], noura: [256, 256, face],
  hawk: [256, 256, face], camel: [256, 256, face], cat: [256, 256, face], oryx: [256, 256, face],
}
const types = { '.html': 'text/html', '.js': 'text/javascript' }
const server = createServer(async (req, res) => {
  const path = join(root, normalize(new URL(req.url, 'http://x').pathname))
  try {
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(await readFile(path))
  } catch {
    res.writeHead(404).end()
  }
}).listen(0, '127.0.0.1')
await new Promise((done) => server.once('listening', done))
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('pageerror', (error) => console.error(error.message))
await page.goto(`http://127.0.0.1:${server.address().port}/art/index.html`)
await page.waitForFunction(() => window.ready)
const names = process.argv.slice(2)
for (const name of names.length ? names : Object.keys(PICTURES)) {
  const [width, height, view] = PICTURES[name]
  const data = await page.evaluate(([n, w, h, v]) => window.draw(n, w, h, v), [name, width, height, view])
  await writeFile(join(root, name === 'icon' ? 'art' : 'src/art', `${name}.webp`), Buffer.from(data.split(',')[1], 'base64'))
  console.log(name)
}
await browser.close()
server.close()
