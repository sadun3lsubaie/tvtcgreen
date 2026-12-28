// Shared configuration, motion level, API calls and small helpers.
const node = document.getElementById('config');
export const cfg = node ? JSON.parse(node.textContent) : {};
export const $ = (id) => document.getElementById(id);
export const text = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), cfg.text[key] ?? key);

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const chosen = document.documentElement.dataset.motion || 'full';
/** "full", "light" or "off". The phone setting for reduced motion always wins. */
export const motion = () => (reduced.matches ? 'off' : chosen);
export const gsap = () => window.gsap;
export const secs = (n) => (motion() === 'off' ? 0 : n);

export async function api(path, body) {
  const res = await fetch(`${cfg.base}/api/${path}`, {
    method: body ? 'POST' : 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...(body ? { 'X-CSRF-Token': cfg.csrf } : {}) },
    body: body ? new URLSearchParams(body) : undefined,
  });
  if (res.status === 401) { location.assign(`${cfg.base}/login`); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw Object.assign(new Error(data.error || text('error')), { shown: Boolean(data.error) });
  return data;
}

let timer;
export function toast(err) {
  const el = $('toast');
  el.textContent = err instanceof Error ? (err.shown ? err.message : text('error')) : err;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { el.hidden = true; }, 5000);
}

/** Local storage can fail in private browsing. The experience must continue. */
export const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not essential */ } },
};

/** The text below a locked surprise: how many stars are left, or the date. */
export function lockText(s) {
  if (s.mode === 'date') return text('surpriseDate', { at: s.at });
  const n = s.required - s.visited;
  return text(n === 1 ? 'surpriseOne' : n === 2 ? 'surpriseTwo' : 'surpriseMore', { n });
}
