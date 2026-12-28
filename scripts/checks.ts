// Мазмұн ережелері: validate-content пен бірлік тест ортақ қолданады.
import { GLYPHS } from '../src/components/glyphs.ts';
import { Topic, type TopicT } from './schema.ts';

export interface Issue { level: 'error' | 'warn'; id: string; msg: string }
export const TARGET = { quiz: 30, hard: 10, mid: 12, easy: 8, oral: 5, written: 3, cases: 2, terms: 10 };
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const LAZY = /^(барлығы|бәрі|барлық жауап|а және б|жоғарыда|дұрыс жауап жоқ)/i;
const FORBID = [/емтиханда (дәл )?(осылай|міндетті түрде) кел/i, /TODO|жақында қосылады|lorem/i, /тарлап/i, /тригеминальды/i, /https?:\/\//];
const tokens = (s: string) => new Set(norm(s).split(' ').filter((w) => w.length > 3));
const similar = (a: Set<string>, b: Set<string>) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.max(1, Math.min(a.size, b.size)); };
export const longestIds = (t: TopicT) => t.quiz.filter((q) => 'options' in q && q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length)).map((q) => q.id);
export const longestShare = (t: TopicT) => longestIds(t).length / Math.max(1, t.quiz.filter((q) => 'options' in q).length);

export function checkTopic(raw: unknown, sourceIds: Set<string>, pointCount: number): { issues: Issue[]; topic?: TopicT; covered: Set<number> } {
  const issues: Issue[] = [], covered = new Set<number>();
  const p = Topic.safeParse(raw);
  if (!p.success) return { covered, issues: p.error.issues.slice(0, 12).map((i) => ({ level: 'error', id: (raw as { id?: string })?.id ?? '?', msg: `схема: ${i.path.join('.')}: ${i.message}` })) };
  const t = p.data;
  const err = (id: string, msg: string) => issues.push({ level: 'error', id, msg }), warn = (id: string, msg: string) => issues.push({ level: 'warn', id, msg });
  for (const x of [...t.loci, ...t.quiz, ...t.oral, ...t.written, ...t.cases]) {
    if (x.verified && !x.sources.length) err(x.id, 'verified: true, бірақ дереккөз жоқ');
    for (const s of x.sources) if (!sourceIds.has(s)) err(x.id, `белгісіз дереккөз ${s}`);
  }
  for (const s of t.sources) if (!sourceIds.has(s)) err(t.id, `белгісіз дереккөз ${s}`);
  for (const f of FORBID) if (f.test(JSON.stringify(t))) err(t.id, `тыйым салынған мәтін: ${f}`);
  t.loci.forEach((l) => l.glyphs.forEach((g) => { if (!(g in GLYPHS)) err(l.id, `белгі жоқ: ${g}`); }));
  t.quiz.forEach((q, i) => {
    if ('options' in q) {
      if (new Set(q.options.map(norm)).size !== 4 && new Set(q.options.map((o) => o.trim())).size !== 4) err(q.id, 'нұсқалар қайталанады');
      if (q.options.some((o) => LAZY.test(o))) err(q.id, '«барлығы дұрыс» түріндегі нұсқа');
      q.whyWrong.forEach((w, k) => { if (k !== q.answer && !w.trim()) err(q.id, 'қате нұсқаның түсіндірмесі бос'); });
      if (q.type === 'not' && !/ЕМЕС|қате|болмайды|жатпайды|тән емес/i.test(q.q)) warn(q.id, 'not сұрағында теріс мағына жоқ');
    }
    const a = tokens(q.q);
    t.quiz.slice(i + 1).forEach((o) => { if (norm(o.q) === norm(q.q)) err(o.id, `қайталанған сұрақ: ${q.id}`); else if (a.size > 5 && similar(a, tokens(o.q)) > 0.9) warn(o.id, `${q.id} сұрағына өте ұқсас`); });
  });
  if (t.quiz.length > 5 && longestShare(t) > 0.35) err(t.id, `дұрыс жауап ең ұзын болатын сұрақ ${Math.round(longestShare(t) * 100)}% (шегі 35%): ${longestIds(t).map((x) => x.split('-')[2]).join(' ')}`);
  const single = t.quiz.filter((q) => q.type === 'single').length;
  if (single / t.quiz.length < 0.6) err(t.id, `бір жауапты сұрақ ${Math.round((100 * single) / t.quiz.length)}% (кемінде 60%)`);
  t.written.forEach((w) => {
    if (w.kind === 'essay' && (w.keys.length < 3 || !w.model)) err(w.id, 'жазбаша сұраққа кемінде 3 тірек ой мен үлгі керек');
    if (w.kind === 'fill' && (w.rows.length < 2 || w.rows.some((r) => r.length !== w.rows[0].length) || !w.rows.flat().some((c) => /^\{\{.+\}\}$/.test(c)))) err(w.id, 'кесте: жол ұзындығы бірдей, кемінде бір {{бос орын}} болуы керек');
    if (w.kind === 'chain' && !w.chain.some((c) => /^\{\{.+\}\}$/.test(c))) err(w.id, 'тізбекте {{бос орын}} жоқ');
    if ([...w.rows.flat(), ...w.chain].some((c) => c.includes('{{') && !/^\{\{[^{}]+\}\}$/.test(c))) err(w.id, 'ұяшық толығымен {{...}} болуы керек');
  });
  if (t.summary.table.some((r) => r.length !== t.summary.table[0].length)) err(t.id, 'конспект кестесінің жолдары әртүрлі');
  for (const x of [...t.oral, ...t.written, ...t.algos]) for (const n of x.points) { if (n > pointCount) err(x.id, `${n}-тармақ жоқ`); else covered.add(n); }
  for (let n = 1; n <= pointCount; n++) if (!covered.has(n)) err(t.id, `${n}-ресми тармақ сұраққа байланбаған`);
  const kinds = new Set(t.oral.map((o) => o.kind)); for (const k of ['theory', 'compare', 'practice'] as const) if (!kinds.has(k)) warn(t.id, `ауызша «${k}» түрі жоқ`);
  const lv = (n: number) => t.quiz.filter((q) => q.level === n).length;
  const low = (name: string, n: number, need: number) => { if (n < need) warn(t.id, `${name}: ${n}/${need}`); };
  low('тест', t.quiz.length, TARGET.quiz); low('қиын', lv(3), TARGET.hard); low('орта', lv(2), TARGET.mid); low('жеңіл', lv(1), TARGET.easy);
  low('ауызша', t.oral.length, TARGET.oral); low('жазбаша', t.written.length, TARGET.written); low('жағдай', t.cases.length, TARGET.cases); low('термин', t.terms.length, TARGET.terms);
  return { issues, topic: t, covered };
}
