/** HTTP бөлігі: кіру коды, сұрақ ағыны, дауыс, шығын есебі, дайын қолданба файлдары. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie } from 'hono/cookie';
import { streamSSE } from 'hono/streaming';
import type { UpgradeWebSocket } from 'hono/ws';
import { z } from 'zod';
import { mapError, type AskEvent, type AskInput, type AskResult } from './brain.ts';
import type { Config } from './config.ts';
import type { Limits } from './limits.ts';
import type { Ear, Spoken, Voice } from './speech.ts';

export interface Mind { ask(a: AskInput, emit: (e: AskEvent) => void, signal: AbortSignal): Promise<AskResult> }
export interface Deps { cfg: Config; limits: Limits; brain: Mind | null; voice: Voice | null; upgrade?: UpgradeWebSocket; who?: (c: Context) => string; log?: (line: string) => void }
const line = (n: number) => z.string().trim().max(n);
const AskZ = z.object({
  question: line(600).min(1), deep: z.boolean().default(false), turns: z.array(z.object({ q: line(600).min(1), a: line(4000).min(1) })).max(10).default([]),
  student: z.object({ weak: z.array(line(120)).max(12), mistakes: z.array(line(240)).max(8) }).default({ weak: [], mistakes: [] }), seeing: z.object({ model: line(60), part: line(60).optional() }).optional(),
});
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm' };

export function makeApp({ cfg, limits, brain, voice, upgrade, who = () => 'local', log = () => { } }: Deps) {
  const app = new Hono(), sign = (v: string) => createHmac('sha256', cfg.secret).update(v).digest('hex'), same = (a: string, b: string) => { const x = Buffer.from(sign(a)), y = Buffer.from(sign(b)); return timingSafeEqual(x, y); };
  const inside = (c: Context) => { if (!cfg.code) return true; const [t, s] = (getCookie(c, 'jad') ?? '').split('.'); return !!t && !!s && +t > Date.now() && same(s, sign(t)); }, tries = new Map<string, number[]>(), said = new Map<string, Promise<Spoken>>();
  /** Бөтен сайт біздің атымыздан сұрақ жібере алмасын. */
  const foreign = (c: Context) => { const o = c.req.header('origin'); if (!o) return false; try { return new URL(o).host !== c.req.header('host'); } catch { return true; } };
  const speak = (text: string) => { let p = said.get(text); if (!p) { if (!limits.speak(text.length)) return Promise.reject(new Error('day')); p = voice!.say(text); said.set(text, p); p.catch(() => said.delete(text)); if (said.size > 200) said.delete(said.keys().next().value!); } return p; };

  app.use('*', async (c, next) => { await next(); c.header('X-Content-Type-Options', 'nosniff'); c.header('Referrer-Policy', 'no-referrer'); c.header('X-Frame-Options', 'DENY'); });
  app.use('/api/*', bodyLimit({ maxSize: 128 * 1024 }), async (c, next) => {
    if (foreign(c)) return c.json({ error: 'forbidden' }, 403); if (!inside(c) && !['/api/status', '/api/login'].includes(c.req.path)) return c.json({ error: 'code' }, 401); await next(); if (!c.res.headers.get('Cache-Control')) c.header('Cache-Control', 'no-store');
  });
  app.get('/api/status', (c) => c.json(inside(c) ? { open: true, brain: !!brain, tts: !!voice, stt: !!voice && !!upgrade, usage: limits.state } : { open: false }));
  app.post('/api/login', async (c) => {
    const id = who(c), now = Date.now(), list = (tries.get(id) ?? []).filter((t) => now - t < 600e3); if (list.length >= 8) return c.json({ error: 'wait' }, 429); const b = z.object({ code: z.string().max(200) }).safeParse(await c.req.json().catch(() => null));
    if (!b.success || !cfg.code || !same(b.data.code.trim(), cfg.code)) { list.push(now); if (tries.size > 5000) tries.clear(); tries.set(id, list); return c.json({ error: 'code' }, 401); }
    tries.delete(id); const t = String(now + 30 * 864e5); setCookie(c, 'jad', `${t}.${sign(t)}`, { httpOnly: true, sameSite: 'Strict', path: '/', maxAge: 30 * 86400, secure: (c.req.header('x-forwarded-proto') ?? new URL(c.req.url).protocol.slice(0, -1)) === 'https' }); return c.json({ ok: true });
  });
  app.get('/api/usage', (c) => c.json(limits.state));

  app.post('/api/ask', async (c) => {
    if (!brain) return c.json({ error: 'key' }, 503); const b = AskZ.safeParse(await c.req.json().catch(() => null)); if (!b.success) return c.json({ error: 'bad' }, 400);
    const no = limits.take(who(c)); if (no) return c.json({ error: no === 'day' ? 'day' : no === 'busy' ? 'busy' : 'limit' }, 429);
    c.header('X-Accel-Buffering', 'no');
    return streamSSE(c, async (s) => {
      const stop = new AbortController(); s.onAbort(() => stop.abort()); let queue = Promise.resolve(); const put = (event: string, data: unknown) => { queue = queue.then(() => s.writeSSE({ event, data: JSON.stringify(data) })).catch(() => { }); };
      const beat = setInterval(() => put('beat', 0), 10_000);
      try {
        const r = await brain.ask(b.data, (e) => { put(e.type, e); if (voice && e.type === 'shot') void speak(e.shot.say).catch(() => { }); }, stop.signal);
        put('done', { usd: r.usd, usage: r.usage, model: r.model, ms: r.ms, firstShotMs: r.firstShotMs, shots: r.shots, day: limits.state }); log(`жауап: ${r.shots} кадр, ${r.calls} шақыру, бірінші кадр ${r.firstShotMs} мс, барлығы ${r.ms} мс, $${r.usd.toFixed(4)}`);
      } catch (e) { const x = mapError(e, stop.signal); if (x.code !== 'stopped') { log(`қате: ${x.code}`); put('error', { error: x.code, day: limits.state }); } } finally { clearInterval(beat); limits.release(); await queue; }
    });
  });
  app.post('/api/say', async (c) => {
    if (!voice) return c.json({ error: 'key' }, 503); const b = z.object({ text: line(420).min(1) }).safeParse(await c.req.json().catch(() => null)); if (!b.success) return c.json({ error: 'bad' }, 400);
    try { return c.json(await speak(b.data.text)); } catch (e) { const day = (e as Error).message === 'day'; if (!day) log('қате: дауыс жасалмады'); return c.json({ error: day ? 'day' : 'voice' }, day ? 429 : 502); }
  });
  if (voice && upgrade) app.get('/api/hear', upgrade(() => {
    let ear: Ear | null = null, bytes = 0, busy = false;
    return {
      onOpen: (_, ws) => { ear = voice.hear((t) => { try { ws.send(JSON.stringify({ partial: t })); } catch { /* жабылған */ } }); },
      onMessage: (e, ws) => {
        if (typeof e.data === 'string') { if (e.data === 'end' && ear && !busy) { busy = true; void ear.end().then((text) => { ws.send(JSON.stringify({ final: text })); ws.close(); }).catch(() => ws.close()); } return; }
        const d = e.data as ArrayBuffer | Uint8Array, buf = d instanceof ArrayBuffer ? d : (d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer); bytes += buf.byteLength; if (bytes > 32000 * 60) { ws.close(); return; } ear?.write(buf); // ең ұзағы бір минут
      }, onClose: () => { ear?.close(); ear = null; }, onError: () => { ear?.close(); ear = null; },
    };
  }));
  app.all('/api/*', (c) => c.json({ error: 'none' }, 404));

  const dist = join(cfg.root, 'dist');
  app.get('*', (c) => {
    let path: string; try { path = decodeURIComponent(new URL(c.req.url).pathname); } catch { return c.text('400', 400); } const f = normalize(join(dist, path === '/' ? 'index.html' : path)); if (!f.startsWith(dist + sep)) return c.text('404', 404);
    if (!existsSync(f) || !statSync(f).isFile()) return c.text(path === '/' ? 'Алдымен npm run build командасын орындаңыз.' : '404', 404);
    const size = statSync(f).size, head: Record<string, string> = { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream', 'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', 'Accept-Ranges': 'bytes' }, range = /^bytes=(\d*)-(\d*)$/.exec(c.req.header('range') ?? '');
    if (path === '/' || path === '/index.html') return c.body(readFileSync(f, 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="jad-server" content="1">'), 200, { ...head, 'Accept-Ranges': 'none' });
    if (range && (range[1] || range[2])) { const a = range[1] ? +range[1] : Math.max(0, size - +range[2]), z = range[1] && range[2] ? Math.min(size - 1, +range[2]) : size - 1; if (a > z) return c.body(null, 416, { 'Content-Range': `bytes */${size}` }); return c.body(new Uint8Array(readFileSync(f).subarray(a, z + 1)), 206, { ...head, 'Content-Range': `bytes ${a}-${z}/${size}` }); }
    return c.body(new Uint8Array(readFileSync(f)), 200, head);
  });
  return app;
}
