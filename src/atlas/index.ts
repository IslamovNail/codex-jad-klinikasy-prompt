import type { QuizT } from '../../scripts/schema.ts';
import { anat } from './anat.ts';
import { biochem } from './biochem.tsx';
import { biomat } from './biomat.tsx';
import { immuno } from './immuno.tsx';
import { odonto } from './odonto.tsx';
import { atlasSources } from './sources.ts';
import type { Scheme } from './types.ts';

export const schemes: Scheme[] = [...biomat, ...anat, ...biochem, ...immuno, ...odonto].map((s) => ({ ...s, sources: atlasSources[s.id] ?? [] }));
export const scheme = (id: string) => schemes.find((s) => s.id === id);

/** Суреттегі әр белгіден бір сұрақ. Сұрақ схеманың бірінші тақырыбына тіркеледі. */
export function hotspotsFor(topicId: string): QuizT[] {
  return schemes.filter((s) => s.topics[0] === topicId).flatMap((s): QuizT[] => {
    const common = (id: string, q: string, explain: string) => ({ id: `${topicId}-h-${s.id}-${id}`, topicId, type: 'hotspot' as const, level: 2 as const, q, explain, sources: s.sources, verified: s.sources.length > 0, atlasId: s.id, labelId: id });
    if (s.kind === 'pins') return s.labels.map((l) => common(l.id, `Суреттен табыңыз: ${l.kz}${l.la ? ` (${l.la})` : ''}`, l.info ? `${l.kz}: ${l.info}.` : `${s.title}: ${l.kz}${l.la ? ` (${l.la})` : ''}.`));
    if (s.kind === 'flow') return s.edges.filter((e) => e.id).map((e) => common(e.id!, 'Схемада жасырылған буын қайсы?', `Жасырылған буын: ${e.t}.${s.note ? ` ${s.note}` : ''}`));
    return [];
  });
}
