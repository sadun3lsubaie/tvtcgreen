// The journey: one flight that does not stop. A scroll moves her, a finger turns the view, the words come alone.
import gsap from 'gsap';
import Lenis from 'lenis';
import { clamp, smooth, uTime } from './core';
import { Engine, follow } from './engine';
import type { Quality } from './engine';
import { Objects } from '../interactions/objects';
import { UI, h } from '../components/ui';
import * as sound from '../audio/sound';
import type { Environment, Place, Source, State, World } from '../messages/source';

const LONG = 150, GATE = 112, MID = 6000;
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k: string, x: string) => { try { localStorage.setItem(k, x); } catch { /* Private mode. */ } };

export class Journey {
  private ui = new UI(); private engine: Engine | null = null; private objects: Objects; private state: State; private lenis: Lenis;
  private cur: string; private local = 0; private travel = 0; private next: string | null = null; private nextLocal = 0; private melt = 0; private from: { slug: string; local: number } | null = null;
  private speed = 0; private push = 0; private yaw = 0; private pitch = 0; private toYaw = 0; private toPitch = 0; private down = false; private busy = false; private flying = false; private said = -1; private gate = false; private waiting = false;
  private tiltX = 0; private tiltY = 0; private base: [number, number] | null = null; private sang = false; private burst = false; private x = 0; private y = 0; private moved = 0; private lastNote = 0; private beatAt = 0; private wish = 0; private scroll = MID; private calm: boolean; private last = 0; private byName: Map<string, Environment>;

  constructor(private w: World, private source: Source, letterFirst: boolean) {
    this.byName = new Map(w.environments.map((e) => [e.slug, e])); this.state = w.state; this.cur = this.worlds()[0]?.slug ?? 'shore'; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches || w.settings.motion === 'light';
    const want = read('rahma-quality') ?? w.settings.quality;
    if (want !== 'still') try { this.engine = new Engine(this.ui.canvas, want as Quality, { ar: w.settings.name_ar, en: w.settings.name_en }, () => this.still()); this.engine.load(this.cur); } catch { this.engine = null; }
    if (!this.engine) this.still();
    this.objects = new Objects(this.ui.things, w.locations, (p, el) => { this.touchObject(p, el); }); this.objects.state(this.state); this.ui.found(this.state.found);
    sound.setup(w.audio, w.settings.sound !== 'off');
    history.scrollRestoration = 'manual'; this.lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 }); this.center();
    this.lenis.on('scroll', (l: Lenis) => { const d = l.scroll - this.scroll; this.scroll = l.scroll; if (!this.busy && this.flying && Math.abs(d) < 1500) this.push += d * 0.021; });
    this.ui.onBusy = (b) => { this.busy = b; if (b) this.lenis.stop(); else this.lenis.start(); };
    this.listen(); this.buttons(); requestAnimationFrame((t) => this.frame(t));
    if (letterFirst && this.byName.has('palace')) { this.begin(); this.cur = 'palace'; this.local = GATE - 20; } else this.opening();
  }
  private worlds() { return this.w.environments.filter((e) => e.kind === 'world'); }
  private still() { this.engine = null; document.body.classList.add('still'); }
  private center() { this.scroll = MID; this.lenis.scrollTo(MID, { immediate: true, force: true }); }

  // The opening
  private opening() {
    const o = this.w.settings.opening, again = this.state.found > 0; if (this.engine) gsap.to(this.engine.dim, { value: 0.75, duration: 3 });
    const ready = () => { t.kill(); skip.remove(); this.ui.hush(); this.ui.choose(again ? 'اشتاق لك المكان' : '', [[this.w.settings.start_button, () => this.begin()], ...(again && read('rahma-place') && this.byName.has(read('rahma-place')!) ? [['كملي من وين وقفتي', () => { this.begin(); this.go(read('rahma-place')!); }] as [string, () => void]] : [])]); this.ui.say(this.w.settings.name_ar, { big: true, long: 600 }); };
    const skip = h('button', { id: 'skip', class: 'pill ghost', onclick: () => ready() }, 'تخطي'); document.body.append(skip);
    const t = gsap.timeline({ onComplete: ready }); (again ? [] : o).forEach((l, i) => t.call(() => this.ui.say(l, { big: i === 0, long: 3.4 }), undefined, 1 + i * 4.4)); t.to({}, { duration: again ? 0.6 : 3.8 });
  }
  private begin() {
    sound.start(); sound.go(this.cur); sound.drop(); this.flying = true; this.ui.hush(); this.ui.tools.hidden = false; this.source.visit(this.cur); if (this.engine) { gsap.to(this.engine.dim, { value: 1, duration: 3 }); gsap.to(this.engine.s.uBurst, { value: 1, duration: this.calm ? 1.2 : 3.2, ease: 'power1.in' }); } if (read('rahma-tilt') === '1') this.tilt();
    const first = this.w.locations.find((p) => p.env === this.cur); if (first) this.local = Math.max(0, first.at - 24); this.said = 0;
    this.ui.hint('مرري الشاشة وتقدمي، وحركي إصبعك يمين ويسار. وإذا تركتيها، العالم يمشي فيك.', 11);
    gsap.fromTo(this, { toPitch: -0.2 }, { toPitch: 0, duration: 5, ease: 'sine.inOut' });
  }

  // Input
  private listen() {
    const at = (x: number, y: number) => { const dx = x - this.x, dy = y - this.y; this.x = x; this.y = y; this.moved += Math.abs(dx) + Math.abs(dy); if (!this.down) return; this.toYaw = clamp(this.toYaw + dx * 0.0024, -0.6, 0.6); this.toPitch = clamp(this.toPitch + dy * 0.0006, -0.2, 0.25); if (this.moved > 80 && uTime.value - this.lastNote > 0.34) { this.moved = 0; this.lastNote = uTime.value; this.aim(0.6); this.engine?.spark(0.6); sound.note(Math.round((1 - y / innerHeight) * 9), 0, 0.04); } };
    let sx = 0, sy = 0;
    const press = (x: number, y: number) => { this.x = sx = x; this.y = sy = y; this.moved = 0; this.down = true; }, free = (x: number, y: number, el: EventTarget | null) => { this.down = false; if (this.flying && !this.busy && Math.hypot(x - sx, y - sy) < 9 && !(el as Element | null)?.closest?.('button,dialog,a,input,select')) this.tap(); };
    addEventListener('touchstart', (e) => { if (this.flying) sound.start(); press(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    addEventListener('touchmove', (e) => at(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    addEventListener('touchend', (e) => free(e.changedTouches[0].clientX, e.changedTouches[0].clientY, e.target), { passive: true }); addEventListener('touchcancel', () => { this.down = false; });
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') press(e.clientX, e.clientY); }); addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') at(e.clientX, e.clientY); }); addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') free(e.clientX, e.clientY, e.target); });
    addEventListener('keydown', (e) => { if (this.busy || !this.flying || (e.target as Element).closest('dialog')) return; if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.push += e.key === 'ArrowUp' ? 5 : -5; } if (e.key === 'ArrowLeft') this.toYaw = clamp(this.toYaw + 0.1, -0.6, 0.6); if (e.key === 'ArrowRight') this.toYaw = clamp(this.toYaw - 0.1, -0.6, 0.6); });
    document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));
  }
  /** She moves the phone, and the view moves with it. iPhone asks for permission, and only after a touch. */
  private async tilt() {
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try { if (D.requestPermission && (await D.requestPermission()) !== 'granted') { keep('rahma-tilt', '0'); return; } } catch { return; }
    keep('rahma-tilt', '1'); addEventListener('deviceorientation', this.lean);
  }
  private lean = (e: DeviceOrientationEvent) => { if (e.gamma === null || e.beta === null) return; const side = innerWidth > innerHeight, a = side ? e.beta : e.gamma, b = side ? e.gamma : e.beta; this.base ??= [a, b]; this.base[0] += (a - this.base[0]) * 0.004; this.base[1] += (b - this.base[1]) * 0.004; this.tiltX = clamp((this.base[0] - a) * 0.011, -0.4, 0.4); this.tiltY = clamp((b - this.base[1]) * 0.008, -0.22, 0.22); };
  private aim(k: number) { this.engine?.point(this.x / innerWidth * 2 - 1, 1 - this.y / innerHeight * 2, k); }
  private tap() {
    this.aim(1); this.engine?.spark(1.3); if (this.engine?.ripple() && ['shore', 'whispers', 'palace', 'secret'].includes(this.cur)) sound.drop(); sound.note(Math.round((1 - this.y / innerHeight) * 9) + 1, 0, 0.1);
    const wishes = this.w.settings.wishes; if (this.cur === 'thousand' && wishes.length) this.ui.wish(wishes[this.wish++ % wishes.length], this.x, this.y);
  }
  private buttons() {
    const m = this.ui.mute, show = () => m.setAttribute('aria-pressed', String(sound.state().on)); show(); m.onclick = () => { sound.start(); sound.toggle(); show(); };
    this.ui.keptButton.onclick = () => { this.source.kept().then((l) => this.ui.kept(l)).catch((e) => this.ui.error(e.message)); };
    this.ui.back.onclick = () => this.leaveRoom();
    this.ui.mapButton.onclick = () => {
      const vol = h('input', { type: 'range', min: '0', max: '100', value: String(sound.state().on ? sound.state().volume * 100 : 0), oninput: () => { sound.start(); sound.setVolume(Number(vol.value) / 100); show(); } });
      const q = h('select', { onchange: () => { keep('rahma-quality', q.value); location.reload(); } }, ...[['auto', 'تلقائي'], ['high', 'أعلى جودة'], ['light', 'خفيف، يوفر البطارية'], ['still', 'بسيط، بدون ثلاثي الأبعاد']].map(([v, t]) => h('option', { value: v }, t))); q.value = read('rahma-quality') ?? this.w.settings.quality;
      const box = h('fieldset', { class: 'settings' }, h('label', {}, 'مستوى الصوت', vol), h('label', {}, 'شكل العالم', q));       if ('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches) { const b = h('button', { class: 'pill ghost', onclick: () => { if (this.base || read('rahma-tilt') === '1') { keep('rahma-tilt', '0'); removeEventListener('deviceorientation', this.lean); this.base = null; this.tiltX = this.tiltY = 0; b.textContent = 'شوفي العالم بحركة الجوال'; } else { this.tilt(); b.textContent = 'وقفي حركة الجوال'; } } }, read('rahma-tilt') === '1' ? 'وقفي حركة الجوال' : 'شوفي العالم بحركة الجوال'); box.append(b); }
      if (this.source.leave) box.append(h('button', { class: 'pill ghost', onclick: () => this.source.leave!() }, 'اقفلي العالم'));
      this.ui.map(this.w.environments, this.w.locations, this.state, this.cur, (s) => this.go(s), box);
    };
  }

  // Discoveries
  private async touchObject(p: Place, el: HTMLElement) {
    if (this.busy || this.next) return; this.busy = true; const box = el.getBoundingClientRect(); this.x = box.x + box.width / 2; this.y = box.y + box.height / 2; this.aim(1); this.engine?.spark(2); sound.secret();
    try {
      const before = this.state, r = await this.source.open(p.id); this.state = r.state; this.objects.state(r.state); this.ui.found(r.state.found);
      await this.ui.reveal(r.message, p.type, box);
      const fresh = this.w.environments.find((e) => e.kind === 'room' && r.state.open.includes(e.slug) && !before.open.includes(e.slug));
      if (fresh) { sound.gate(); this.ui.choose(`انفتح لك مكان سري: ${fresh.title}`, [['ادخلي', () => this.go(fresh.slug)], ['بعدين', () => { /* The map keeps it. */ }]], 'door'); }
    } catch (e) { this.busy = false; this.lenis.start(); this.ui.error((e as Error).message); }
  }

  // Travel between places
  go(slug: string) {
    if (this.next || slug === this.cur || !this.byName.has(slug)) return; this.ui.unask(); const room = this.byName.get(slug)!.kind === 'room';
    if (room && this.byName.get(this.cur)?.kind === 'world') this.from = { slug: this.cur, local: this.local }; this.start(slug, 0);
  }
  private leaveRoom() { const f = this.from ?? { slug: this.worlds()[0].slug, local: 0 }; this.from = null; this.ui.unask(); this.start(f.slug, f.local); }
  private start(slug: string, local: number) { this.next = slug; this.nextLocal = local; this.melt = 0; this.ui.hush(); this.engine?.load(slug); sound.go(slug); sound.dive(); }
  private arrive() {
    const e = this.byName.get(this.next!)!, resumed = this.nextLocal > 5; this.cur = e.slug; this.local = this.nextLocal; this.next = null; this.melt = 0; this.gate = false; this.waiting = false; this.said = resumed ? this.lineAt() : -1; if (this.engine) { gsap.killTweensOf(this.engine.s.uBurst); this.engine.s.uDoor.value = 0; this.engine.s.uBurst.value = e.slug === 'shore' ? 1 : 0; } this.sang = false; this.burst = false;
    this.ui.back.hidden = e.kind !== 'room'; if (e.kind === 'world') keep('rahma-place', e.slug); this.source.visit(e.slug); document.body.dataset.place = e.slug; this.ui.say(e.title, { big: true, long: 3.6 }); if (!resumed && e.welcome) gsap.delayedCall(4.4, () => { if (this.cur === e.slug && !this.busy) this.ui.say(e.welcome); });
  }
  private after() { const w = this.worlds(), i = w.findIndex((e) => e.slug === this.cur); return w[(i + 1) % w.length].slug; }
  private lineAt() { const n = this.byName.get(this.cur)?.whispers.length ?? 0; return Math.floor((this.local - 34) / (98 / Math.max(1, n))); }

  // The palace
  private async atGate() {
    this.waiting = true; this.ui.hush(); const left = this.state.left.palace;
    if (this.state.open.includes('palace')) { this.ui.choose('الباب عرفك من أول خطوة', [['افتحي الباب', () => { this.openDoor(); }]], 'door'); return; }
    const missing = this.w.locations.find((p) => { const s = this.state.places[p.id]; return s && s[0] === 0 && this.state.open.includes(p.env); });
    this.ui.choose(left ? `باقي للباب ${left} من الأسرار، وينفتح لك` : 'الباب ينتظر سر واحد بعد', [['دليني على سر', () => { if (missing) this.jump(missing); else this.start(this.after(), 0); }], ['كملي الرحلة', () => this.start(this.after(), 0)]], 'door');
  }
  private jump(p: Place) { if (this.byName.get(p.env)!.kind === 'room') { this.go(p.env); return; } if (p.env === this.cur) { this.local = Math.max(0, p.at - 26); this.waiting = false; return; } this.start(p.env, Math.max(0, p.at - 26)); }
  private async openDoor() {
    this.busy = true; sound.gate();
    try {
      const l = await this.source.letter(); if (this.engine) { await gsap.to(this.engine.s.uDoor, { value: 1, duration: this.calm ? 1.2 : 4, ease: 'power2.inOut' }); await gsap.to(this.engine.dim, { value: 0.42, duration: 1.2 }); }
      sound.go('lastenvelope'); sound.melody(); await this.ui.letter(l, (p) => sound.quiet(p)); keep('rahma-letter', '1');
    } catch (e) { this.busy = false; this.lenis.start(); this.ui.error((e as Error).message); }
    if (this.engine) gsap.to(this.engine.dim, { value: 1, duration: 2 }); this.gate = true; this.start(this.after(), 0);
  }

  private hand = false; private at = gsap.ticker.time;
  private frame(now: number) {
    if (!this.hand) requestAnimationFrame((t) => { if (!this.hand) this.frame(t); }); this.lenis.raf(now); const real = (now - (this.last || now)) / 1000, dt = Math.min(0.05, real); this.last = now; if (document.hidden) return;
    uTime.value += dt; const s = this.engine?.s, palace = this.cur === 'palace';
    // A new object that is near slows the flight. At the gate the flight waits for her.
    const near = this.objects.frame(this.cur, this.local, this.flying && !this.next && !this.ui.asking() ? 1 : 0, (x, y, d) => this.engine ? this.engine.project(x, y, d) : [(x + 1) / 2 * innerWidth, (1 - y) / 2 * innerHeight]);
    let goal = !this.flying ? 1 : this.busy || this.ui.asking() ? 0.35 : near ? 1.1 : 2.7; if (this.calm) goal *= 0.7; if (palace && this.local >= GATE && !this.gate) goal = 0;
    this.speed = follow(this.speed, goal, 1.6, dt); const pushed = this.push * (1 - Math.exp(-dt * 7)); this.push -= pushed; const step = this.speed * dt + (this.busy || this.ui.asking() ? 0 : pushed); this.travel += step;
    if (this.flying && !(this.busy && palace)) this.local += this.busy || this.ui.asking() ? 0 : step;
    if (this.local < -6 && !this.next && this.flying) { const w = this.worlds(), i = w.findIndex((e) => e.slug === this.cur); if (i > 0) this.start(w[i - 1].slug, LONG - 40); else this.local = 0; }
    if (palace && this.local >= GATE) { this.local = this.gate ? this.local : GATE; if (!this.waiting && !this.gate && !this.busy && !this.next) this.atGate(); }
    if (this.waiting && palace && !this.ui.asking() && !this.busy && this.local < GATE - 6) this.waiting = false;
    if (this.local >= LONG && !this.next && !this.busy && this.flying) { if (this.byName.get(this.cur)?.kind === 'room') this.leaveRoom(); else this.start(this.after(), 0); }
    if (this.next) { this.melt += dt / (this.calm ? 2 : 3.4); if (this.melt >= 1) this.arrive(); }

    if (this.flying && !this.busy && !this.next && !this.ui.asking() && !(palace && this.local >= GATE)) { const i = this.lineAt(), l = this.byName.get(this.cur)?.whispers ?? []; if (i > this.said && i < l.length && i >= 0) { this.said = i; this.ui.say(l[i]); } }
    if (!this.lenis.isScrolling && !this.down && Math.abs(this.scroll - MID) > 2200 && !this.busy) this.center();

    if (this.engine && s) {
      if (!this.down) { this.toYaw *= 1 - dt * 0.35; if (this.local > 40) this.toPitch *= 1 - dt * 0.35; } this.yaw = follow(this.yaw, this.toYaw, 3, dt); this.pitch = follow(this.pitch, this.toPitch, 3, dt); this.engine.look(this.yaw + this.tiltX, this.pitch + this.tiltY, this.calm ? 0 : 1);
      if (this.down) this.aim(0.35); s.uPress.value = follow(s.uPress.value, this.down && !this.busy ? 1 : 0, this.down ? 6 : 1.6, dt); s.uTravel.value = this.travel % 6000; s.uLocal.value = this.local; s.uNear.value = clamp(this.local / LONG); s.uGather.value = smooth(20, 46, this.local) * (1 - smooth(136, LONG, this.local)); s.uOpen.value = follow(s.uOpen.value, this.state.open.includes('palace') ? 1 : 0, 1, dt);
      const heart = this.cur === 'lastenvelope'; s.uHold.value = follow(s.uHold.value, heart && this.down ? 1 : 0, 1, dt); if (uTime.value - this.beatAt > 1.15 - s.uHold.value * 0.5) { this.beatAt = uTime.value; if (heart && !this.busy) sound.beat(0.3 + s.uHold.value * 0.3); }
      if (heart && s.uHold.value > 0.93 && !this.burst) { this.burst = true; sound.melody(); gsap.timeline({ onComplete: () => { this.burst = false; } }).to(s.uBurst, { value: 1, duration: 2.6, ease: 'power2.out' }).to(s.uBurst, { value: 0, duration: 3.4, ease: 'power2.inOut' }); }
      if (this.cur === 'ocean' && !this.sang && this.local > 66 && this.local < 90) { this.sang = true; sound.whale(); }
      const b = uTime.value - this.beatAt; s.uBeat.value = Math.exp(-b * 7) * Math.min(1, b * 14) * 1.5 + (b > 0.24 ? Math.exp(-(b - 0.24) * 7) * 0.6 : 0);
      const dive = this.next ? Math.sin(clamp(this.melt) * Math.PI) : 0, wet = (this.cur === 'ocean' ? 1 - clamp(this.melt) : 0) + (this.next === 'ocean' ? clamp(this.melt) : 0);
      this.engine.draw(this.cur, this.next, clamp(this.melt), dt, real, this.calm ? 0 : Math.max(dive, clamp(Math.abs(this.push) * 0.012, 0, 0.22)), this.calm ? 0 : wet);
    }
    sound.music(uTime.value);
  }
  /** For the tests. It shows numbers only, never the words. */
  test = { step: (ms: number) => { if (!this.hand) { this.hand = true; gsap.ticker.sleep(); } this.frame(this.last + ms); gsap.updateRoot((this.at += ms / 1000)); }, at: (slug: string, local: number) => { this.cur = slug; this.local = local; this.next = null; this.said = this.lineAt(); this.waiting = false; this.gate = false; this.ui.unask(); document.body.dataset.place = slug; if (this.engine) gsap.killTweensOf(this.engine.s.uBurst); if (this.engine) this.engine.s.uBurst.value = slug === 'shore' ? 1 : 0; }, next: () => this.start(this.after(), 0), info: () => ({ cur: this.cur, local: Math.round(this.local), next: this.next, busy: this.busy, found: this.state.found, open: this.state.open, ...(this.engine?.info() ?? {}) }) };
}
