/** Силлабус сұрағына толық жауап: биоматериалтануда адамша жазылған сабақ, қалған пәнде конспектінің өзінен. */
import { index } from 'virtual:content';
import { normalize, stem } from '../lib/check.ts';
import { HUMAN } from '../lib/human.ts';
import { SHORT } from '../lib/easy.ts';
import type { Passage } from './materials.ts';

export interface TopicRef { id: string; subject: string; title: string; official: string }
export const TOPICS: TopicRef[] = index.flatMap((s) => s.topics.map((t) => ({ id: t.id, subject: s.id, title: t.title, official: t.official })));
const SKIP = new Set('және мен пен бен үшін туралы түсінік түсінігі оның олардың негізгі практикалық дағдыларды дағдыларын дағдыларындамыту дамыту дайындау үйрету бекіту тіс жегі тісжегі қуысты пломбылауға тәсілі жалпы ақпарат бойынша блек блэк деген дегеніміз қандай қалай неге айт айтшы түсіндір түсіндірші толық маған материалдар материал өкілдері'.split(' '));
const bag = (s: string) => new Set(normalize(s).split(' ').filter((w) => (w.length > 2 || /^\d$/.test(w)) && !SKIP.has(w)).map((w) => (/^\d/.test(w) ? w : stem(w))));
const BAGS = TOPICS.map((t) => ({ t, full: normalize(t.official), sets: [bag(t.official), bag(t.title)] }));
/** Сұрақ силлабустың қай тақырыбы: ұзын атауын толық не жартылай көшірсе де таниды. */
export function topicFor(q: string): { t: TopicRef; score: number } | null {
  const n = normalize(q), b = bag(q); if (!b.size) return null; const num = [...b].filter((x) => /^\d$/.test(x)); let best: { t: TopicRef; score: number } | null = null;
  for (const { t, full, sets } of BAGS) { let score = t.official === q.trim() ? 3 : n.length > 24 && (full.startsWith(n) || n.startsWith(full)) ? 2 : 0; for (const s of sets) { let k = 0; for (const w of b) if (s.has(w)) k++; score = Math.max(score, (2 * k) / (b.size + s.size)); if (num.length && !num.some((x) => s.has(x))) score = Math.min(score, .3); } if (!best || score > best.score) best = { t, score }; }
  if (best && best.score < .8 && /(^|\s)(қалай|неге|қайда|қашан|кім)(\s|$)/.test(n)) best.score = Math.min(best.score, .4); // нақты сұрақ: тақырып емес, дәл жауабы керек
  return best;
}
export const SURE = .5;
/** Ұстаз айтатын сөйлемдер, ретімен. */
export function lecture(id: string, all: Passage[]): string[] {
  const h = HUMAN[id]; if (h) return [...h.slice(0, -1), SHORT, h.at(-1)!];
  const p = all.filter((x) => x.topicId === id); if (!p.length) return []; const main = p[0], extra = p.slice(1).filter((x) => x.say.length === 1 && / мен .+\. /.test(x.say[0]) && x.ask !== main.ask).slice(0, 2); return [...main.say, ...extra.flatMap((x) => x.say)];
}
