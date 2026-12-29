import { credits, images, index, load, sources } from 'virtual:content';
import type { QuizT, SourceT, TopicT } from '../../scripts/schema.ts';
import { schemes, hotspotsFor } from '../atlas/index.ts';
import type { Item } from './srs.ts';
import { subjectOf, type SubjectId } from './store.ts';

export { credits, images, index, sources };
const cache = new Map<string, TopicT>(), raw = new Map<SubjectId, Record<string, string>>(), wait = new Map<SubjectId, Promise<void>>();
/** Пән мәтіні әлі жүктелмесе, Promise лақтырады: экранды Suspense күттіреді. */
export function need(s: SubjectId): Record<string, string> {
  const r = raw.get(s); if (r) return r;
  let p = wait.get(s); if (!p) { p = load[s]().then((m) => { raw.set(s, m.raw); }); wait.set(s, p); p.catch(() => wait.delete(s)); }
  throw p;
}
export function topic(id: string): TopicT {
  let t = cache.get(id);
  if (!t) { t = JSON.parse(need(subjectOf(id))[id]) as TopicT; t.quiz = [...t.quiz, ...hotspotsFor(id)]; cache.set(id, t); }
  return t;
}
export const hasTopic = (id: string) => index.some((s) => s.topics.some((t) => t.id === id));
const srcMap = new Map<string, SourceT>(sources.map((s) => [s.id, s]));
export const source = (id: string) => srcMap.get(id);
export const subjectInfo = (id: SubjectId) => index.find((s) => s.id === id)!;
export const topicMeta = (id: string) => subjectInfo(subjectOf(id)).topics.find((t) => t.id === id)!;
export const topicOf = (itemId: string) => itemId.split('-').slice(0, 2).join('-');

const itemCache = new Map<SubjectId, Item[]>();
/** Қайталау жүйесіне кіретін элементтер. Өзегі: факт, 10 қиын сұрақ, 2 ауызша. */
export function items(subject: SubjectId): Item[] {
  let r = itemCache.get(subject);
  if (!r) {
    r = subjectInfo(subject).topics.flatMap((t) => {
      let hard = 0;
      return [
        ...t.l.map(([id]): Item => ({ id, topicId: t.id, kind: 'l', level: 1, core: true })),
        ...t.q.map(([id, , level]): Item => ({ id, topicId: t.id, kind: 'q', level, core: level === 3 && ++hard <= 10 })),
        ...t.o.map(([id], i): Item => ({ id, topicId: t.id, kind: 'o', level: 1, core: i < 2 })),
      ];
    });
    itemCache.set(subject, r);
  }
  return r;
}
export function findQuiz(id: string): QuizT { return topic(topicOf(id)).quiz.find((q) => q.id === id)!; }
export interface QuizMeta { id: string; topicId: string; verified: boolean; level: 1 | 2 | 3; type: QuizT['type'] }
export function quizMeta(subject: SubjectId): QuizMeta[] {
  return subjectInfo(subject).topics.flatMap((t) => [
    ...t.q.map(([id, v, level, type]) => ({ id, topicId: t.id, verified: !!v, level, type })),
    ...hotspotsFor(t.id).map((q) => ({ id: q.id, topicId: t.id, verified: q.verified, level: q.level, type: q.type })),
  ]);
}
export const atlasFor = (topicId: string) => schemes.filter((s) => s.topics.includes(topicId));
export const atlasOf = (subject: SubjectId) => schemes.filter((s) => s.subject === subject);
export const typeName: Record<QuizT['type'], string> = { single: 'Бір жауап', case: 'Клиникалық жағдай', not: 'Қайсысы ЕМЕС', order: 'Ретін қою', match: 'Сәйкестендіру', hotspot: 'Суреттен табу' };
export const levelName = { 1: 'Жеңіл', 2: 'Орташа', 3: 'Қиын' } as const;
/** Тақырыптың сөйлемдері: дауыс танығанда терминдерді дұрыс естуге керек. */
export async function topicWords(itemId: string): Promise<string[]> {
  const t = topic(topicOf(itemId)), out: string[] = [], walk = (x: unknown) => { if (typeof x === 'string') out.push(...x.split(/[.;:!?\n]+/)); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
  walk([t.summary, t.oral, t.written, t.terms, t.cases, t.algos]); return out;
}
