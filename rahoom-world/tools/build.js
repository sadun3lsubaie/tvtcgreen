// Makes the finished site. The words are encrypted with PASS (AES-256-GCM, PBKDF2 with 600000 rounds).
// PASS=... OUT=<new folder> node tools/build.js        KEY=... node tools/build.js lock|unlock   (content.json <-> content.enc)
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..');
const { PASS, OUT, KEY } = process.env, open = `${root}/content/content.json`, shut = `${root}/content/content.enc`;
const keyOf = (p, salt) => crypto.pbkdf2Sync(p.normalize('NFKC').trim(), salt, 600000, 32, 'sha256');
const seal = (text, pass) => { const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keyOf(pass, salt), iv); return Buffer.concat([salt, iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]); };
const fail = (m) => { console.error(m); process.exit(1); }, job = process.argv[2];
if (job) {
  if (!['lock', 'unlock'].includes(job) || (KEY ?? '').length < 20) fail('Set KEY (20 characters or more), then lock or unlock');
  if (job === 'lock') fs.writeFileSync(shut, seal(fs.readFileSync(open, 'utf8'), KEY));
  else { const d = fs.readFileSync(shut), c = crypto.createDecipheriv('aes-256-gcm', keyOf(KEY, d.subarray(0, 16)), d.subarray(16, 28)); c.setAuthTag(d.subarray(-16)); let text; try { text = c.update(d.subarray(28, -16), undefined, 'utf8') + c.final('utf8'); } catch { fail('The key is wrong.'); } fs.writeFileSync(open, text); }
  console.log('done');
} else {
  if (!PASS || PASS.length < 8 || !OUT) fail('Set PASS (8 characters or more) and OUT');
  if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) fail(`${OUT} is not empty`);
  const gift = JSON.parse(fs.readFileSync(open, 'utf8')), shots = fs.readdirSync(`${root}/src/glass`).length, rooms = ['letter', 'mood', 'jar', 'cup', 'madinah', 'games', 'perfume', 'lantern'];
  if (gift.stations.map((s) => s.id).join() !== rooms.join() || gift.madinah.photos.length !== shots || new Set(gift.jar.drops).size !== 100 || gift.games.win.length !== 8 || gift.notes.length !== 8 || gift.cup.steps.length !== 5) fail('The content is not complete');
  fs.cpSync(`${root}/src`, OUT, { recursive: true }); fs.writeFileSync(`${OUT}/gift.bin`, seal(JSON.stringify(gift), PASS));
  fs.writeFileSync(`${OUT}/robots.txt`, 'User-agent: *\nDisallow: /\n');
  const policy = fs.readFileSync(`${OUT}/index.html`, 'utf8').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  fs.writeFileSync(`${OUT}/_headers`, `/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: ${policy}; frame-ancestors 'none'\n`);
  console.log(`${shots} photos, ${gift.jar.drops.length} drops`);
}
