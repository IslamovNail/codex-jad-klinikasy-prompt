/** Соңғы сұрақтар мен жауаптары осы құрылғыда ғана сақталады: қайта көру тегін. */
import { z } from 'zod';
import { AnswerZ, type Answer } from './script.ts';
import { getState } from '../lib/store.ts';
import { index } from '../lib/content.ts';

const KEY = 'jad-talk', MAX = 30;
const Item = z.object({ id: z.string(), q: z.string(), at: z.number(), deep: z.boolean(), from: z.enum(['claude', 'ready']), usd: z.number().optional(), ms: z.number().optional(), first: z.number().optional(), answer: AnswerZ });
export type Item = z.infer<typeof Item>;
export function readHistory(): Item[] { try { const l = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown[]; return l.flatMap((x) => { const r = Item.safeParse(x); return r.success ? [r.data] : []; }).slice(0, MAX); } catch { return []; } }
export function addHistory(x: Item): Item[] { const l = [x, ...readHistory().filter((y) => y.q !== x.q || y.deep !== x.deep || y.from !== x.from)].slice(0, MAX); try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* орын жоқ болса, тек осы сеанста */ } return l; }
export function clearHistory(): Item[] { try { localStorage.removeItem(KEY); } catch { /* жеке терезе */ } return []; }
export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Claude-қа контекст ретінде баратын қысқа тарих. */
export const turnsOf = (l: { q: string; answer: Answer }[]) => l.slice(-10).map((x) => ({ q: x.q.slice(0, 600), a: x.answer.shots.map((s) => s.say).join(' ').slice(0, 4000) }));
/** Әлсіз тақырыптар: қате көп түскендері. */
export function student() { const recs = getState().recs, weak = index.flatMap((s) => s.topics.map((t) => { const ids = [...t.q, ...t.l, ...t.o].map((x) => x[0] as string), seen = ids.filter((i) => recs[i]), bad = seen.filter((i) => !recs[i].ok); return { title: t.title, bad: bad.length, share: seen.length ? bad.length / seen.length : 0 }; })).filter((t) => t.bad > 0).sort((a, b) => b.share * b.bad - a.share * a.bad).slice(0, 8); return { weak: weak.map((t) => t.title.slice(0, 120)), mistakes: weak.map((t) => `${t.title}: ${t.bad} қате`.slice(0, 240)) }; }
