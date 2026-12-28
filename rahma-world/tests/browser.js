// Browser tests with Playwright. They need a NEW test installation, because they add content.
// BASE=http://127.0.0.1/rahma ADMIN_USER=... ADMIN_PASS=... ACCESS_PASS=... MEDIA=folder SHOTS=folder node tests/browser.js
// PART=admin fills the site. Then PART=phone, PART=extra and PART=screens can run at the same time on copies of it.
// The phone part needs a copy that nobody visited. Without PART, all parts run in order.
// MEDIA must contain t1.jpg to t7.jpg and music.mp3. Use neutral test files, not personal files.
const { chromium, devices } = require('playwright');
const env = process.env, base = (env.BASE || 'http://127.0.0.1/rahma').replace(/\/$/, ''), media = env.MEDIA, shots = env.SHOTS;
let passed = 0; const failed = [], problems = [];
const check = (name, ok, info = '') => { if (ok) { passed++; console.log('  ok   ', name); } else { failed.push(name); console.log('  FAIL ', name, info); } };
// GL=0 gives a browser without WebGL. A computer without a graphics card then plays all scenes at a normal speed.
const flat = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; };
const wait = (p, ms) => p.waitForTimeout(ms);
function watch(page, who) {
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => problems.push(`${who}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !(env.GL === '0' && /WebGL/i.test(m.text())) && !/status of 422/.test(m.text())) problems.push(`${who}: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 500) problems.push(`${who}: ${r.status()} ${r.url()}`); });
}
const shot = (page, name, full = false) => shots && page.screenshot({ path: `${shots}/${name}.png`, fullPage: full });
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const open = (page, slug) => page.waitForFunction((s) => { const e = document.getElementById(`scene-${s}`); return !e.hidden && Number(getComputedStyle(e).opacity) > 0.98; }, slug, { timeout: 15000 });

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  if (env.GL === '0') { const make = browser.newContext.bind(browser); browser.newContext = async (o) => { const c = await make(o); await c.addInitScript(flat); return c; }; }
  const parts = { admin, sky, phone, extra, screens }, chosen = env.PART ? [env.PART] : Object.keys(parts);
  try { for (const name of chosen) await parts[name](browser); } catch (e) { failed.push(`stopped: ${e.message}`); console.log(e); }
  await browser.close();
  check('no JavaScript errors and no server errors', !problems.length, [...new Set(problems)].join('\n'));
  console.log(`\n${passed} passed, ${failed.length} failed`); failed.forEach((f) => console.log('  -', f));
  process.exit(failed.length ? 1 : 0);
})();

async function login(page) {
  await page.goto(`${base}/login`); await page.fill('input[type=password]', env.ACCESS_PASS); await page.keyboard.press('Enter');
  await page.waitForSelector('#scene-entrance:not([hidden]), #scene-world:not([hidden])', { timeout: 20000 });
}

async function admin(browser) {
  console.log('\nControl panel');
  const desk = await browser.newContext({ viewport: { width: 1280, height: 850 } }), a = await desk.newPage(); watch(a, 'admin');
  await a.goto(`${base}/admin`);
  await shot(a, 'admin-login');
  await a.fill('[name=username]', env.ADMIN_USER); await a.fill('[name=password]', env.ADMIN_PASS); await a.click('main button, form button');
  await a.waitForSelector('nav#menu');
  await a.goto(`${base}/admin/gallery`);
  await a.setInputFiles('[name="photos[]"]', [1, 2, 3, 4, 5, 6, 7].map((i) => `${media}/t${i}.jpg`));
  await a.fill('[data-upload] [name=category]', 'اختبار');
  await a.click('[data-upload] .btn');
  await a.waitForSelector('.photo-row');
  check('upload 7 photographs with progress', await a.locator('.photo-row').count() === 7);
  check('the success message appears after the upload', await a.locator('.flash-ok').count() === 1);
  const row = a.locator('.photo-row').first();
  await row.locator('[name=caption]').fill('تعليق تجريبي للصورة'); await row.locator('[name=note]').fill('كلمة تجريبية تظهر بعد التعليق.');
  await row.locator('[name=is_favorite]').check(); await row.locator('.btn').click(); await a.waitForSelector('.flash-ok');
  await shot(a, 'admin-gallery');
  await a.goto(`${base}/admin/game`);
  a.on('dialog', (d) => d.accept());
  while (await a.locator('form[action$="/delete"]').count()) { await a.locator('form[action$="/delete"] button').first().click(); await a.waitForSelector('.flash-ok'); await a.goto(`${base}/admin/game`); }
  for (let n = 1; n <= 3; n++) {
    await a.goto(`${base}/admin/game/new`); await a.fill('[name=question]', `سؤال تجريبي رقم ${n}؟`);
    for (let i = 0; i < 3; i++) await a.fill(`[name="answers[${i}]"]`, i ? `خيار آخر ${i}` : 'الخيار الصحيح');
    await a.check('[name=correct][value="0"]'); await a.click('main .btn'); await a.waitForSelector('.flash-ok');
  }
  await a.fill('[name=game_reward]', 'مكافأة تجريبية'); await a.locator('form:has([name=game_reward]) .btn').click(); await a.waitForSelector('.flash-ok');
  await shot(a, 'admin-game', true);
  await a.goto(`${base}/admin/reasons`);
  await a.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await a.fill('[name=lines]', Array.from({ length: 30 }, (_, i) => `نص تجريبي للبطاقة رقم ${i + 1}`).join('\n'));
  await a.locator('form:has([name=lines]) .btn, form:has([name=lines]) button').last().click(); await a.waitForSelector('.flash-ok');
  await shot(a, 'admin-reasons');
  await a.goto(`${base}/admin/letter`);
  await a.fill('[name=title]', 'عنوان تجريبي'); await a.fill('[name=body]', '');
  await a.locator('[name=body]').type('كلمة');
  await a.evaluate(() => document.querySelector('[name=body]').select()); await a.click('[data-editor] [data-wrap="**"]');
  check('the bold button works', await a.inputValue('[name=body]') === '**كلمة**');
  await a.fill('[name=body]', 'هذا نص **تجريبي** للرسالة. ' + 'نكتب هنا جملة طويلة حتى نفحص شكل الأسطر على الجوال. '.repeat(6) + '\n\nفقرة ثانية.\n\n> اقتباس تجريبي\n\nالخاتمة.');
  await a.fill('[name=signature]', 'توقيع تجريبي');
  await a.click('main form .btn'); await a.waitForSelector('.flash-ok');
  await shot(a, 'admin-letter');
  await a.goto(`${base}/admin/birthday`); await a.fill('[name=birthday_message]', 'رسالة ميلاد **تجريبية**.'); await a.click('main form .btn'); await a.waitForSelector('.flash-ok');
  await a.goto(`${base}/admin/new-year`); await a.fill('[name=newyear_wishes]', 'أمنية تجريبية أولى\nأمنية تجريبية ثانية\nأمنية تجريبية ثالثة'); await a.fill('[name=newyear_final]', 'خاتمة تجريبية.'); await a.click('main form .btn'); await a.waitForSelector('.flash-ok');
  await a.goto(`${base}/admin/surprise`); await a.fill('[name=title]', 'سر تجريبي'); await a.fill('[name=message]', 'رسالة سرية تجريبية.');
  await a.setInputFiles('[name=photo_media_id_file]', `${media}/t3.jpg`); await a.click('main form .btn'); await a.waitForSelector('.flash-ok');
  await shot(a, 'admin-surprise', true);
  await a.goto(`${base}/admin/garden`); await a.fill('[name=garden_lines]', 'وردة تجريبية 1\nوردة تجريبية 2\nوردة تجريبية 3'); await a.fill('[name=garden_final]', 'خاتمة البستان'); await a.click('main form .btn'); await a.waitForSelector('.flash-ok'); await shot(a, 'admin-garden');
  await a.goto(`${base}/admin/sections`); for (const c of await a.locator('input[type=checkbox][name*=is_enabled]').all()) await c.check(); await a.locator('main form .btn').last().click(); await a.waitForSelector('.flash-ok');
  for (const p of ['', '/media', '/sections', '/settings', '/passwords', '/logs', '/birthday', '/new-year']) { await a.goto(`${base}/admin${p}`); await shot(a, `admin${p.replace('/', '-') || '-home'}`); }
  await a.setViewportSize({ width: 390, height: 844 });
  for (const p of ['', '/gallery', '/game', '/game/new', '/reasons', '/letter', '/garden', '/birthday', '/new-year', '/surprise', '/media', '/sections', '/settings', '/passwords', '/logs']) {
    await a.goto(`${base}/admin${p}`); check(`admin${p} fits a phone`, await wide(a) <= 0, await wide(a));
  }
  await a.goto(`${base}/admin`); await a.click('.side-toggle'); await wait(a, 300);
  check('the phone menu opens', await a.locator('#menu a').first().isVisible()); await shot(a, 'admin-phone-menu');
}

async function sky(browser) {
  console.log('\nThe living sky, with WebGL');
  const ctx = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, deviceScaleFactor: 1 }), p = await ctx.newPage(); watch(p, 'sky'); p.setDefaultTimeout(20000);
  await login(p); check('the page knows that WebGL works', !(await p.evaluate(() => document.documentElement.classList.contains('no-webgl') || document.body.classList.contains('no-webgl'))));
  for (const slug of ['garden', 'birthday', 'newyear']) { await p.goto(`${base}/?s=${slug}#${slug}`); await p.waitForSelector(`#scene-${slug}:not([hidden])`); await wait(p, 5000); const a = await p.screenshot(); await wait(p, 900); check(`${slug}: the sky moves`, !a.equals(await p.screenshot())); await shot(p, `sky-${slug}`); }
}

async function phone(browser) {
  console.log('\nHer world on an iPhone size');
  const ctx = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined }), p = await ctx.newPage(); watch(p, 'phone');
  await p.goto(base); await wait(p, 1500); await shot(p, 'gate');
  await p.fill('input[type=password]', 'wrong'); await p.keyboard.press('Enter'); await p.waitForSelector('[role=alert]:not([hidden])');
  await wait(p, 800); await shot(p, 'gate-wrong');
  await login(p);
  await wait(p, 6000); await shot(p, 'entrance');
  check('music does not start before a touch', await p.getAttribute('#music', 'aria-pressed') === 'false');
  await p.click('#discover'); await open(p, 'world'); await wait(p, 1500);
  check('music starts after the button', await p.getAttribute('#music', 'aria-pressed') === 'true');
  await p.click('#music'); check('music stops', await p.getAttribute('#music', 'aria-pressed') === 'false');
  await shot(p, 'world');
  check('world: 7 stars and the last star', await p.locator('.star').count() === 8);
  const boxes = await p.$$eval('.star', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
  check('each star is a touch target of 44 pixels or more', boxes.every((b) => b.w >= 44 && b.h >= 44), JSON.stringify(boxes));
  const hits = await p.$$eval('.star', (l) => l.every((e) => { const r = e.querySelector('.star-dot').getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
  check('no star covers another star', hits);

  const go = async (slug) => { await p.click(`.star[data-go=${slug}]`); await open(p, slug); await wait(p, 1200); check(`${slug}: no horizontal scroll`, await wide(p) <= 0, await wide(p)); };
  const back = async () => { await p.click('.dock-map'); await open(p, 'world'); await wait(p, 900); };
  await p.click('.star-last'); await open(p, 'surprise'); await wait(p, 600);
  check('the surprise is locked first', await p.isVisible('#surprise-locked')); await shot(p, 'surprise-locked');
  await p.goBack(); await open(p, 'world');
  check('the Back button of the phone returns to the map', true);

  await go('gallery'); await shot(p, 'gallery');
  check('a favourite is in the row of the best photographs', await p.locator('.reel .frame.is-fav').count() === 1 && await p.locator('.wall .frame.is-fav').count() === 0);
  await p.locator('.frame button').first().click(); await wait(p, 1800); await shot(p, 'lightbox');
  check('the photograph opens with its note', (await p.textContent('#lb-note')).includes('كلمة تجريبية') && await p.evaluate(() => document.getElementById('lb-img').naturalWidth > 0));
  const src = await p.getAttribute('#lb-img', 'src'); await p.click('#lb-next'); await wait(p, 700);
  check('next photograph', src !== await p.getAttribute('#lb-img', 'src'));
  await p.keyboard.press('Escape'); check('Escape closes the photograph', !(await p.isVisible('#lightbox')));
  await p.click('.chip[data-filter=fav]'); await wait(p, 300);
  check('every caption is on its photograph', await p.locator('.frame .frame-caption').count() === await p.locator('.frame button[data-caption]:not([data-caption=""])').count());
  check('the filter works', await p.locator('.frame:visible').count() === 1); await back();

  await go('game'); await shot(p, 'game-intro'); await p.click('#game-start');
  for (let i = 0; i < 3; i++) {
    await p.waitForSelector('.answer:not([disabled])'); await wait(p, 700); if (!i) await shot(p, 'game-question');
    const t = i < 2 ? p.locator('.answer', { hasText: 'الخيار الصحيح' }) : p.locator('.answer', { hasText: 'خيار آخر' }).first();
    await t.click(); await p.waitForSelector('#game-next:not([hidden])'); if (i === 2) { await wait(p, 400); await shot(p, 'game-wrong'); }
    await p.click('#game-next');
  }
  await p.waitForSelector('#game-score:visible'); await wait(p, 900);
  check('the score is 2 of 3', (await p.textContent('#game-score')).includes('2 من 3'), await p.textContent('#game-score')); await shot(p, 'game-result');
  await p.click('#game-reward-btn'); await wait(p, 900); check('the reward opens', (await p.textContent('#game-reward')) === 'مكافأة تجريبية');
  await p.locator('.game-map:visible').click(); const levels = p.locator('#level-map button');
  check('10 levels, and only the first is open', await levels.count() === 10 && await levels.locator('visible=true').count() === 10 && await p.locator('#level-map button:disabled').count() === 9);
  // tests/games.js plays all ten games to the end.
  await levels.first().click(); await wait(p, 900); check('level 1 has a cup', await p.locator('.k-cup').count() === 1); await shot(p, 'level-1');
  await p.click('#level-skip'); await p.click('#level-next'); await wait(p, 500); check('level 2 has 7 stars', await p.locator('.k-star').count() === 7);
  await p.click('#level-skip'); await p.waitForSelector('#level-win:visible'); await shot(p, 'level-win');
  await p.click('#level-back'); check('the progress is kept', await p.locator('#level-map .is-done').count() === 2 && await p.locator('#level-map button:disabled').count() === 7);
  await back();

  await go('reasons'); await shot(p, 'reasons'); await p.click('#card'); await wait(p, 1300);
  check('the card turns', (await p.textContent('#card-text')).startsWith('لأن') && (await p.textContent('#reasons-progress')).includes('1')); await shot(p, 'reasons-open');
  await p.click('#reason-save'); check('a reason stays in her heart', await p.locator('#saved-list li').count() === 1 && await p.getAttribute('#reason-save', 'aria-pressed') === 'true');
  const c1 = await p.textContent('#card-number'), box = await p.locator('#card').boundingBox();
  await p.mouse.move(box.x + 180, box.y + 60); await p.mouse.down(); await p.mouse.move(box.x + 50, box.y + 66, { steps: 5 }); await p.mouse.up(); await wait(p, 900);
  check('a swipe brings the next card, face down', c1 !== await p.textContent('#card-number') && await p.getAttribute('.card-front', 'aria-hidden') === 'true');
  check('the cards form a heart', await p.evaluate(() => new Set([...document.querySelectorAll('#grid100 button')].map((b) => b.style.gridArea)).size === document.querySelectorAll('#grid100 button').length));
  await p.click('#reason-random'); await wait(p, 900); await p.click('#card'); await wait(p, 1000);
  await p.click('#reason-next'); await wait(p, 900);
  check('progress counts 2 cards', (await p.textContent('#reasons-progress')).includes('2')); await shot(p, 'reasons-full', true); await back();

  await go('garden'); check('the garden has one rose for each line', await p.locator('#garden-buds button').count() === 3); await shot(p, 'garden');
  for (let i = 0; i < 3; i++) await p.locator('#garden-buds button').nth(i).click();
  check('a rose opens with its words', (await p.textContent('#garden-line')) === 'وردة تجريبية 3'); await p.waitForSelector('#garden-final:visible');
  check('the last rose brings the last words', (await p.textContent('#garden-final')).includes('خاتمة البستان')); await back();

  await go('letter'); await shot(p, 'letter'); await p.click('#envelope'); await p.waitForSelector('#paper:visible'); await wait(p, 1200); await p.click('#paper-body'); await wait(p, 600);
  await p.click('#letter-seal'); await wait(p, 700); check('she seals the letter', await p.isVisible('#seal-line') && (await p.textContent('#seal-line')).length > 5); await shot(p, 'letter-open', true);
  await back();

  check('there is no voice slot in any message', await p.locator('.scene audio, .player, [data-player]').count() === 0);

  await go('birthday'); await wait(p, 2500);
  check('the cake appears', await p.isVisible(env.GL === '0' ? '#cake-flat' : '#cake-canvas')); await shot(p, 'birthday');
  const hint = await p.textContent('#birthday-say'); await p.locator('#balloons button').first().click({ force: true }); // the balloon moves slowly
  check('a balloon hides some words', await p.locator('#balloons .is-popped').count() === 1 && hint !== await p.textContent('#birthday-say'));
  await p.click('#blow'); check('a quiet moment for the wish comes first', await p.locator('#scene-birthday.is-wishing').count() === 1 && !(await p.isVisible('#birthday-message')));
  await p.waitForSelector('#birthday-message:visible'); await wait(p, 700); await shot(p, 'birthday-out');
  await p.click('#blow'); check('the candles light again', !(await p.isVisible('#birthday-message'))); await back();

  await go('newyear'); await wait(p, 500); const s1 = await p.textContent('#c-seconds'); await wait(p, 1300);
  check('the countdown runs', s1 !== await p.textContent('#c-seconds') || !(await p.isVisible('#count'))); await shot(p, 'newyear', true);
  if (await p.isVisible('#count')) {
    const [shown, real] = await p.evaluate(async (b) => {
      const n = (k) => Number(document.getElementById(`c-${k}`).textContent), cfg = JSON.parse(document.getElementById('config').textContent);
      const { now } = await (await fetch(`${b}/api/time`, { headers: { Accept: 'application/json' } })).json();
      return [n('days') * 86400 + n('hours') * 3600 + n('minutes') * 60 + n('seconds'), (cfg.target - now) / 1000];
    }, base);
    check('the counter equals the real time that is left', Math.abs(shown - real) < 2, `${shown} ${real}`);
  }
  await p.locator('.amen').first().click(); check('she says amen to a wish', await p.locator('.wishes .is-said').count() === 1);
  await back(); await shot(p, 'world-lit');
  check('all stars are lit', await p.locator('.star.is-lit').count() === 7 && await p.locator('.star-last.is-open').count() === 1);
  await p.click('.star-last'); await open(p, 'surprise'); await wait(p, 500); await shot(p, 'surprise-ready');
  await p.click('#surprise-open'); await p.waitForSelector('#surprise-body:visible'); await wait(p, 3500);
  check('the surprise opens', (await p.textContent('#surprise-text')).includes('سرية تجريبية') && await p.evaluate(() => document.getElementById('surprise-photo').naturalWidth > 0)); await shot(p, 'surprise-open', true);
  await p.reload(); await open(p, 'surprise'); check('reload opens the same scene', await p.isVisible('#surprise-open'));
}

async function extra(browser) {
  console.log('\nRepeat visits');
  const ctx = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined }), p = await ctx.newPage(); watch(p, 'repeat');
  await login(p);
  await p.goto(`${base}/#world`); await p.reload(); await open(p, 'world');
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { location.hash = 'birthday'; }); await open(p, 'birthday'); await wait(p, 900); await p.evaluate(() => { location.hash = 'world'; }); await open(p, 'world'); }
  await p.evaluate(() => { location.hash = 'birthday'; }); await open(p, 'birthday'); await wait(p, 1500);
  check('the cake still draws after 7 visits', await p.isVisible(env.GL === '0' ? '#cake-flat' : '#cake-canvas'));

  console.log('\nThe journey through the photographs');
  await p.evaluate(() => { location.hash = 'gallery'; }); await open(p, 'gallery');
  await p.click('#gallery-play'); await wait(p, 600); const first = await p.getAttribute('#lb-img', 'src');
  await p.click('#lb-pause'); await wait(p, 7200); check('the journey waits after a pause', first === await p.getAttribute('#lb-img', 'src'));
  await p.click('#lb-pause'); await wait(p, 7200); check('the journey goes on alone', first !== await p.getAttribute('#lb-img', 'src')); await shot(p, 'journey');
  await p.click('#lb-close');

  console.log('\nLast second before the new year');
  const ny = await ctx.newPage(); watch(ny, 'midnight');
  await ny.route('**/api/time', (r) => r.fulfill({ json: { ok: true, now: Date.parse('2026-12-31T20:59:57Z') } }));
  await ny.goto(`${base}/#newyear`); await ny.waitForSelector('#ny-before:visible'); await wait(ny, 1200); check('the last 10 seconds fill the screen', await ny.isVisible('#ny-ten'));
  check('the countdown shows the last seconds', await ny.textContent('#c-days') === '00' && await ny.textContent('#c-hours') === '00', await ny.textContent('#count'));
  await ny.waitForSelector('#ny-after:visible', { timeout: 8000 }); await wait(ny, 1800); check('the celebration starts at midnight', true); await shot(ny, 'newyear-after');

  const sky = await ctx.newPage(); watch(sky, 'midnight on the map');
  await sky.route('**/api/time', (r) => r.fulfill({ json: { ok: true, now: Date.parse('2026-12-31T20:59:55Z') } }));
  await sky.goto(`${base}/#world`); await open(sky, 'world'); const chip = await sky.textContent('#chip-time'); await wait(sky, 1200);
  check('the counter runs on the map too', chip !== await sky.textContent('#chip-time'));
  await sky.waitForSelector('.year-chip.is-here', { timeout: 8000 }); check('the new year greets her on the map', await sky.isVisible('#toast'));

  console.log('\nOther conditions');
  const calm = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, reducedMotion: 'reduce' }), c = await calm.newPage(); watch(c, 'reduced');
  await login(c); await wait(c, 1500); await shot(c, 'calm-entrance'); await c.click('#discover'); await open(c, 'world');
  await c.click('.star[data-go=letter]'); await open(c, 'letter'); await c.click('#envelope'); check('reduced motion: the letter opens at once', await c.isVisible('#paper'));
  await c.click('.dock-map'); await open(c, 'world'); await c.click('.star[data-go=birthday]'); await open(c, 'birthday'); await wait(c, 1500); await c.click('#blow'); await c.waitForSelector('#birthday-message:visible'); check('reduced motion: the birthday message appears', true);
  const plain = await browser.newContext({ viewport: { width: 360, height: 640 } }), n = await plain.newPage(); watch(n, 'no-webgl');
  await n.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; });
  const before = problems.length; await login(n); await wait(n, 5200); await shot(n, 'nowebgl-entrance'); await n.click('#discover'); await open(n, 'world'); await shot(n, 'small-world');
  check('360 pixels: no horizontal scroll', await wide(n) <= 0);
  await n.click('.star[data-go=birthday]'); await open(n, 'birthday'); await n.waitForSelector('#cake-flat:not([hidden])'); check('no WebGL: the flat cake appears', true); await shot(n, 'nowebgl-birthday');
  for (let i = problems.length - 1; i >= before; i--) if (/WebGL/i.test(problems[i])) problems.splice(i, 1); // Three.js reports the missing WebGL. This is the test condition.

  console.log('\nPreview and uploaded music');
  const own = await browser.newContext({ viewport: { width: 1280, height: 850 } }), v = await own.newPage(); watch(v, 'preview');
  await v.goto(`${base}/admin`); await v.fill('[name=username]', env.ADMIN_USER); await v.fill('[name=password]', env.ADMIN_PASS); await v.keyboard.press('Enter'); await v.waitForSelector('nav#menu');
  await v.goto(`${base}/admin/settings`); await v.selectOption('[name=music_mode]', 'upload'); await v.setInputFiles('[name=music_media_id_file]', `${media}/music.mp3`);
  await v.locator('form:has([name=music_mode]) .btn').first().click(); await v.waitForSelector('.flash-ok');
  await v.goto(`${base}/?newyear=after#newyear`); await v.waitForSelector('#ny-after:visible'); await wait(v, 1500);
  check('preview shows the page after 2027', await v.isVisible('.preview-bar')); await shot(v, 'preview-after');
  const song = v.waitForResponse((r) => /\/media\/[a-f0-9]{32}$/.test(r.url()) && r.status() === 206);
  await v.click('#music'); await song; await wait(v, 500);
  check('the uploaded music plays', await v.getAttribute('#music', 'aria-pressed') === 'true');
}

async function screens(browser) {
  console.log('\nDesktop, tablet and English');
  await Promise.all([['desktop', 1440, 900], ['tablet', 820, 1180], ['landscape', 844, 390]].map(async ([name, w, h]) => {
    const x = await browser.newContext({ viewport: { width: w, height: h } }), d = await x.newPage(); watch(d, name); d.setDefaultTimeout(12000);
    await login(d); await wait(d, 5500); await shot(d, `${name}-entrance`); await d.click('#discover'); await open(d, 'world'); await wait(d, 800); await shot(d, `${name}-world`);
    if (name === 'desktop') { await d.click('form[action$="/language"] button'); await d.waitForSelector('html[lang=en]'); }
    for (const s of ['gallery', 'reasons', 'garden', 'letter', 'birthday', 'newyear', 'game']) {
      await d.goto(`${base}/#${s}`); await open(d, s); await wait(d, s === 'birthday' ? 2500 : 1200);
      check(`${name} ${s}: fits`, await wide(d) <= 0); await shot(d, `${name}-${s}`);
    }
    await x.close();
  }));
}
