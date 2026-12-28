// REPORT.md ішіндегі <!--auto--> бөлігін мазмұннан қайта санайды. Қолмен жазылған бөлікке тимейді.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { checkTopic, longestShare, TARGET } from './checks.ts';
import type { Scheme } from '../src/atlas/types.ts';
import type { SourceT, TopicT } from './schema.ts';

const read = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
const subjects = read('content/topics.json') as { id: string; name: string; topics: { id: string; title: string; officialPoints: string[] }[] }[];
const sources = read('content/sources.json') as SourceT[], ids = new Set(sources.map((s) => s.id));
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { schemes } = (await vite.ssrLoadModule('/src/atlas/index.ts')) as { schemes: Scheme[] };
await vite.close();
const hot = (s: Scheme) => (s.kind === 'pins' ? s.labels.length : s.kind === 'flow' ? s.edges.filter((e) => e.id).length : 0);
const row = (c: (string | number)[]) => `| ${c.join(' | ')} |`, sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const out: string[] = [], gaps: string[] = [], unv: string[] = [], tot: number[][] = [], ver: number[][] = [];
for (const s of subjects) {
  const T: TopicT[] = []; let cov = 0, pts = 0;
  for (const m of s.topics) {
    pts += m.officialPoints.length; const f = `content/${s.id}/${m.id}.json`;
    if (!existsSync(f)) { gaps.push(`${m.id}: тақырып жоқ`); continue; }
    const r = checkTopic(read(f), ids, m.officialPoints.length); cov += r.covered.size; if (!r.topic) { gaps.push(`${m.id}: схема қатесі`); continue; }
    T.push(r.topic); const t = r.topic, lv = (n: number) => t.quiz.filter((q) => q.level === n).length;
    const low = ([['тест', t.quiz.length, TARGET.quiz], ['қиын', lv(3), TARGET.hard], ['орташа', lv(2), TARGET.mid], ['жеңіл', lv(1), TARGET.easy], ['ауызша', t.oral.length, TARGET.oral], ['жазбаша', t.written.length, TARGET.written], ['жағдай', t.cases.length, TARGET.cases], ['термин', t.terms.length, TARGET.terms]] as [string, number, number][]).filter(([, a, b]) => a < b);
    if (low.length) gaps.push(`${t.id}: ${low.map(([n, a, b]) => `${n} ${a}/${b}`).join(', ')}`);
    const u = [...t.loci, ...t.quiz, ...t.oral, ...t.written, ...t.cases].filter((x) => !x.verified).length; if (u) unv.push(`${t.id}: ${u}`);
  }
  const g = <K extends 'loci' | 'quiz' | 'oral' | 'written' | 'cases' | 'terms' | 'algos'>(k: K) => T.flatMap((t) => t[k] as TopicT[K][number][]);
  const at = schemes.filter((x) => x.subject === s.id);
  const q = g('quiz'), lv = (n: number) => q.filter((x) => x.level === n).length;
  tot.push([T.length, cov, pts, q.length, lv(3), lv(2), lv(1), g('loci').length, g('oral').length, g('written').length, g('cases').length, g('terms').length, g('algos').length, at.length, sum(at.map(hot))]);
  const all = [...g('loci'), ...q, ...g('oral'), ...g('written'), ...g('cases')], yes = all.filter((x) => x.verified).length;
  ver.push([yes, all.length - yes, q.filter((x) => x.verified).length, q.filter((x) => !x.verified).length, at.filter((x) => x.sources.length).length, at.filter((x) => !x.sources.length).length, Math.round((100 * sum(T.map((t) => longestShare(t)))) / Math.max(1, T.length))]);
}
const names = subjects.map((s) => s.name), add = (m: number[][]) => m[0].map((_, i) => sum(m.map((r) => r[i])));
const table = (head: string[], m: number[][], last?: (string | number)[]) => out.push(row(head), row(head.map(() => '---')), ...m.map((r, i) => row([names[i], ...r])), ...(last ? [row(last)] : []), '');
out.push('### Элемент саны', ''); table(['Пән', 'Тақырып', 'Қамтылған тармақ', 'Ресми тармақ', 'Тест', 'Қиын', 'Орташа', 'Жеңіл', 'Орын', 'Ауызша', 'Жазбаша', 'Жағдай', 'Термин', 'Алгоритм', 'Атлас', 'Атлас сұрағы'], tot, ['**Барлығы**', ...add(tot)]);
out.push('### Дереккөзбен расталуы', '', '«Расталған» белгісі: элемент кемінде бір ашылып оқылған дереккөзге сілтейді. Расталмағаны қолданбада «Тексерілмеген» деп тұрады, сынаққа кірмейді.', '');
const v = add(ver); table(['Пән', 'Расталған элемент', 'Расталмаған', 'Расталған тест', 'Расталмаған тест', 'Дереккөзі бар схема', 'Дереккөзсіз схема', 'Дұрыс жауап ең ұзыны, %'], ver, ['**Барлығы**', ...v.slice(0, 6), '–']);
out.push(`Дереккөз саны: ${sources.length}.`, '');
out.push('### Нысанаға жетпеген жерлер', '', ...(gaps.length ? gaps.map((x) => `- ${x}`) : ['Жоқ.']), '', '### Расталмаған элементі бар тақырыптар', '', unv.length ? unv.join('; ') : 'Жоқ.', '');
if (existsSync('dist/index.html')) out.push('Құрастырылған жинақ: dist қалтасы.', '');
const old = existsSync('REPORT.md') ? readFileSync('REPORT.md', 'utf8') : '# Есеп\n\n<!--auto-->\n<!--/auto-->\n';
writeFileSync('REPORT.md', old.replace(/<!--auto-->[\s\S]*<!--\/auto-->/, () => `<!--auto-->\n${out.join('\n')}\n<!--/auto-->`));
console.log(out.join('\n'));
