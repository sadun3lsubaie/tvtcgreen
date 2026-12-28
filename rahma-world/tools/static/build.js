// Builds the static version of the gift from a running installation. No PHP is necessary on the host.
// BASE=http://127.0.0.1:8080/gift ACCESS_PASS=... GIFT_PASS=... OUT=folder node tools/static/build.js
// The words are encrypted with GIFT_PASS (AES-256-GCM, PBKDF2 with 600000 rounds). Photographs stay readable files.
const { request } = require('playwright'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { BASE, ACCESS_PASS, GIFT_PASS, OUT } = process.env, assets = path.join(__dirname, '../../public/assets');
if (!BASE || !ACCESS_PASS || !GIFT_PASS || GIFT_PASS.length < 8 || !OUT) throw new Error('Set BASE, ACCESS_PASS, GIFT_PASS (8 characters or more) and OUT');
const root = new URL(BASE).pathname.replace(/\/$/, '');
const one = (s, re, name) => { const m = s.match(re); if (!m) throw new Error(`Not found: ${name}`); return m; };
// Links in the pages become relative links to the copied files.
const local = (s) => s.replaceAll(`${root}/public/assets/`, '').replace(/((?:css|js|images)\/[^"?\s]+)\?v=\d+/g, '$1');

const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'";

(async () => {
  if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) throw new Error(`${OUT} is not empty`);
  for (const d of ['css', 'js', 'images', 'fonts']) fs.cpSync(`${assets}/${d}`, `${OUT}/${d}`, { recursive: true });
  for (const f of ['js/admin.js', 'css/admin.css']) fs.rmSync(`${OUT}/${f}`);
  fs.copyFileSync(path.join(__dirname, 'gate.js'), `${OUT}/js/gate.js`);
  fs.mkdirSync(`${OUT}/media`);

  const web = await request.newContext(), gate = await (await web.get(`${BASE}/login`)).text();
  const world = await (await web.post(`${BASE}/login`, { form: { _csrf: one(gate, /name="_csrf" value="(\w+)"/, 'form key')[1], password: ACCESS_PASS } })).text();
  const headers = { Accept: 'application/json', 'X-CSRF-Token': one(world, /"csrf":"(\w+)"/, 'the world page')[1] };
  const api = async (name, form) => {
    const res = await (form ? web.post(`${BASE}/api/${name}`, { headers, form }) : web.get(`${BASE}/api/${name}`, { headers })), data = await res.json();
    if (!data.ok) throw new Error(`${name}: ${data.error}`);
    return data;
  };
  const sections = JSON.parse(one(world, /"sections":(\[[^\]]*\])/, 'sections')[1]);
  const gift = { sections, reasons: await api('reasons'), right: {}, messages: {} };
  // Three rounds give the correct answers and the three messages.
  for (const level of ['learn', 'low', 'mid', 'high']) {
    const { questions } = await api('game/start', { go: 1 });
    gift.questions = questions;
    for (const [i, q] of questions.entries()) {
      const good = gift.right[q.id], bad = q.answers.find((a) => a.id !== good).id;
      const use = level === 'high' || (level === 'mid' && i < Math.ceil(questions.length / 2)) ? good : bad;
      gift.right[q.id] = (await api('game/answer', { question: q.id, answer: use })).correctId;
    }
    const end = await api('game/finish', { go: 1 });
    if (level !== 'learn') gift.messages[level] = end.message;
    gift.reward = end.reward;
  }
  for (const section of sections) await api('visit', { section });
  gift.surprise = await api('surprise');

  gift.html = local(one(world, /<body[^>]*>([\s\S]*)<\/body>/, 'body')[1])
    .replace(/<form method="post"[\s\S]*?<\/form>/g, '').replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
    .replace(/<script (?!type="application\/json")[^>]*><\/script>/g, '')
    .replace(/"csrf":"\w+"/, '"csrf":""').replace(/"base":"[^"]*"/, '"base":""');
  let text = JSON.stringify(gift), n = 0;
  for (const key of new Set([...text.matchAll(/\/media\/([a-f0-9]{32})/g)].map((m) => m[1]))) {
    const res = await web.get(`${BASE}/media/${key}`), kind = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a' }[res.headers()['content-type'].split(';')[0]];
    if (!res.ok() || !kind) throw new Error(`media ${key}`);
    const name = `media/${++n}.${kind}`; fs.writeFileSync(`${OUT}/${name}`, await res.body());
    const slash = root.replaceAll('/', '\\\\?/');
    text = text.replace(new RegExp(`${slash}\\\\?/media\\\\?/${key}(\\?thumb=1)?`, 'g'), name);
  }
  if (root && text.includes(root + '/')) throw new Error('A link to the installation stays in the pages');

  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), key = crypto.pbkdf2Sync(GIFT_PASS.normalize('NFKC').trim(), salt, 600000, 32, 'sha256');
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  fs.writeFileSync(`${OUT}/gift.bin`, Buffer.concat([salt, iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]));

  const page = local(gate).replace(/<form class="lang"[\s\S]*?<\/form>/, '').replace(/ nonce="[^"]*"/g, '').replace(/<input type="hidden"[^>]*>/, '').replace(/ method="post" action="[^"]*"/, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace('</form>', '<p class="gate-error" id="gate-error" role="alert" data-wrong="مو هذي الكلمة. جربي مرة ثانية." data-net="الاتصال ضعيف. حاولي مرة ثانية." hidden></p></form>')
    // Some hosts ignore _headers, so the page holds the same rules.
    .replace(/<head>/, `<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="referrer" content="no-referrer">`)
    .replace('</head>', '<meta property="og:title" content="RAHMA ♡"><meta property="og:description" content="فيه عالم صغير انبنى لك."></head>')
    .replace('</body>', '<script type="module" src="js/gate.js"></script></body>');
  fs.writeFileSync(`${OUT}/index.html`, page);
  fs.writeFileSync(`${OUT}/robots.txt`, 'User-agent: *\nDisallow: /\n');
  fs.writeFileSync(`${OUT}/_headers`, `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
`);
  console.log(`${n} media files, ${gift.reasons.reasons.length} reasons, ${gift.questions.length} questions`);
})().catch((e) => { console.error(e.message); process.exit(1); });
