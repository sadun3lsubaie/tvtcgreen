// Where the words come from. On the PHP site: the API, and hidden words stay on the server.
// In the version without a server: a locked file that only the password opens.
export type Kind = 'world' | 'room';
export interface Environment { slug: string; kind: Kind; title: string; welcome: string; description: string; whispers: string[] }
export interface Place { id: number; env: string; name: string; type: string; at: number; x: number; y: number }
export interface State { found: number; open: string[]; left: Record<string, number>; places: Record<string, [number, number]> }
export interface Message { id: number; title: string; body: string; as: 'whisper' | 'letter' }
export interface Letter { title: string; html: string; signature: string; hidden: string; photo: string | null; voice: string | null }
export interface World {
  settings: { opening: string[]; wishes: string[]; name_ar: string; name_en: string; start_button: string; motion: string; quality: string; sound: string };
  environments: Environment[]; locations: Place[]; audio: Record<string, { url: string; volume: number }>; state: State;
}
export interface Source { world(): Promise<World>; open(place: number): Promise<{ message: Message; state: State }>; kept(): Promise<Message[]>; letter(): Promise<Letter>; visit(env: string): void; leave?: () => void }
export interface Config { base: string; csrf: string; preview?: boolean; locked?: string }

export function serverSource(c: Config): Source {
  const call = async <T>(path: string, body?: Record<string, string>): Promise<T> => {
    const r = await fetch(`${c.base}/api/${path}`, body ? { method: 'POST', headers: { 'X-CSRF-Token': c.csrf }, body: new URLSearchParams(body) } : undefined);
    const d = await r.json().catch(() => ({ ok: false, error: 'ما وصل الرد. تأكدي من النت.' }));
    if (r.status === 401) location.assign(`${c.base}/login`);
    if (!d.ok) throw new Error(d.error);
    return d as T;
  };
  return {
    world: () => call<World>('world'),
    open: (place) => call('open', { location: String(place) }),
    kept: async () => (await call<{ messages: Message[] }>('kept')).messages,
    letter: async () => (await call<{ letter: Letter }>('letter')).letter,
    visit: (environment) => { call('visit', { environment }).catch(() => { /* Only a counter. The journey does not need it. */ }); },
    leave: () => { const f = Object.assign(document.createElement('form'), { method: 'post', action: `${c.base}/logout` }); f.append(Object.assign(document.createElement('input'), { name: '_csrf', value: c.csrf, type: 'hidden' })); document.body.append(f); f.submit(); },
  };
}

interface Raw { settings: World['settings']; wishes: string[]; letter: Letter; audio: World['audio']; environments: (Environment & { rule?: { count?: number; location?: string }; locations: { slug: string; name: string; type: string; at: number; x: number; y: number; messages: { h?: string; t: string; as?: Message['as']; after?: number }[] }[] })[] }
const b64 = (s: string) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
/** Opens the locked file. Returns null when the password is wrong. */
export async function lockedSource(url: string, password: string): Promise<Source | null> {
  const box = await (await fetch(url)).json();
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(box.salt), iterations: box.rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let raw: Raw; try { raw = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(box.iv) }, key, b64(box.data)))); } catch { return null; }
  let mem: number[] = []; try { mem = JSON.parse(localStorage.getItem('rahma-found') ?? '[]'); } catch { /* Private mode: the finds stay until the page closes. */ }
  const places: (Place & { slug: string; messages: (Message & { after: number })[] })[] = []; let mid = 0;
  for (const e of raw.environments) for (const l of e.locations) places.push({ id: places.length + 1, slug: l.slug, env: e.slug, name: l.name, type: l.type, at: l.at, x: l.x, y: l.y, messages: l.messages.map((m) => ({ id: ++mid, title: m.h ?? '', body: m.t, as: m.as ?? 'whisper', after: m.after ?? 0 })) });
  const found = new Set(mem.filter((i) => i <= mid));
  const isOpen = (e: Raw['environments'][number]) => (e.rule?.count ? found.size >= e.rule.count : e.rule?.location ? !!places.find((p) => p.slug === e.rule!.location)?.messages.some((m) => found.has(m.id)) : true);
  const state = (): State => ({ found: found.size, open: raw.environments.filter(isOpen).map((e) => e.slug), left: Object.fromEntries(raw.environments.filter((e) => e.rule?.count && !isOpen(e)).map((e) => [e.slug, e.rule!.count! - found.size])), places: Object.fromEntries(places.map((p) => [p.id, [p.messages.filter((m) => found.has(m.id)).length, p.messages.length]])) });
  return {
    world: async () => ({ settings: { ...raw.settings, wishes: raw.wishes }, environments: raw.environments, locations: places.toSorted((a, b) => a.at - b.at), audio: raw.audio ?? {}, state: state() }),
    async open(id) {
      const p = places.find((x) => x.id === id)!, fresh = p.messages.find((m) => !found.has(m.id) && m.after <= found.size), old = p.messages.filter((m) => found.has(m.id)), message = fresh ?? old[Math.floor(Math.random() * old.length)];
      if (!message) throw new Error('هذا السر يظهر بعد ما تكتشفين أكثر.');
      found.add(message.id); try { localStorage.setItem('rahma-found', JSON.stringify([...found])); } catch { /* See above. */ }
      return { message, state: state() };
    },
    kept: async () => { const all = places.flatMap((p) => p.messages); return [...found].reverse().map((i) => all.find((m) => m.id === i)!); },
    letter: async () => raw.letter, visit: () => { /* No server, no counter. */ },
  };
}
