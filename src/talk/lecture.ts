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
/** Сөз ішінде тақырыптың аты бар ма: «шицті түсінбедім» десе, сол тақырып керек. */
const topicNamed = (n: string) => { const w = [...bag(n.replace(/түсін\S*|ұқпа\S*|оңай\S*|қайта|басқаша|жеңіл\S*|мына|мынау|сабақ\S*|мысалы|мендегі|сұрақ\S*|одан|проще|понял|понимаю|урок\S*/g, ' '))]; return w.length > 0 && BAGS.some((b) => w.filter((x) => b.sets[1].has(x) || b.sets[0].has(x)).length / w.length >= .6); };
/** Оқушы нақты сұрақ емес, көмек сұрап тұр ма. */
export function intent(q: string): 'again' | 'all' | 'hi' | null {
  const n = normalize(q); if (/түсінбе|түсініксіз|ұқпадым|не понял|не понимаю|непонятно|оңайырақ|оңайлат|жеңілдет|проще|қайта (түсіндір|айт)|басқаша айт/.test(n) && n.split(' ').length < 18 && !topicNamed(n)) return 'again';
  if (/(бәрін|барлық|барлығын|бүкіл|толық|все|всё).*(түсін|үйрет|сабақ|айт|тақырып|урок|объясни|понять)/.test(n) && n.split(' ').length < 16) return 'all'; if (/^(сәлем|сәлеметсіз|салем|привет|здравствуй|қалайсың)/.test(n) && n.split(' ').length < 5) return 'hi'; return null;
}
/** Ұқсас тақырыптар: дәл жауабы болмаса, таңдауға ұсынылады. */
export function similarTopics(q: string, all: Passage[], max = 4): TopicRef[] {
  const w = [...bag(q)]; if (!w.length) return []; const by = new Map<string, number>(); for (const p of all) { let k = 0; for (const x of w) if (p.stems.has(x) || p.head.has(x)) k++; if (k) by.set(p.topicId, Math.max(by.get(p.topicId) ?? 0, k + (w.some((x) => p.head.has(x)) ? .5 : 0))); }
  return [...by].filter(([, k]) => k / w.length >= .34).sort((a, b) => b[1] - a[1]).slice(0, max).map(([id]) => TOPICS.find((t) => t.id === id)!);
}
/** «Түсінбедім» дегенде: сол тақырыптың өзі, бірақ қысқа сұрақ-жауаппен. */
export function simpler(id: string, all: Passage[]): string[] { const p = all.filter((x) => x.topicId === id && x.say.length === 1 && x.ask.endsWith('?') && x.say[0].length < 140).slice(0, 7), h = HUMAN[id]; return ['Жарайды, асықпай, басқаша айтайын.', ...p.map((x) => `${x.ask} ${/[.!?]$/.test(x.say[0]) ? x.say[0] : `${x.say[0]}.`}`), ...(h ? [SHORT, h.at(-1)!] : [])]; }
/** Ұстаз айтатын сөйлемдер, ретімен. */
export function lecture(id: string, all: Passage[]): string[] {
  const h = HUMAN[id]; if (h) return [...h.slice(0, -1), SHORT, h.at(-1)!];
  const p = all.filter((x) => x.topicId === id); if (!p.length) return []; const main = p[0], extra = p.slice(1).filter((x) => x.say.length === 1 && / мен .+\. /.test(x.say[0]) && x.ask !== main.ask).slice(0, 2); return [...main.say, ...extra.flatMap((x) => x.say)];
}
