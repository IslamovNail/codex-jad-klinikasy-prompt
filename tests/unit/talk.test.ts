import { mkdtempSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { makeApp } from '../../server/app.ts';
import { Brain, type AskEvent } from '../../server/brain.ts';
import { loadLibrary, loadMaterials, searchMaterials } from '../../server/catalog.ts';
import { readConfig, type Config } from '../../server/config.ts';
import { costOf, Limits } from '../../server/limits.ts';
import { ssml } from '../../server/speech.ts';
import { caption, cueAt } from '../../src/talk/director.ts';
import { findModels, findPart, isEcho, similar } from '../../src/talk/find.ts';
import { Vad } from '../../src/talk/mic.ts';
import { FILLERS, library, partAnswer, readyLines, sampleFor, samples } from '../../src/talk/ready.ts';
import { AnswerZ, answerSchema, checkAnswer, checkShot, ShotReader, type Shot } from '../../src/talk/script.ts';
import { place } from '../../src/talk/place.ts';
import { byWords } from '../../src/talk/voice.ts';
import { clipOf } from '../../src/lib/voice.ts';

const T = { pose: 'talk', face: 'calm' } as const, shot = (say: string, x: Partial<Shot> = {}): Shot => ({ say, teacher: T, ...x });
const good = { title: 'Тіс', sure: 'high', shots: [shot('Бір {"} сөйлем.', { scene: { model: 'tooth_section' }, action: { clip: 'open' } }), shot('Екі.', { camera: { target: 'pulp', view: 'close', move: 'fly' } })], check: { question: 'Неге?', answer: 'Себебі.', part: 'pulp' } };

describe('сахна сценарийі', () => {
  it('ағынды кез келген жерден бөлсе де, кадрлар толық шығады', () => { const all = JSON.stringify(good); for (const n of [1, 3, 17, 400]) { const r = new ShotReader(), out: string[] = []; for (let i = 0; i < all.length; i += n) out.push(...r.push(all.slice(i, i + n))); expect(out.map((x) => JSON.parse(x) as Shot)).toEqual(good.shots); expect(r.head('title')).toBe('Тіс'); expect(r.head('sure')).toBe('high'); } });
  it('каталогта жоқ модель, бөлік, анимация ұсталады', () => { expect(checkShot(shot('а'), library, null).errors[0]).toMatch(/scene/); expect(checkShot(shot('а', { scene: { model: 'zzz' } }), library, null).errors).toHaveLength(1); const e = checkShot(shot('а', { show: ['wing'], action: { clip: 'fly' }, camera: { target: 'whole', view: 'front', move: 'cut' } }), library, 'tooth_section').errors; expect(e).toHaveLength(2); expect(e[0]).toContain('pulp'); });
  it('Claude-қа берілетін схемада қолдау таппайтын кілт сөз жоқ', () => { const s = JSON.stringify(answerSchema(library)); expect(s).not.toMatch(/maxItems|minimum|maximum|oneOf|\$ref/); });
  it('үлгі жауап ережеге сай: 5–9 кадр, 60 секундтан аспайды, латынсыз айтылады', () => { for (const s of samples) { expect(AnswerZ.safeParse(s.answer).success).toBe(true); expect(checkAnswer(s.answer, library)).toEqual([]); expect(s.answer.shots.length).toBeGreaterThanOrEqual(5); expect(s.answer.shots.length).toBeLessThanOrEqual(9); const ms = s.answer.shots.reduce((n, x) => n + clipOf(x.say)!.ms, 0); expect(ms).toBeLessThan(65_000); for (const x of s.answer.shots) { expect(x.say).not.toMatch(/[A-Za-z0-9()]/); for (const h of x.highlight ?? []) expect([h.label, cueAt(x.say, h.label) !== null || ['pathway', 'postcentral'].includes(h.part) || h.label === 'Қысым']).toEqual([h.label, true]); } } });
  it('дайын сөйлемдердің бәрінің қазақша дауысы бар', () => { for (const l of readyLines()) expect([l, !!clipOf(l)]).toEqual([l, true]); expect(new Set(FILLERS).size).toBe(FILLERS.length); });
  it('әр бөліктің жеке түсінігі тексеруден өтеді', () => { for (const m of library.models) for (const p of m.parts) expect(checkAnswer(partAnswer(m, p), library)).toEqual([]); });
});
describe('іздеу', () => {
  it.each([['тістің ұлпасын көрсетші', 'tooth_section'], ['нижний альвеолярный нерв', 'head_nerve'], ['канальцы дентина', 'dentin_tubules'], ['бактериялар қышқылды қалай бөледі', 'enamel_prisms'], ['thalamus', 'head_nerve']])('%s → %s', (q, id) => { expect(findModels(q, library)[0].model.id).toBe(id); });
  it('бөлікті табады, бөтен сұраққа үндемейді', () => { expect(findPart('Эмаль деген не?', library)?.part.id).toBe('enamel'); expect(findPart('Үшкіл жүйке қайда?', library)?.part.id).toBe('trigeminal'); expect(findPart('Дентин түтікшелері не үшін керек?', library)?.part.id).toBe('tubules'); expect(findPart('Бүгін ауа райы қандай?', library)).toBeNull(); });
  it('үлгі сұрақ басқаша қойылса да танылады', () => { expect(sampleFor('тісім неге ауырады?')).toBeTruthy(); expect(sampleFor('Почему болит зуб')).toBeTruthy(); expect(sampleFor('Азу тістің неше түбірі бар?')).toBeNull(); expect(similar('а', 'б')).toBe(0); });
  it('кафедра материалынан табады', () => { const r = searchMaterials('Блэк бойынша қуыстардың жіктемесі', loadMaterials(resolve('.'))); expect(r.length).toBeGreaterThan(0); expect(r.map((x) => x.topic + x.text).join(' ')).toMatch(/Блэк|Black/); });
});
describe('дауыс', () => {
  it('ұстаздың өз даусы сұрақ деп алынбайды', () => { const s = 'Ұлпа қабынып, қызарып, ісінеді. Бірақ айналасы қатты қабырға.'; expect(isEcho('ұлпа қабынып қызарып ісінеді', s)).toBe(true); expect(isEcho('тоқта ұлпа деген не', s)).toBe(false); });
  it('үн басталғанын, біткенін сезеді, қысқа тықылға алданбайды', () => { const v = new Vad(), run = (r: number, n: number, t = false) => Array.from({ length: n }, () => v.push(r, t)).filter(Boolean); expect(run(.004, 30)).toEqual([]); expect(run(.2, 2)).toEqual([]); expect(run(.004, 10)).toEqual([]); expect(run(.08, 20)).toEqual(['start']); expect(run(.004, 30)).toEqual(['end']); expect(run(.03, 30, true)).toEqual([]); expect(run(.12, 12, true)).toEqual(['start']); });
  it('субтитр мен белгі сөзге байланған', () => { const s = 'Мына қара жер – тісжегі. Сырты қатты эмаль еді.'; expect(caption(s, 0)).toBe('Мына қара жер – тісжегі.'); expect(caption(s, 30)).toBe('Сырты қатты эмаль еді.'); expect(cueAt(s, 'Эмаль')).toBe(s.indexOf('эмаль')); const f = byWords([[0, 0, 0], [1000, 10, 0]], 'x'.repeat(20), 2000); expect(f(.5)).toBe(5); expect(f(1.5)).toBe(15); });
  it('SSML: латын термині оқылуымен, бөтен белгі қауіпсіз', () => { const x = ssml('Ұлпа – pulpa, <b> foramen mandibulae & xyz', 'kk-KZ-DauletNeural'); expect(x).toContain('<sub alias="пульпа">pulpa</sub>'); expect(x).toContain('alias="форамен мандибуле"'); expect(x).toContain('&#60;'); expect(x).toContain('&#38;'); expect(x).toMatch(/alias="ксиз">xyz/); });
});

/** Claude API-дің жалған сервері: нақты SDK осыған қосылады, сондықтан ағын мен құрал айналымы шын тексеріледі. */
type Reply = { text?: string; tool?: { name: string; input: unknown }; stop?: string; status?: number; hang?: boolean };
let api: Server, url = '', plan: Reply[] = [], seen: Record<string, unknown>[] = [];
beforeAll(async () => {
  api = createServer((q, s) => { let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { seen.push(JSON.parse(b) as Record<string, unknown>); const r = plan.shift() ?? { text: '{}' }; if (r.status) { s.writeHead(r.status, { 'content-type': 'application/json' }); s.end(JSON.stringify({ type: 'error', error: { type: 'x', message: 'x' } })); return; }
    s.writeHead(200, { 'content-type': 'text/event-stream' }); const ev = (type: string, d: object) => s.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`), use = { input_tokens: 100, output_tokens: 0, cache_read_input_tokens: 3000, cache_creation_input_tokens: 0 }; ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-6', content: [], stop_reason: null, stop_sequence: null, usage: use } });
    if (r.tool) { ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: 't1', name: r.tool.name, input: {} } }); ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(r.tool.input) } }); } else { ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); const t = r.text!; for (let i = 0; i < t.length; i += 23) ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t.slice(i, i + 23) } }); }
    if (r.hang) { setTimeout(() => s.destroy(), 150); return; } ev('content_block_stop', { index: 0 }); ev('message_delta', { delta: { stop_reason: r.stop ?? (r.tool ? 'tool_use' : 'end_turn'), stop_sequence: null }, usage: { ...use, output_tokens: 500 } }); ev('message_stop', {}); s.end(); }); });
  await new Promise<void>((k) => api.listen(0, '127.0.0.1', k)); url = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;
});
afterAll(() => { api.close(); });
const cfg = (x: Partial<Config> = {}): Config => ({ ...readConfig({}, resolve('.')), claudeKey: 'test', claudeUrl: url, dataDir: mkdtempSync(join(tmpdir(), 'jad-')), ...x });
const lib = loadLibrary(resolve('.')), brain = (c = cfg()) => new Brain(c, lib, [], 'Сен ұстазсың.');
const Q = { question: 'Тіс неге ауырады?', deep: false, turns: [], student: { weak: ['Пульпит'], mistakes: [] } };
const run = async (p: Reply[]) => { plan = p; seen = []; const ev: AskEvent[] = []; const r = await brain().ask(Q, (e) => ev.push(e), new AbortController().signal); return { r, ev, shots: ev.filter((e) => e.type === 'shot').map((e) => (e as { shot: Shot }).shot.say) }; };

describe('Claude-пен әңгіме (жалған API)', () => {
  it('кадрлар ретімен келеді, тексеру сұрағы мен шығыны бар', async () => { const { r, ev, shots } = await run([{ text: JSON.stringify(good) }]); expect(shots).toEqual(['Бір {"} сөйлем.', 'Екі.']); expect(ev[0]).toEqual({ type: 'title', title: 'Тіс' }); expect(ev.at(-1)!.type).toBe('check'); expect(r.usd).toBeCloseTo((100 * 2 + 500 * 10 + 3000 * .1) / 1e6, 8); const b = seen[0]; expect(b.model).toBe('claude-sonnet-5-6'); expect(JSON.stringify(b.system)).toContain('ephemeral'); expect(b).not.toHaveProperty('temperature'); });
  it('құрал шақырылса, нәтижесі қайтарылады', async () => { const { r } = await run([{ tool: { name: 'find_model', input: { query: 'ұлпа' } } }, { text: JSON.stringify(good) }]); expect(r.calls).toBe(2); expect(JSON.stringify(seen[1].messages)).toContain('tooth_section'); });
  it('жоқ бөлік сахнаға шықпайды, Claude түзетеді', async () => { const bad = { ...good, shots: [good.shots[0], shot('Қате.', { show: ['wing'] }), shot('Үш.')] }; const { shots } = await run([{ text: JSON.stringify(bad) }, { text: JSON.stringify({ ...good, shots: [shot('Түзетілді.')] }) }]); expect(shots).toEqual(['Бір {"} сөйлем.', 'Түзетілді.']); expect(JSON.stringify(seen[1].messages)).toContain('wing'); });
  it.each([[{ text: '{"title":"а"', stop: 'refusal' }, 'refusal'], [{ text: '{"title":"а"', stop: 'max_tokens' }, 'cut'], [{ status: 401 }, 'key'], [{ status: 402 }, 'billing'], [{ status: 400 }, 'bad']] as [Reply, string][])('қате %j → %s', async (p, code) => { await expect(run([p])).rejects.toMatchObject({ code }); });
  it('байланыс ортасынан үзілсе, қате түрі белгілі', async () => { await expect(run([{ text: JSON.stringify(good).slice(0, 200), hang: true }])).rejects.toMatchObject({ code: expect.stringMatching(/network|cut/) as string }); });
});
describe('сервер', () => {
  const make = (c: Config, b: Brain | null = null) => makeApp({ cfg: c, limits: new Limits(c), brain: b, voice: null }), post = (app: ReturnType<typeof make>, p: string, body: unknown, h: Record<string, string> = {}) => app.request(`http://x${p}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', host: 'x', ...h } });
  it('кодсыз кірмейді, дұрыс кодпен кіреді, тым көп қатеден соң тоқтайды', async () => { const app = make(cfg({ code: 'құпия' })); expect((await post(app, '/api/ask', Q)).status).toBe(401); const ok = await post(app, '/api/login', { code: 'құпия' }), ck = ok.headers.get('set-cookie')!; expect(ck).toMatch(/HttpOnly/i); const st = await app.request('http://x/api/status', { headers: { cookie: ck.split(';')[0] } }); expect(await st.json()).toMatchObject({ open: true, brain: false }); for (let i = 0; i < 8; i++) expect((await post(app, '/api/login', { code: 'жоқ' })).status).toBe(401); expect((await post(app, '/api/login', { code: 'құпия' })).status).toBe(429); });
  it('бөтен сайттан, қате пішінмен, шектен тыс сұрақ өтпейді', async () => { const c = cfg({ perMinute: 2 }), app = make(c, brain(c)); expect((await post(app, '/api/ask', Q, { origin: 'http://evil.kz' })).status).toBe(403); expect((await post(app, '/api/ask', { question: '' })).status).toBe(400); plan = [{ text: JSON.stringify(good) }, { text: JSON.stringify(good) }]; const r = await post(app, '/api/ask', Q), t = await r.text(); expect(t).toContain('event: shot'); expect(t).toContain('event: done'); await (await post(app, '/api/ask', Q)).text(); expect((await post(app, '/api/ask', Q)).status).toBe(429); });
  it('бумадан тыс файл берілмейді', async () => { const app = make(cfg()); for (const p of ['/../.env', '/%2e%2e/.env', '/..%2f.env', '/.env', '/package.json']) expect((await app.request(`http://x${p}`)).status).toBe(404); });
  it('күндік шек файлда сақталады, келесі күні жаңарады', () => { const dataDir = mkdtempSync(join(tmpdir(), 'jad-')), m = { perMinute: 9, perDay: 2, usdPerDay: 1, dataDir }; let now = Date.UTC(2026, 11, 28, 6); const a = new Limits(m, () => now); expect(a.take('a')).toBeNull(); a.release(); expect(a.take('a')).toBeNull(); a.release(); expect(new Limits(m, () => now).take('b')).toBe('day'); now += 864e5; expect(a.take('a')).toBeNull(); a.spend('claude-sonnet-5-6', { input: 1e6, output: 0, cacheRead: 0, cacheWrite: 0 }); expect(a.take('a')).toBe('day'); expect(costOf('claude-opus-5-6', { input: 0, output: 1e6, cacheRead: 0, cacheWrite: 0 })).toBe(20); });
});
describe('белгілер', () => {
  it('жазулар бір-бірін, тақтаны жаппайды, ұшы орнында қалады', () => { const t = [{ part: 'a', label: 'Бактериялар', x: 150, y: 90 }, { part: 'b', label: 'Қышқыл', x: 160, y: 100 }, { part: 'c', label: 'Эмаль', x: 385, y: 200 }], cue = { x: 0, y: 0, w: 230, h: 80 }, r = place(t, 390, 460, [cue]); r.forEach((a, i) => { expect([a.x, a.y]).toEqual([t[i].x, t[i].y]); expect(a.lx + a.w / 2).toBeLessThanOrEqual(390); expect(a.ly - 14 >= cue.h || a.lx - a.w / 2 >= cue.w).toBe(true); for (const b of r) if (b !== a) expect(Math.abs(a.lx - b.lx) >= (a.w + b.w) / 2 || Math.abs(a.ly - b.ly) >= 28).toBe(true); }); });
});
