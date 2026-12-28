/** Каталогтан іздеу: қазақ жалғауын, орысша, латынша, ағылшынша атын көтереді. */
import { normalize, phraseHit, stem } from '../lib/check.ts';
import type { Library, ModelInfo, PartInfo } from './script.ts';

const STOP = new Set('мен бен пен және не неге қалай қандай қайда деген мынау бұл осы маған бізге туралы көрсет көрсетші түсіндір түсіндірші айт айтшы что как это почему при про зачем покажи объясни the what how why is of'.split(' '));
/** Мәні жоқ сұрау сөздері: мәтіннен іздегенде есепке алынбайды. */
const WEAK = 'қалай жұмыс істейді істейсің деген дегеніміз тұрады тұратын болады бола болып керек пайда қажет айырмашылығы айырмасы түрлері түрі қызметі қызметтері белгілері айырма сипаттама сипатта атқарады қайдан алынады қанша кезде неден сәлем рахмет жасалады әсер етеді ету береді үшін туралы бойынша жіктемесі жіктелуі классификация'.split(' ').map(stem);
export const keyWords = (q: string) => [...new Set(words(q).filter((w) => w.length > 2 || w === 'ми').map(stem))].filter((w) => !WEAK.includes(w));
const words = (q: string) => normalize(q).split(' ').filter((w) => w.length > 1 && !STOP.has(w));
/** Сөз тіркесі сұрақта бар ма: 2, қысқа сөз болса дәл келуі керек. */
function hit(name: string, tokens: string[]) { if (!name) return 0; const n = normalize(name); if (!n) return 0; return phraseHit(n, tokens) ? 1 + n.split(' ').length * .5 : 0; }

export function findModels(query: string, lib: Library, max = 5): { model: ModelInfo; score: number }[] {
  const t = words(query); if (!t.length) return [];
  return lib.models.map((model) => {
    let score = Object.values(model.names).some((n) => t.includes(normalize(n))) ? 1.5 : 0; /* аты дәл өзі */ for (const n of Object.values(model.names)) score += 2 * hit(n, t); for (const n of model.synonyms) score += 1.5 * hit(n, t);
    for (const p of model.parts) score += 1.2 * Math.max(hit(p.name, t), hit(p.latin, t)); const about = normalize(model.about).split(' ').map(stem); for (const w of t) if (about.includes(stem(w))) score += .4; return { model, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, max);
}
/** Сұрақ белгілі бір бөлік туралы ма: «эмаль деген не?». */
export function findPart(query: string, lib: Library, prefer?: string | null): { model: ModelInfo; part: PartInfo } | null {
  const t = words(query); let best: { model: ModelInfo; part: PartInfo } | null = null, top = 0;
  for (const model of lib.models) for (const part of model.parts) { const s = Math.max(hit(part.name, t), hit(part.latin, t)) + (model.id === prefer ? .3 : 0); if (s >= 1.4 && s > top) { top = s; best = { model, part }; } }
  return best;
}
export const similar = (a: string, b: string) => { const x = new Set(words(a).map(stem)), y = new Set(words(b).map(stem)); if (!x.size || !y.size) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.max(x.size, y.size); };
/** Микрофонға мұғалімнің өз сөзі түсіп қалды ма. */
export function isEcho(heard: string, spoken: string): boolean { const h = normalize(heard).split(' ').filter((w) => w.length > 2).map(stem), s = new Set(normalize(spoken).split(' ').map(stem)); if (h.length < 3) return false; return h.filter((w) => s.has(w)).length / h.length >= .7; }
