/** Мұғалім серверімен байланыс. Статикалық сайтта сервер жоқ: онда бірде-бір сұраныс жіберілмейді. */
import { ShotZ, CheckZ, MakeZ, SURE, type Shot, type Answer, type Make } from './script.ts';

export interface Day { date: string; questions: number; input: number; output: number; cacheRead: number; cacheWrite: number; usd: number; chars: number; perDay: number; usdPerDay: number }
export interface Status { open: boolean; brain?: boolean; tts?: boolean; stt?: boolean; usage?: Day }
export interface Spoken { audio: string; ms: number; words: [number, number, number][]; visemes: [number, number][] }
export interface AskBody { question: string; deep: boolean; turns: { q: string; a: string }[]; student: { weak: string[]; mistakes: string[] }; seeing?: { model: string; part?: string } }
export interface Bill { usd: number; ms: number; firstShotMs: number; day: Day }
/** Серверден берілген бетте ғана болатын белгі. */
export const hosted = () => typeof document !== 'undefined' && !!document.querySelector('meta[name="jad-server"]');
const post = (url: string, body: unknown, signal?: AbortSignal) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
export async function getStatus(): Promise<Status | null> { if (!hosted()) return null; try { const r = await fetch('api/status'); return r.ok ? ((await r.json()) as Status) : null; } catch { return null; } }
export const login = async (code: string): Promise<'ok' | 'code' | 'wait'> => { const r = await post('api/login', { code }); return r.ok ? 'ok' : r.status === 429 ? 'wait' : 'code'; };
export async function sayOnServer(text: string): Promise<Spoken> { const r = await post('api/say', { text }); if (!r.ok) throw new Error('voice'); return (await r.json()) as Spoken; }

export interface AskHooks { title(t: string): void; sure(s: Answer['sure']): void; make(m: Make[]): void; shot(s: Shot): void; check(c: NonNullable<Answer['check']>): void }
export type AskEnd = { ok: true; bill?: Bill; cut?: boolean } | { ok: false; error: string };
/** SSE ағынын оқу: жауап толық келгенше күтпей, кадр сайын хабарлайды. */
export async function ask(body: AskBody, on: AskHooks, signal: AbortSignal): Promise<AskEnd> {
  let r: Response; try { r = await post('api/ask', body, signal); } catch { return { ok: false, error: signal.aborted ? 'stopped' : 'network' }; }
  if (!r.ok || !r.body) { const e = (await r.json().catch(() => ({}))) as { error?: string }; return { ok: false, error: e.error ?? 'network' }; }
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '', end: AskEnd = { ok: false, error: 'network' }; const put = (block: string) => {
    let ev = '', data = ''; for (const l of block.split('\n')) if (l.startsWith('event:')) ev = l.slice(6).trim(); else if (l.startsWith('data:')) data += l.slice(5); if (!data) return; const d = JSON.parse(data) as Record<string, unknown>;
    if (ev === 'title') on.title(String(d.title)); else if (ev === 'sure') { const s = SURE.safeParse(d.sure); if (s.success) on.sure(s.data); } else if (ev === 'make') { const m = MakeZ.array().safeParse(d.make); if (m.success) on.make(m.data); } else if (ev === 'shot') { const s = ShotZ.safeParse(d.shot); if (s.success) on.shot(s.data); } else if (ev === 'check') { const c = CheckZ.safeParse(d.check); if (c.success) on.check(c.data); } else if (ev === 'done') end = { ok: true, bill: d as unknown as Bill }; else if (ev === 'error') end = { ok: false, error: String(d.error) };
  };
  try { for (;;) { const { done, value } = await rd.read(); if (done) break; buf += value; let i; while ((i = buf.indexOf('\n\n')) >= 0) { put(buf.slice(0, i)); buf = buf.slice(i + 2); } } } catch { return { ok: false, error: signal.aborted ? 'stopped' : 'network' }; } return end;
}
/** Қатенің студентке айтылатын мәтіні. */
export const FAIL: Record<string, string> = {
  no: 'Claude-қа рұқсат берілмеді. Бетті жаңартып, «Allow» түймесін басыңыз. Әзірге конспектіден жауап беремін.', off: 'Бұл аккаунтта Claude қолжетімсіз. Конспектіден жауап беремін.', usage: 'Claude аккаунтыңыздың лимиті бітті. Біраздан соң қайталаңыз, әзірге конспектіден сұраңыз.', login: 'Claude аккаунтына қайта кіріңіз.',
  day: 'Бүгінгі сұрақ шегі бітті. Ертең қайта сұраңыз, ал қазір дайын сабақтарды қараңыз.', limit: 'Сұрақ тым жиі қойылды. Бір минуттан кейін қайталаңыз.', busy: 'Claude қазір бос емес. Сәлден соң қайталаңыз.', network: 'Байланыс үзілді. Интернетті тексеріп, қайталаңыз.',
  refusal: 'Claude бұл сұраққа жауап бермеді. Сұрақты басқаша қойып көріңіз.', cut: 'Жауап толық келмеді. Қайталап көріңіз.', bad: 'Сахна дұрыс құрылмады. Қайталап көріңіз.', key: 'Claude кілті қабылданбады. .env ішіндегі ANTHROPIC_API_KEY мәнін тексеріңіз.', billing: 'Claude есебінде қаражат жоқ. platform.claude.com сайтында толтырыңыз.', code: 'Кіру коды керек.', forbidden: 'Бұл беттен сұрақ жіберуге болмайды.',
};
