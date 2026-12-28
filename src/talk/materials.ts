/** Дайын сабақ мәтінінен іздеу: серверде де, бетте де бірдей. */
import type { TopicT } from '../../scripts/schema.ts';
import { normalize, stem } from '../lib/check.ts';
import { keyWords } from './find.ts';

/** say – ұстаз өзгертпей айта алатын сөйлемдер, ask – осы үзінді жауап беретін сұрақ. */
export interface Passage { topic: string; topicId: string; subject: string; text: string; ask: string; say: string[]; stems: Set<string>; head: Set<string>; asks: Set<string> }
const stems = (s: string) => new Set(normalize(s).split(' ').filter((w) => w.length > 2 || w === 'ми').map(stem));

/** Дайын сабақтың мәтіні кесек-кесек: түйін, жад орны, ауызша жауап, термин. */
export function passagesOf(t: TopicT): Passage[] {
  const out: Passage[] = [], head = stems(t.title), add = (text: string, ask: string, say: string[]) => { if (text.trim()) out.push({ topic: t.title, topicId: t.id, subject: t.subject, text, ask, say: say.filter((x) => x.trim()), stems: stems(text), head, asks: stems(ask) }); };
  add(t.summary.points.join(' '), t.title, t.summary.points); for (const n of t.summary.numbers) add(n.join(': '), n[0], [n.join(': ')]); for (const c of t.summary.confuse) add(c.join('. '), `${c[0]} ${c[1]}`, [`${c[0]} мен ${c[1]}. ${c[2]}`]);
  for (const l of t.loci) add(`${l.q} ${l.fact}`, l.q, [l.fact]); for (const o of t.oral) add(`${o.q} ${o.keys.map((k) => k.t).join('; ')}`, o.q, o.keys.map((k) => k.t)); for (const w of t.written) add(`${w.q} ${w.model}`, w.q, [w.model]); for (const x of t.terms) add(`${x.term} (${x.latin}): ${x.def}`, `${x.term} ${x.latin} ${x.alt.join(' ')}`, [`${x.term}: ${x.def}`]);
  return out;
}
/** cover – сұрақтың мәнді сөздерінің қанша үлесі табылды; exact – ең сирек сөзі тақырыптың не сұрақтың өзінде тұр ма. */
export function rank(q: string, all: Passage[], max = 4): { p: Passage; s: number; cover: number; exact: boolean }[] {
  const key = keyWords(q), w = key.length ? key : [...stems(q)]; if (!w.length) return []; const df = w.map((x) => Math.log(1 + all.length / all.reduce((n, p) => n + (p.stems.has(x) || p.head.has(x) ? 1 : 0), 1))), sum = df.reduce((a, b) => a + b, 0), rare = w[df.indexOf(Math.max(...df))];
  const nums = [...normalize(q).matchAll(/(\d+)[- ]?([а-яәіңғүұқөһ]{4})/gu)], num = (p: Passage) => nums.reduce((s, [, n, word]) => { const has = [...normalize(`${p.topic} ${p.ask}`).matchAll(new RegExp(`(\\d+)[- ]?${word}`, 'gu'))].map((m) => m[1]); return s + (has.includes(n) ? 4 : has.length ? -4 : 0); }, 0); // «2-класс» дегенде 6-класс емес, дәл 2-класс
  return all.map((p) => ({ p, s: num(p) + w.reduce((s, x, i) => s + ((p.stems.has(x) ? 1 : 0) + (p.head.has(x) ? .6 : 0) + (p.asks.has(x) ? .9 : 0)) * df[i], 0), cover: w.reduce((s, x, i) => s + (p.stems.has(x) || p.head.has(x) || p.asks.has(x) ? df[i] : 0), 0) / sum, exact: p.asks.has(rare) || p.head.has(rare) })).filter((x) => x.s > 1).sort((a, b) => b.s - a.s).slice(0, max);
}
export const searchMaterials = (q: string, all: Passage[], max = 4) => rank(q, all, max).map(({ p }) => ({ topic: p.topic, subject: p.subject, text: p.text.slice(0, 900) }));
