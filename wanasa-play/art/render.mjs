/** Draws the pictures that are 3D models, with three.js. CREDITS.md lists the other pictures. Use: node art/render.mjs [name ...] */
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const root = fileURLToPath(new URL('..', import.meta.url))
const PICTURES = {
  icon: [512, 512, { up: 0.2 }],
  night: [720, 1280, { view: { look: [0, 2.6, 0], from: [0, 3.6, 30], dim: 0.28 }, samples: 40 }], plank: [540, 636, { up: 0, zoom: 1.02, samples: 4 }],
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
