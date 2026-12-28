import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { atlasSources } from '../src/atlas/sources.ts';
import { parseTopic } from './dsl.ts';
import type { SourceT, TopicT } from './schema.ts';

// Қолдану: npm run import [-- biomat-03 ...]. Дереккөз бөліктерін де біріктіреді.
const only = process.argv.slice(2);
let ok = 0; const errors: string[] = [], topics: TopicT[] = [];
const save = (t: TopicT) => writeFileSync(`content/${t.subject}/${t.id}.json`, JSON.stringify(t, null, 1) + '\n');
for (const dir of readdirSync('content-src', { withFileTypes: true })) {
  if (!dir.isDirectory() || dir.name === 'sources') continue;
  for (const f of readdirSync(`content-src/${dir.name}`)) {
    if (!f.endsWith('.txt') || (only.length && !only.includes(f.slice(0, -4)))) continue;
    const path = `content-src/${dir.name}/${f}`;
    try {
      const t = parseTopic(readFileSync(path, 'utf8'), path);
      if (`${t.id}.txt` !== f) throw new Error(`${path}: topic өрісі файл атына сай емес`);
      mkdirSync(`content/${dir.name}`, { recursive: true });
      topics.push(t); if (only.length) save(t); ok++;
    } catch (e) { errors.push((e as Error).message); }
  }
}
const all = (existsSync('content-src/sources') ? readdirSync('content-src/sources') : []).filter((f) => f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(readFileSync(`content-src/sources/${f}`, 'utf8')) as SourceT[]);
if (only.length) writeFileSync('content/sources.json', JSON.stringify(all, null, 1) + '\n');
else {
  // Толық импорт: бір бет екі рет тіркелсе, біріктіріледі; ешкім сілтемеген дереккөз шығарылмайды.
  const byUrl = new Map<string, string>(), alias = new Map<string, string>(), used = new Set(Object.values(atlasSources).flat());
  for (const s of [...all].sort((a, b) => +used.has(b.id) - +used.has(a.id))) { const u = s.url.replace(/\/$/, ''); if (!byUrl.has(u)) byUrl.set(u, s.id); alias.set(s.id, byUrl.get(u)!); }
  for (const t of topics) for (const x of [t, ...t.loci, ...t.quiz, ...t.oral, ...t.written, ...t.cases]) { x.sources = [...new Set(x.sources.map((i) => alias.get(i) ?? i))]; x.sources.forEach((i) => used.add(i)); }
  for (const t of topics) save(t);
  writeFileSync('content/sources.json', JSON.stringify(all.filter((s) => alias.get(s.id) === s.id && used.has(s.id)), null, 1) + '\n');
}
console.log(`Импорт: ${ok} тақырып`); errors.forEach((e) => console.error('ҚАТЕ', e));
if (errors.length) process.exit(1);
