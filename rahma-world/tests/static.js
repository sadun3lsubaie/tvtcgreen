// Checks the static site from tools/static/build.js, with the security headers of the host.
// GIFT_PASS=... DIR=folder node tests/static.js      or      GIFT_PASS=... URL=https://... node tests/static.js
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { GIFT_PASS, DIR, URL: LIVE, HOST_PASS, SHOTS, GL } = process.env, bad = [];
const check = (name, ok, info = '') => { console.log(ok ? '  ok   ' : '  FAIL ', name, ok ? '' : info); if (!ok) bad.push(name); };
const kinds = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain', bin: 'application/octet-stream' };
(async () => {
  let base = LIVE, server;
  if (!LIVE) {
    const headers = Object.fromEntries(fs.readFileSync(`${DIR}/_headers`, 'utf8').split('\n').slice(1).filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
    server = http.createServer((q, r) => { const f = path.join(DIR, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html')); if (!f.startsWith(path.resolve(DIR)) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { ...headers, 'Content-Type': kinds[f.split('.').pop()] ?? 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
    await new Promise((ok) => server.on('listening', ok)); base = `http://127.0.0.1:${server.address().port}`;
  }
  const b = await chromium.launch({ ...(LIVE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), { defaultBrowserType, ...phone } = devices['iPhone 13'];
  const c = await b.newContext({ ...phone, deviceScaleFactor: 1 }), p = await c.newPage(), errors = []; p.setDefaultTimeout(LIVE ? 40000 : 20000);
  if (GL === '0') await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; });
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !(GL === '0' && /WebGL/i.test(m.text())) && errors.push(m.text())); p.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  const open = (s) => p.waitForFunction((x) => { const e = document.getElementById(`scene-${x}`); return e && !e.hidden; }, s);
  await p.goto(base); await p.waitForTimeout(1500);
  // A new free site on Netlify first shows a page with its own temporary password.
  if (HOST_PASS && !(await p.$('.gate-form'))) { await p.fill('input[type=password]', HOST_PASS); await p.click('button, input[type=submit]'); await p.waitForSelector('.gate-form', { timeout: 40000 }); await p.waitForTimeout(1500); errors.length = 0; }
  check('the locked page shows no words of the gift', !(await p.content()).includes('scene-letter'));
  await p.fill('#password', 'wrong-word'); await p.keyboard.press('Enter'); await p.waitForSelector('#gate-error:visible'); check('a wrong word stays outside', !(await p.$('#scene-world')));
  await p.fill('#password', GIFT_PASS); await p.keyboard.press('Enter'); await open('entrance'); check('the correct word opens the world', true);
  if (GL !== '0') { await p.waitForTimeout(9000); if (SHOTS) await p.screenshot({ path: `${SHOTS}/static-entrance.png` }); check('the living sky works', !(await p.evaluate(() => document.documentElement.classList.contains('no-webgl')))); }
  else {
    await p.click('#discover'); await open('world');
    for (const s of ['gallery', 'game', 'reasons', 'garden', 'letter', 'newyear']) { await p.evaluate((x) => { location.hash = x; }, s); await open(s); await p.waitForTimeout(700); }
    await p.evaluate(() => { location.hash = 'gallery'; }); await open('gallery'); // the photographs load when she reaches them
    const frames = p.locator('.frame'), n = await frames.count(); for (let k = 0; k < n; k++) { await frames.nth(k).scrollIntoViewIfNeeded(); await p.waitForTimeout(120); } await p.waitForTimeout(1500);
    const empty = await p.evaluate(() => [...document.querySelectorAll('.frame img')].filter((x) => !x.naturalWidth).map((x) => x.getAttribute('src'))); check(`all ${n} photographs load`, n > 0 && !empty.length, empty.join());
    await p.evaluate(() => { location.hash = 'game'; }); await open('game'); await p.click('#game-start'); await p.locator('.answer').first().click(); await p.waitForSelector('#game-next:not([hidden])'); check('the questions work', true);
    await p.evaluate(() => { location.hash = 'reasons'; }); await open('reasons'); await p.click('#card'); await p.waitForTimeout(800); check('the reasons work', (await p.textContent('#card-text')).length > 5);
    await p.evaluate(() => { location.hash = 'surprise'; }); await open('surprise'); await p.click('#surprise-open'); await p.waitForSelector('#surprise-body:visible'); check('6 visits open the surprise', (await p.textContent('#surprise-text')).length > 50);
    await p.reload(); await open('surprise'); check('a reload keeps her inside', true);
  }
  check('no errors', !errors.length, [...new Set(errors)].join('\n')); await b.close(); server?.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log(e.message); process.exit(1); });
