// content-src/*.txt пішімін Topic нысанына айналдырады. Пішім сипаттамасы: AGENTS.md
import type { TopicT, KeyT, QuizT } from './schema.ts';

export class DslError extends Error {}
const split = (s: string, sep: string) => s.split(sep).map((x) => x.trim());
const list = (s: string) => split(s, ',').filter(Boolean);
const groups = (s: string) => split(s, ',').filter(Boolean).map((g) => split(g, '/').filter(Boolean));

export function parseTopic(src: string, file = ''): TopicT {
  const lines = src.replace(/\r/g, '').split('\n');
  const meta: Record<string, string> = {};
  const blocks: { name: string; arg: string[]; lines: [number, string][] }[] = [];
  lines.forEach((raw, i) => {
    const l = raw.trim();
    if (!l || l.startsWith('//')) return;
    if (l.startsWith('== ')) { const [name, ...arg] = split(l.slice(3), '|'); blocks.push({ name, arg, lines: [] }); return; }
    if (blocks.length) blocks[blocks.length - 1].lines.push([i + 1, l]);
    else { const k = l.indexOf(':'); if (k < 0) throw new DslError(`${file}:${i + 1} метажол қате`); meta[l.slice(0, k).trim()] = l.slice(k + 1).trim(); }
  });
  const id = meta.topic;
  if (!id) throw new DslError(`${file}: topic жоқ`);
  const sources = list(meta.src ?? '');
  const n2 = (n: number) => String(n).padStart(2, '0');
  const fail = (n: number, m: string): never => { throw new DslError(`${file}:${n} ${m}`); };
  const key = (s: string, n: number): KeyT => {
    const m = /^(.*)\[([^\]]+)\]$/.exec(s);
    if (!m) return fail(n, 'тірек ойда [түйін, сөздер] жоқ');
    return { t: m[1].trim(), kw: groups(m[2]) };
  };
  const points = (a: string[]) => { const p = a.find((x) => /^p:/.test(x)); return p ? list(p.slice(2)).map(Number) : []; };
  const t: TopicT = {
    id, subject: id.split('-')[0] as TopicT['subject'], title: meta.title ?? '', room: meta.room ?? '', sources,
    summary: { points: [], table: [], numbers: [], confuse: [], mnemonics: [] },
    loci: [], quiz: [], oral: [], written: [], cases: [], terms: [], algos: [],
  };
  // ортақ жолдар: src:, !unverified
  const shared = (o: { sources: string[]; verified: boolean }, l: string) => {
    if (l.startsWith('src:')) { o.sources = list(l.slice(4)); return true; }
    if (l === '!unverified') { o.verified = false; return true; }
    return false;
  };
  const row = (l: string) => split(l.replace(/^\|/, '').replace(/\|$/, ''), '|');
  for (const b of blocks) {
    if (b.name === 'summary') for (const [n, l] of b.lines) {
      if (l.startsWith('* ')) t.summary.points.push(l.slice(2));
      else if (l.startsWith('|')) t.summary.table.push(row(l));
      else if (l.startsWith('# ')) { const p = split(l.slice(2), '::'); if (p.length !== 2) fail(n, '# мән :: мағына'); t.summary.numbers.push(p as [string, string]); }
      else if (l.startsWith('<> ')) { const p = split(l.slice(3), '::'); if (p.length !== 3) fail(n, '<> A :: B :: айырма'); t.summary.confuse.push(p as [string, string, string]); }
      else if (l.startsWith('~ ')) { const p = split(l.slice(2), '::'); if (p.length !== 2) fail(n, '~ тіркес :: тізім'); t.summary.mnemonics.push(p as [string, string]); }
      else fail(n, `summary жолы танылмады: ${l.slice(0, 40)}`);
    }
    else if (b.name === 'loci') for (const [n, l] of b.lines) {
      if (l.startsWith('@ ')) { t.loci.push({ id: `${id}-l${n2(t.loci.length + 1)}`, q: '', fact: '', image: '', story: '', glyphs: list(l.slice(2)), sources, verified: true }); continue; }
      const o = t.loci.at(-1) ?? fail(n, 'locus @ белгісінен басталады');
      if (shared(o, l)) continue;
      const v = l.slice(2).trim();
      if (l.startsWith('q:')) o.q = v; else if (l.startsWith('a:')) o.fact = v; else if (l.startsWith('i:')) o.image = v; else if (l.startsWith('s:')) o.story = v;
      else fail(n, `locus жолы танылмады: ${l.slice(0, 40)}`);
    }
    else if (b.name === 'quiz') for (const [n, l] of b.lines) {
      if (l.startsWith('? ')) {
        const k = l.indexOf('|'); const [lev, type] = l.slice(2, k).trim().split(/\s+/);
        const c = { id: `${id}-q${n2(t.quiz.length + 1)}`, topicId: id, level: Number(lev) as 1 | 2 | 3, q: l.slice(k + 1).trim(), explain: '', sources, verified: true };
        if (type === 'order') t.quiz.push({ ...c, type, steps: [] });
        else if (type === 'match') t.quiz.push({ ...c, type, pairs: [] });
        else if (type === 'single' || type === 'case' || type === 'not') t.quiz.push({ ...c, type, options: [], answer: 0, whyWrong: [] });
        else fail(n, `сұрақ түрі қате: ${type}`);
        continue;
      }
      const o: QuizT = t.quiz.at(-1) ?? fail(n, 'сұрақ ? белгісінен басталады');
      if (shared(o, l)) continue;
      if (l.startsWith('= ')) o.explain = l.slice(2);
      else if (l.startsWith('seen:')) o.seenIn = list(l.slice(5));
      else if (o.type === 'order' && /^\d+\. /.test(l)) o.steps.push(l.replace(/^\d+\. /, ''));
      else if (o.type === 'match' && l.includes('=>')) o.pairs.push(split(l, '=>') as [string, string]);
      else if ('options' in o && l.startsWith('+ ')) { o.answer = o.options.length; o.options.push(l.slice(2)); o.whyWrong.push(''); }
      else if ('options' in o && l.startsWith('- ')) { const [a, w] = split(l.slice(2), '::'); if (!w) fail(n, 'қате нұсқада «:: неге» жоқ'); o.options.push(a); o.whyWrong.push(w); }
      else fail(n, `сұрақ жолы танылмады: ${l.slice(0, 40)}`);
    }
    else if (b.name === 'oral') for (const [n, l] of b.lines) {
      if (l.startsWith('? ')) { const a = split(l.slice(2), '|'); t.oral.push({ id: `${id}-o${n2(t.oral.length + 1)}`, kind: a[0] as 'theory', q: a[1], keys: [], followups: [], points: points(a), sources, verified: true }); continue; }
      const o = t.oral.at(-1) ?? fail(n, 'oral ? белгісінен басталады');
      if (shared(o, l)) continue;
      if (l.startsWith('* ')) o.keys.push(key(l.slice(2), n));
      else if (l.startsWith('> ')) { const [q, a] = split(l.slice(2), '::'); if (!a) fail(n, '> сұрақ :: жауап'); o.followups.push({ q, a }); }
      else fail(n, `oral жолы танылмады: ${l.slice(0, 40)}`);
    }
    else if (b.name === 'written') for (const [n, l] of b.lines) {
      if (l.startsWith('? ')) { const a = split(l.slice(2), '|'); t.written.push({ id: `${id}-w${n2(t.written.length + 1)}`, kind: a[0] as 'essay', q: a[1], points: points(a), keys: [], model: '', rows: [], chain: [], sources, verified: true }); continue; }
      const o = t.written.at(-1) ?? fail(n, 'written ? белгісінен басталады');
      if (shared(o, l)) continue;
      if (l.startsWith('* ')) o.keys.push(key(l.slice(2), n));
      else if (l.startsWith('= ')) o.model = o.model ? `${o.model}\n${l.slice(2)}` : l.slice(2);
      else if (l.startsWith('|')) o.rows.push(row(l));
      else if (l.includes('->')) o.chain.push(...split(l, '->').filter(Boolean));
      else fail(n, `written жолы танылмады: ${l.slice(0, 40)}`);
    }
    else if (b.name === 'cases') for (const [n, l] of b.lines) {
      if (l.startsWith('? ')) { t.cases.push({ id: `${id}-c${n2(t.cases.length + 1)}`, text: l.slice(2), qs: [], sources, verified: true }); continue; }
      const o = t.cases.at(-1) ?? fail(n, 'case ? белгісінен басталады');
      if (shared(o, l)) continue;
      if (l.startsWith('q:')) { const k = key(l.slice(2).trim(), n); o.qs.push({ q: k.t, kw: k.kw, a: '' }); }
      else if (l.startsWith('a:')) { const q = o.qs.at(-1) ?? fail(n, 'a: алдында q: жоқ'); q.a = l.slice(2).trim(); }
      else fail(n, `case жолы танылмады: ${l.slice(0, 40)}`);
    }
    else if (b.name === 'terms') for (const [n, l] of b.lines) {
      const [left, def] = split(l, '::'); if (!def) fail(n, 'термин :: анықтама');
      const [main, ...alt] = split(left, ' / '); const m = /^(.*?)\s*\(([^)]*)\)$/.exec(main);
      t.terms.push({ id: `${id}-t${n2(t.terms.length + 1)}`, term: m ? m[1] : main, latin: m ? m[2] : '', alt, def });
    }
    else if (b.name === 'algo') t.algos.push({ id: `${id}-a${n2(t.algos.length + 1)}`, title: b.arg[0] ?? '', points: points(b.arg), steps: b.lines.map(([, l]) => l.replace(/^\d+\.\s*/, '')) });
    else throw new DslError(`${file}: белгісіз бөлім ${b.name}`);
  }
  // Дереккөзі жоқ элемент расталған деп есептелмейді.
  for (const x of [...t.loci, ...t.quiz, ...t.oral, ...t.written, ...t.cases]) if (!x.sources.length) x.verified = false;
  return t;
}
