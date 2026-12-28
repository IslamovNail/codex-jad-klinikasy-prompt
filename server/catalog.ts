/** Кітапхана каталогы мен кафедра материалынан іздеу. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TopicT } from '../scripts/schema.ts';
import { normalize, stem } from '../src/lib/check.ts';
import type { Library } from '../src/talk/script.ts';

export const loadLibrary = (root: string) => JSON.parse(readFileSync(join(root, 'library/manifest.json'), 'utf8')) as Library;
export interface Passage { topic: string; subject: string; text: string; stems: Set<string>; head: Set<string> }
const stems = (s: string) => new Set(normalize(s).split(' ').filter((w) => w.length > 2).map(stem));

/** Дайын сабақтың мәтіні кесек-кесек: түйін, жад орны, ауызша жауап. */
export function loadMaterials(root: string): Passage[] {
  const out: Passage[] = []; for (const subject of ['biomat', 'anat', 'biochem', 'immuno', 'odonto']) for (const f of readdirSync(join(root, 'content', subject))) {
    if (!f.endsWith('.json')) continue; const t = JSON.parse(readFileSync(join(root, 'content', subject, f), 'utf8')) as TopicT, head = stems(t.title), add = (text: string) => { if (text.trim()) out.push({ topic: t.title, subject, text, stems: stems(text), head }); };
add(t.summary.points.join(' ')); for (const n of t.summary.numbers) add(n.join(': ')); for (const c of t.summary.confuse) add(c.join('. '));
    for (const l of t.loci) add(`${l.q} ${l.fact}`); for (const o of t.oral) add(`${o.q} ${o.keys.map((k) => k.t).join('; ')}`); for (const w of t.written) add(`${w.q} ${w.model}`); for (const x of t.terms) add(`${x.term} (${x.latin}): ${x.def}`);
  } return out;
}
export function searchMaterials(q: string, all: Passage[], max = 4) {
  const w = [...stems(q)]; if (!w.length) return []; const df = w.map((x) => all.reduce((n, p) => n + (p.stems.has(x) || p.head.has(x) ? 1 : 0), 1));
  return all.map((p) => ({ p, s: w.reduce((s, x, i) => s + ((p.stems.has(x) ? 1 : 0) + (p.head.has(x) ? .6 : 0)) * Math.log(1 + all.length / df[i]), 0) })).filter((x) => x.s > 1).sort((a, b) => b.s - a.s).slice(0, max).map(({ p }) => ({ topic: p.topic, subject: p.subject, text: p.text.slice(0, 900) }));
}
/** Claude оқитын ықшам каталог. Реті өзгермейді, сондықтан кэштеледі. */
export const catalogText = (lib: Library) => lib.models.map((m) => `## ${m.id}\n${m.names.kk} (${m.names.la}). ${m.about} Дәлдігі: ${m.accuracy}.\nБөліктері: ${m.parts.map((p) => `${p.id} = ${p.name}${p.latin ? ` / ${p.latin}` : ''}${p.off ? ' (жасырын, show керек)' : ''}`).join('; ')}\nАнимациялары: ${m.clips.map((c) => `${c.id} (${c.seconds} с): ${c.about}`).join('; ')}\nЕскерту: ${m.notes.join(' ')}`).join('\n\n');
