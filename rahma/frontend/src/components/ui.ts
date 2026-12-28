// The words on the screen: lines in the world, opened messages, the map and the kept letters.
import gsap from 'gsap';
import { art } from '../interactions/objects';
import type { Environment, Letter, Message, Place, State } from '../messages/source';

export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {}, ...kids: (Node | string)[]) => { const { class: c, ...rest } = props as any; const e = Object.assign(document.createElement(tag), rest); if (c) e.className = c; e.append(...kids); return e; };
const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const tool = (label: string, d: string) => { const b = h('button', { innerHTML: svg(d) }); b.setAttribute('aria-label', label); return b; };
/** Each word is its own box, so the words can come one after another and the Arabic letters stay joined. */
const words = (text: string) => text.split(/\n\s*\n/).map((p) => h('p', {}, ...p.split('\n').flatMap((l, i) => [...(i ? [h('br')] : []), ...l.split(' ').flatMap((w) => [h('span', { class: 'w' }, w), ' '])])));

export class UI {
  readonly things = h('div', { id: 'things' }); readonly canvas = h('canvas', { id: 'view' }); readonly road = h('div', { id: 'road' });
  readonly mute = tool('الصوت', '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="wave" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>');
  readonly mapButton = tool('الخريطة', '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.400"/>'); readonly keptButton = tool('الرسائل اللي لقيتيها', '<path d="M3.500 6.500h17v11h-17zM3.500 7l8.500 6.500L20.500 7"/>');
  readonly back = h('button', { id: 'back', class: 'pill ghost', hidden: true }, 'ارجعي للعالم');
  private count = h('b'); private line = h('p', { id: 'line' }); private cue = h('p', { id: 'cue' }); private wishEl = h('p', { id: 'wish' }); private ask = h('div', { id: 'ask', hidden: true }); private lineTimer: gsap.core.Tween | undefined;
  private sheet = h('dialog', { id: 'sheet' }); private panel = h('dialog', { id: 'panel' });
  readonly tools = h('nav', { id: 'tools', hidden: true });
  onBusy: (busy: boolean) => void = () => { /* The journey sets it. */ };

  constructor() {
    this.line.setAttribute('aria-live', 'polite'); this.wishEl.setAttribute('aria-hidden', 'true'); this.canvas.setAttribute('aria-hidden', 'true'); this.tools.setAttribute('aria-label', 'أدوات الرحلة');
    this.keptButton.append(this.count); this.tools.append(this.mapButton, this.back, h('span', { class: 'pair' }, this.keptButton, this.mute));
    document.body.append(this.canvas, this.road, this.things, this.line, this.cue, this.wishEl, this.ask, this.tools, this.sheet, this.panel);
    for (const d of [this.sheet, this.panel]) d.addEventListener('close', () => { this.onBusy(this.sheet.open || this.panel.open); });
  }
  found(n: number) { this.count.textContent = n ? String(n) : ''; this.count.setAttribute('aria-label', `${n} رسالة`); }

  say(text: string, { big = false, long = 5.6 } = {}) {
    const p = this.line; this.lineTimer?.kill(); const was = p.classList.contains('on'); p.classList.remove('on');
    this.lineTimer = gsap.delayedCall(was ? 0.62 : 0.02, () => { p.textContent = text; p.classList.toggle('big', big); p.classList.add('on'); this.lineTimer = gsap.delayedCall(long, () => p.classList.remove('on')); });
  }
  hush() { this.lineTimer?.kill(); this.line.classList.remove('on'); }
  hint(text: string, long = 8) { this.cue.textContent = text; this.cue.classList.add('on'); gsap.delayedCall(long, () => { if (this.cue.textContent === text) this.cue.classList.remove('on'); }); }
  wish(text: string, x: number, y: number) { const w = this.wishEl; w.textContent = text; w.style.left = `${Math.min(innerWidth - 115, Math.max(115, x))}px`; w.style.top = `${Math.min(innerHeight - 60, Math.max(110, y - 40))}px`; gsap.fromTo(w, { opacity: 0, y: 0 }, { keyframes: [{ opacity: 1, y: -18, duration: 0.5 }, { opacity: 1, y: -70, duration: 2 }, { opacity: 0, y: -110, duration: 1 }], overwrite: true }); }
  /** Big buttons in the world: the start, a secret door, the palace gate. */
  choose(text: string, options: [string, () => void][], icon = '') {
    this.ask.replaceChildren(...(icon ? [h('div', { class: 'ask-art', innerHTML: art(icon) })] : []), ...(text ? [h('p', {}, text)] : []), ...options.map(([t, f], i) => h('button', { class: i ? 'pill ghost' : 'pill', onclick: () => { this.unask(); f(); } }, t)));
    this.ask.hidden = false; gsap.fromTo(this.ask, { opacity: 0 }, { opacity: 1, duration: 1.2, overwrite: true });
  }
  unask() { gsap.killTweensOf(this.ask); this.ask.hidden = true; }
  asking() { return !this.ask.hidden; }

  /** Opens a message inside the world: the object comes near, and the words come out of it. */
  reveal(m: Message, type: string, from?: DOMRect): Promise<void> {
    this.hush(); const s = this.sheet, icon = h('div', { class: 'reveal-art', innerHTML: art(type) }), text = h('div', { class: 'words' }, ...words(m.body)), next = h('button', { class: 'pill' }, 'كملي الرحلة');
    s.className = `reveal as-${m.as}`; s.replaceChildren(h('div', { class: 'reveal-in' }, icon, ...(m.title ? [h('h2', { id: 'sheet-h' }, m.title)] : []), text, next)); if (m.title) { s.setAttribute('aria-labelledby', 'sheet-h'); s.removeAttribute('aria-label'); } else { s.setAttribute('aria-label', 'رسالة'); s.removeAttribute('aria-labelledby'); }
    return new Promise((done) => {
      this.onBusy(true); s.showModal(); s.scrollTop = 0; const w = text.querySelectorAll('.w'), pace = Math.min(0.09, 5.5 / w.length);
      const t = gsap.timeline(); t.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.7 });
      if (from) { const r = icon.getBoundingClientRect(); t.fromTo(icon, { x: from.x + from.width / 2 - r.x - r.width / 2, y: from.y + from.height / 2 - r.y - r.height / 2, scale: from.width / r.width }, { x: 0, y: 0, scale: 1, duration: 1.1, ease: 'power3.out' }, 0); }
      t.fromTo(w, { opacity: 0, y: 12, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8, stagger: pace, clearProps: 'filter,transform' }, 0.55).fromTo(next, { opacity: 0 }, { opacity: 1, duration: 0.8 }, '>-0.3');
      const born = performance.now(), end = () => { if (s.open) gsap.to(s, { opacity: 0, duration: 0.45, onComplete: () => s.close() }); };
      next.onclick = end; s.onclick = (e: MouseEvent) => { if ((e.target as Element).closest('button')) return; if (t.progress() < 1) t.progress(1); else if (performance.now() - born > 1200 && m.as === 'whisper') end(); };
      s.addEventListener('close', () => { t.kill(); done(); }, { once: true });
    });
  }
  letter(l: Letter, voice: (playing: boolean) => void): Promise<void> {
    this.hush(); const s = this.sheet; s.className = 'letter'; s.setAttribute('aria-labelledby', 'sheet-h'); s.removeAttribute('aria-label');
    const body = h('div', { class: 'letter-body', innerHTML: l.html }), hidden = h('div', { class: 'words hidden-words', hidden: true }), end = h('button', { class: 'pill' }, 'ارجعي للعالم');
    // "Animated writing": the lines of the letter appear while she reads down.
    const parts = [...body.children] as HTMLElement[]; const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); gsap.fromTo(e.target, { opacity: 0, y: 18, filter: 'blur(5px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.5, clearProps: 'filter,transform' }); } }), { root: s, threshold: 0.08 });
    parts.forEach((p) => { p.style.opacity = '0'; seen.observe(p); });
    const extra: Node[] = []; if (l.photo) extra.push(h('img', { src: l.photo, alt: 'صورة مع الرسالة', class: 'letter-photo' }));
    const a = l.voice ? new Audio(l.voice) : null; if (a) { const b = h('button', { class: 'pill ghost' }, 'اسمعي صوته'); b.onclick = () => { if (a.paused) a.play().catch(() => { b.textContent = 'ما اشتغل الصوت'; }); else a.pause(); }; a.onplay = () => { b.textContent = 'وقفي الصوت'; voice(true); }; a.onpause = () => { b.textContent = a.ended ? 'اسمعيه مرة ثانية' : 'كملي السماع'; voice(false); }; extra.push(b); }
    const more = l.hidden ? [h('button', { class: 'more', innerHTML: art('star'), onclick: (e: MouseEvent) => { (e.currentTarget as HTMLElement).remove(); hidden.hidden = false; hidden.replaceChildren(...words(l.hidden)); gsap.fromTo(hidden.querySelectorAll('.w'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.09, duration: 0.9 }); hidden.scrollIntoView({ behavior: 'smooth', block: 'center' }); } })] : []; more[0]?.setAttribute('aria-label', 'سر صغير بعد الرسالة');
    s.replaceChildren(h('article', {}, h('h2', { id: 'sheet-h' }, l.title), ...extra, body, h('p', { class: 'sign' }, l.signature), ...more, hidden, end));
    return new Promise((done) => { this.onBusy(true); s.showModal(); s.scrollTop = 0; gsap.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 1.6 }); s.onclick = null; end.onclick = () => gsap.to(s, { opacity: 0, duration: 0.6, onComplete: () => s.close() }); s.addEventListener('close', () => { a?.pause(); voice(false); seen.disconnect(); done(); }, { once: true }); });
  }
  private openPanel(title: string, ...kids: Node[]) { const close = h('button', { class: 'pill' }, 'كملي الرحلة'); close.onclick = () => this.panel.close(); this.panel.setAttribute('aria-labelledby', 'panel-h'); this.panel.replaceChildren(h('h2', { id: 'panel-h' }, title), ...kids, close); this.onBusy(true); if (!this.panel.open) this.panel.showModal(); this.panel.scrollTop = 0; gsap.fromTo(this.panel, { opacity: 0 }, { opacity: 1, duration: 0.4 }); }
  map(envs: Environment[], places: Place[], st: State, here: string, go: (slug: string) => void, settings: Node) {
    const row = (e: Environment) => {
      const mine = places.filter((p) => p.env === e.slug), f = mine.reduce((n, p) => n + (st.places[p.id]?.[0] ?? 0), 0), all = mine.reduce((n, p) => n + (st.places[p.id]?.[1] ?? 0), 0), locked = e.kind === 'room' && !st.open.includes(e.slug);
      const b = h('button', { class: 'place', disabled: locked }, h('strong', {}, locked ? 'مكان سري' : e.title), h('span', {}, locked ? (st.left[e.slug] ? `ينفتح بعد ${st.left[e.slug]} اكتشاف` : 'مفتاحه مخبّى في مكان مريتي فيه') : e.description), h('em', {}, locked ? '' : e.slug === here ? 'إنتِ هنا' : `${f} من ${all}`)); b.onclick = () => { this.panel.close(); go(e.slug); }; return b;
    };
    this.openPanel('وين ودك تروحين؟', h('div', { class: 'places' }, ...envs.filter((e) => e.kind === 'world').map(row)), h('h3', {}, 'الأماكن السرية'), h('div', { class: 'places' }, ...envs.filter((e) => e.kind === 'room').map(row)), settings);
  }
  kept(list: Message[]) {
    this.openPanel('رسائلك', list.length ? h('div', { class: 'kept' }, ...list.map((m) => { return m.title || m.body.includes('\n') ? h('details', {}, h('summary', {}, m.title || m.body.split('\n')[0]), h('p', {}, m.body)) : h('p', { class: 'short' }, m.body); })) : h('p', { class: 'muted' }, 'ما لقيتي رسائل إلى الآن. المسي أي شي يلمع في طريقك.'));
  }
  error(text: string) { this.hint(text, 6); }
  fade() { gsap.fromTo(this.line, { opacity: 0 }, { opacity: 1, clearProps: 'opacity' }); }
}
