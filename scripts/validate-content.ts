import { existsSync, readFileSync } from 'node:fs';
import { checkTopic, type Issue } from './checks.ts';
import { ImageCredit, Source } from './schema.ts';

// Қолдану: npm run validate [-- biomat-03 ...]
const only = process.argv.slice(2);
const read = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as unknown;
const subjects = read('content/topics.json') as { id: string; topics: { id: string; officialPoints: string[] }[] }[];
const issues: Issue[] = [];
const srcs = Source.array().parse(existsSync('content/sources.json') ? read('content/sources.json') : []);
const ids = new Set(srcs.map((s) => s.id));
if (ids.size !== srcs.length) issues.push({ level: 'error', id: 'sources', msg: 'қайталанған дереккөз идентификаторы' });
if (existsSync('content/image-credits.json')) for (const c of ImageCredit.array().parse(read('content/image-credits.json'))) if (!existsSync(`content/images/${c.file}`)) issues.push({ level: 'error', id: c.file, msg: 'сурет файлы жоқ' });
const questions = new Map<string, string>();
let topics = 0, points = 0, covered = 0;
for (const s of subjects) for (const t of s.topics) {
  if (only.length && !only.includes(t.id)) continue;
  points += t.officialPoints.length;
  const f = `content/${s.id}/${t.id}.json`;
  if (!existsSync(f)) { issues.push({ level: 'error', id: t.id, msg: 'тақырып файлы жоқ' }); continue; }
  const r = checkTopic(read(f), ids, t.officialPoints.length);
  topics++; covered += r.covered.size; issues.push(...r.issues);
  for (const q of r.topic?.quiz ?? []) { const k = q.q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); const was = questions.get(k); if (was) issues.push({ level: 'error', id: q.id, msg: `басқа тақырыпта қайталанған: ${was}` }); else questions.set(k, q.id); }
}
const errors = issues.filter((i) => i.level === 'error'), warns = issues.filter((i) => i.level === 'warn');
warns.slice(0, only.length ? 60 : 15).forEach((i) => console.log(`ескерту ${i.id}: ${i.msg}`)); if (!only.length && warns.length > 15) console.log(`… барлығы ${warns.length} ескерту`);
errors.slice(0, 60).forEach((i) => console.log(`ҚАТЕ ${i.id}: ${i.msg}`));
console.log(`Тақырып ${topics}, тармақ ${covered}/${points}, қате ${errors.length}, ескерту ${warns.length}`);
if (errors.length) process.exit(1);
