// Makes the finished site of one world. The words are encrypted with PASS (AES-256-GCM, PBKDF2 with 600000 rounds).
// PASS=... OUT=<new folder> node tools/build.js <world>        KEY=... node tools/build.js lock|unlock   (all worlds: content.json <-> content.enc)
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..'), WORLDS = ['amsha', 'ashwaq', 'shaikha'];
const { PASS, OUT, KEY } = process.env, job = process.argv[2], open = (w) => `${root}/worlds/${w}/content/content.json`, shut = (w) => `${root}/worlds/${w}/content/content.enc`;
const keyOf = (p, salt) => crypto.pbkdf2Sync(p.normalize('NFKC').trim(), salt, 600000, 32, 'sha256');
const seal = (text, pass) => { const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keyOf(pass, salt), iv); return Buffer.concat([salt, iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]); };
const fail = (m) => { console.error(m); process.exit(1); };
if (['lock', 'unlock'].includes(job)) {
  if ((KEY ?? '').length < 20) fail('Set KEY (20 characters or more)');
  for (const w of WORLDS) {
    if (job === 'lock') { fs.writeFileSync(shut(w), seal(fs.readFileSync(open(w), 'utf8'), KEY)); continue; }
    const d = fs.readFileSync(shut(w)), c = crypto.createDecipheriv('aes-256-gcm', keyOf(KEY, d.subarray(0, 16)), d.subarray(16, 28)); c.setAuthTag(d.subarray(-16)); let text; try { text = c.update(d.subarray(28, -16), undefined, 'utf8') + c.final('utf8'); } catch { fail('The key is wrong.'); } fs.writeFileSync(open(w), text);
  }
  console.log('done');
} else {
  if (!WORLDS.includes(job) || !PASS || PASS.length < 8 || !OUT) fail(`Set PASS (8 characters or more) and OUT, and name a world: ${WORLDS.join(', ')}`);
  if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) fail(`${OUT} is not empty`);
  const world = `${root}/worlds/${job}`, gift = JSON.parse(fs.readFileSync(open(job), 'utf8')), page = JSON.parse(fs.readFileSync(`${world}/page.json`, 'utf8')), rooms = ['letter', 'hundred', 'calendar', 'games', 'night', 'wish'];
  if (gift.stations.map((s) => s.id).join() !== rooms.join() || new Set(gift.hundred.lines).size !== 100 || gift.calendar.lines.length !== 12 || gift.games.win.length !== 6 || gift.cup.steps.length !== 5 || fs.readdirSync(`${world}/land`).length !== 12) fail('The content is not complete');
  fs.cpSync(`${root}/src`, OUT, { recursive: true }); for (const d of ['walk', 'bg', 'land', 'icon']) fs.cpSync(`${world}/${d}`, d === 'icon' ? OUT : `${OUT}/${d}`, { recursive: true }); fs.copyFileSync(`${world}/world.js`, `${OUT}/js/world.js`); fs.copyFileSync(`${world}/theme.css`, `${OUT}/css/theme.css`);
  const html = fs.readFileSync(`${OUT}/index.html`, 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => page[k] ?? fail(`page.json has no ${k}`)); fs.writeFileSync(`${OUT}/index.html`, html);
  fs.writeFileSync(`${OUT}/gift.bin`, seal(JSON.stringify(gift), PASS)); fs.writeFileSync(`${OUT}/robots.txt`, 'User-agent: *\nDisallow: /\n');
  const policy = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  fs.writeFileSync(`${OUT}/_headers`, `/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: ${policy}; frame-ancestors 'none'\n`);
  console.log(`${job}: ${gift.hundred.lines.length} lines, 12 months`);
}
