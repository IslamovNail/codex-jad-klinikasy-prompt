/** Браузер жадына сақтау. Жады жабық болса, осы бет ашық тұрғанда ғана есте қалады. */
const mem = new Map<string, string>(), subs = new Set<(key: string) => void>();
export function readBox(key: string): unknown { let t: string | null | undefined; try { t = localStorage.getItem(key); } catch { t = null; } t ??= mem.get(key); if (!t) return null; try { return JSON.parse(t) as unknown; } catch { return null; } }
export function writeBox(key: string, v: unknown): boolean { const t = JSON.stringify(v); mem.set(key, t); let ok = true; try { localStorage.setItem(key, t); mem.delete(key); } catch { ok = false; } subs.forEach((f) => f(key)); return ok; }
export const onBox = (f: (key: string) => void) => { subs.add(f); return () => { subs.delete(f); }; };
