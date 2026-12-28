// The things she can touch. They are real buttons, so a finger, a keyboard and VoiceOver can use them.
import { clamp, smooth } from '../world/core';
import type { Place, State } from '../messages/source';

let shared = '';
// The colours stand in one place that is always drawn. Safari and Chrome do not use a gradient from a hidden button.
const G = (id: string, a: string, b: string, c: string) => { shared += `<radialGradient id="${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`; return ''; };
const petals = (n: number, r: number, w: number, h: number, f: string, turn = 0) => Array.from({ length: n }, (_, i) => `<ellipse cx="50" cy="${50 - r}" rx="${w}" ry="${h}" fill="${f}" transform="rotate(${i * 360 / n + turn} 50 50)"/>`).join('');
const HEART = 'M50 82C18 60 14 40 22 28c8-11 22-9 28 3 6-12 20-14 28-3 8 12 4 32-28 54z';
const ART: Record<string, string> = {
  bottle: `${G('ga', '#eafffb', '#7fd9d2', '#2c7f8c')}<g transform="rotate(24 50 50)"><path d="M43 8h14v17c0 6 13 10 13 25v32c0 7-5 10-11 10H41c-6 0-11-3-11-10V50c0-15 13-19 13-25z" fill="url(#ga)" fill-opacity=".58" stroke="#e3fffb" stroke-width="1.6"/><rect x="42" y="2" width="16" height="11" rx="3" fill="#a9714c"/><rect x="40" y="46" width="20" height="38" rx="4" fill="#ffeccb"/><path d="M40 63h20" stroke="#e2607c" stroke-width="4"/><path d="M36 50v28" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/></g>`,
  pearl: `${G('gb', '#fff', '#ffe2ea', '#a68bc9')}${G('gb2', '#ffd9cf', '#d97f93', '#7b3a68')}<path d="M8 56c4 26 24 34 42 34s38-8 42-34c-14 9-70 9-84 0z" fill="url(#gb2)"/><path d="M8 54C14 22 34 10 50 10s36 12 42 44c-22-12-62-12-84 0z" fill="url(#gb2)" opacity=".72"/><circle cx="50" cy="54" r="17" fill="url(#gb)"/><circle cx="44" cy="47" r="4" fill="#fff"/>`,
  shell: `${G('gc', '#fff3e4', '#ffb99c', '#c8567a')}<path d="M50 90c-8 0-10-5-11-9C16 74 6 52 12 34 20 14 36 8 50 8s30 6 38 26c6 18-4 40-27 47-1 4-3 9-11 9z" fill="url(#gc)"/><path d="M50 82V12M43 80 27 17M57 80 73 17M38 78 13 36M62 78 87 36" stroke="#a83e64" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>`,
  flower: `${G('gd', '#ffe1ea', '#ff7fa2', '#a81f56')}${petals(7, 25, 14, 21, 'url(#gd)')}${petals(6, 15, 11, 15, '#ffb0c4', 26)}<circle cx="50" cy="50" r="9" fill="#ffe3a0"/>`,
  light: `${G('ge', '#fff', '#ffe7bd', '#ff9f7a')}<circle cx="50" cy="50" r="13" fill="url(#ge)"/><path d="M50 12v14M50 74v14M12 50h14M74 50h14M24 24l9 9M67 67l9 9M76 24l-9 9M33 67l-9 9" stroke="#fff1cf" stroke-width="2.6" stroke-linecap="round"/>`,
  letter: `${G('gf', '#fffaf0', '#ffe3cf', '#e7a69a')}<rect x="10" y="24" width="80" height="54" rx="6" fill="url(#gf)"/><path d="M12 28l38 30 38-30" fill="none" stroke="#c0647a" stroke-width="2.6"/><path d="M50 67c-9-6-10-12-7-15 3-3 6-1 7 2 1-3 4-5 7-2 3 3 2 9-7 15z" fill="#d63d64"/>`,
  heart: `${G('gg', '#ffd5dc', '#ff5f83', '#b3154c')}<path d="${HEART}" fill="url(#gg)"/><path d="M28 38c1-6 6-9 11-7" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  star: `${G('gh', '#fff', '#fff0c9', '#ffb877')}<path d="M50 4c4 30 16 42 46 46-30 4-42 16-46 46-4-30-16-42-46-46 30-4 42-16 46-46z" fill="url(#gh)"/>`,
  leaf: `<path d="M50 96C50 66 46 40 24 18M50 72c4-20 14-32 30-40M46 52C36 46 26 44 14 48" fill="none" stroke="#c98d7e" stroke-width="3.4" stroke-linecap="round"/>${[[24, 16], [80, 30], [14, 48], [50, 38], [66, 48], [34, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.500" fill="#fff0bf"/><circle cx="${x}" cy="${y}" r="12" fill="#ffd27d" opacity=".28"/>`).join('')}`,
  fountain: `${G('gi', '#fff', '#a9ecff', '#5e8fe0')}<path d="M50 60C46 34 28 22 16 40M50 60c4-26 22-38 34-20M50 60V22" fill="none" stroke="url(#gi)" stroke-width="5" stroke-linecap="round"/><path d="M12 62h76c-4 16-18 22-38 22s-34-6-38-22z" fill="#ffd2c4"/><ellipse cx="50" cy="62" rx="38" ry="7" fill="#a9ecff"/><path d="M42 84h16l5 12H37z" fill="#e7a69a"/>`,
  chest: `${G('gj', '#ffcf9c', '#a8503f', '#541c34')}<path d="M12 46C12 24 26 16 50 16s38 8 38 30z" fill="url(#gj)"/><rect x="12" y="50" width="76" height="36" rx="5" fill="url(#gj)"/><path d="M12 48h76" stroke="#ffeeb0" stroke-width="6"/><path d="M26 18v68M74 18v68" stroke="#ffd48a" stroke-width="4"/><circle cx="50" cy="56" r="8" fill="#ffe9a8"/>`,
  butterfly: `${G('gk', '#fff3cf', '#ffa98a', '#c04e94')}<path d="M48 48C34 8 4 12 8 34c3 16 24 20 40 16zM52 48C66 8 96 12 92 34c-3 16-24 20-40 16zM48 52C28 52 16 66 24 80c9 12 24-6 24-26zM52 52c20 0 32 14 24 28-9 12-24-6-24-26z" fill="url(#gk)"/><path d="M50 36v34M50 38l-9-14M50 38l9-14" stroke="#4d1c46" stroke-width="3.600" stroke-linecap="round"/>`,
  door: `<path d="M22 92V44C22 22 38 8 50 6c12 2 28 16 28 38v48z" fill="#ffe6bd"/><path d="M30 92V46c0-17 11-27 20-30 9 3 20 13 20 30v46z" fill="#a23c66"/><path d="M50 16v76" stroke="#ffd59a" stroke-width="3"/><circle cx="44" cy="60" r="3.500" fill="#ffd59a"/><circle cx="56" cy="60" r="3.500" fill="#ffd59a"/>`,
};
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" class="defs" aria-hidden="true"><defs>${shared}</defs></svg>`);
export const art = (type: string) => `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[type] ?? ART.light}</svg>`;

export class Objects {
  private items: { place: Place; el: HTMLButtonElement; on: boolean }[] = [];
  constructor(private layer: HTMLElement, places: Place[], onOpen: (p: Place, el: HTMLElement) => void) {
    for (const place of places) {
      const el = document.createElement('button'); el.className = `thing thing-${place.type}`; el.hidden = true; el.innerHTML = `<i></i>${art(place.type)}`; el.setAttribute('aria-label', place.name);
      el.onclick = () => onOpen(place, el); layer.append(el); this.items.push({ place, el, on: false });
    }
  }
  state(s: State) { for (const i of this.items) { const [a, b] = s.places[i.place.id] ?? [0, 1]; i.el.classList.toggle('seen', a >= b); } }
  /** Puts each object at its place. Returns true when a new one is near, so the flight can slow down. */
  frame(env: string, local: number, show: number, project: (x: number, y: number, d: number) => [number, number]) {
    let near = false;
    for (const i of this.items) {
      const d = (i.place.at - local) * 0.4 + 3.4, a = i.place.env === env ? smooth(20, 15, d) * smooth(2.1, 3.2, d) * show : 0, on = a > 0.03;
      if (on !== i.on) { i.on = on; i.el.hidden = !on; } if (!on) continue;
      const k = 1.12 - 0.5 * smooth(4, 20, d), [x, y] = project(i.place.x / 100 * k, i.place.y / 100 * k, d);
      i.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${clamp(8.5 / d, 0.42, 1.3).toFixed(3)})`; i.el.style.opacity = a.toFixed(2);
      if (d < 9 && d > 3.2 && !i.el.classList.contains('seen')) near = true;
    }
    this.layer.toggleAttribute('data-near', near); return near;
  }
}
