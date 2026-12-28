// Қолмен тексеруге кездейсоқ элементтер шығарады: node scripts/sample.ts <пән> <саны> [бастау саны]
import { readdirSync, readFileSync } from 'node:fs';
import type { SourceT, TopicT } from './schema.ts';

const [subject, n = '40', seed = '1'] = process.argv.slice(2);
let x = +seed * 7919 + 17; const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
const src = new Map((JSON.parse(readFileSync('content/sources.json', 'utf8')) as SourceT[]).map((s) => [s.id, s.title]));
const topics = readdirSync(`content/${subject}`).map((f) => JSON.parse(readFileSync(`content/${subject}/${f}`, 'utf8')) as TopicT);
const items: string[] = topics.flatMap((t) => [
  ...t.quiz.map((q) => `[${q.id}] ${q.type} L${q.level} ${q.q}\n   ${'options' in q ? q.options.map((o, i) => `${i === q.answer ? '✔' : '✘'} ${o}${q.whyWrong[i] ? ` (${q.whyWrong[i]})` : ''}`).join('\n   ') : q.type === 'order' ? q.steps.join(' → ') : q.type === 'match' ? q.pairs.map((p) => p.join(' = ')).join('; ') : ''}\n   Түсіндірме: ${q.explain} {${q.sources.map((s) => src.get(s) ?? s).join('; ').slice(0, 160)}}`),
  ...t.loci.map((l) => `[${l.id}] ${l.q} → ${l.fact} | Сурет: ${l.image}`),
  ...t.oral.map((o) => `[${o.id}] ${o.q}\n   ${o.keys.map((k) => k.t).join('; ')}\n   ${o.followups.map((f) => `${f.q} → ${f.a}`).join(' | ')}`),
  ...t.terms.map((m) => `[${m.id}] ${m.term} (${m.latin}): ${m.def}`),
]);
for (let i = 0; i < +n && items.length; i++) console.log(items.splice(Math.floor(rnd() * items.length), 1)[0]);
