import { z } from 'zod';

const text = z.string().trim().min(1);
const srcs = z.array(z.string().regex(/^src-[a-z0-9-]+$/));
const base = { id: text, sources: srcs, verified: z.boolean() };

/** Тірек ой: kw – топтар тізімі, әр топ ішінде синонимдер. */
export const Key = z.object({ t: text, kw: z.array(z.array(text).min(1)).min(1) }).strict();
const common = { ...base, topicId: text, level: z.union([z.literal(1), z.literal(2), z.literal(3)]), q: text, explain: text, seenIn: z.array(text).optional() };

export const Choice = z.object({
  ...common, type: z.enum(['single', 'case', 'not']),
  options: z.array(text).length(4), answer: z.number().int().min(0).max(3), whyWrong: z.array(z.string()).length(4),
}).strict();
export const Order = z.object({ ...common, type: z.literal('order'), steps: z.array(text).min(3).max(8) }).strict();
export const Match = z.object({ ...common, type: z.literal('match'), pairs: z.array(z.tuple([text, text])).min(3).max(6) }).strict();
export const Hotspot = z.object({ ...common, type: z.literal('hotspot'), atlasId: text, labelId: text }).strict();
export const Quiz = z.discriminatedUnion('type', [Choice, Order, Match, Hotspot]);

export const Locus = z.object({ ...base, q: text, fact: text, image: text, story: text, glyphs: z.array(text).min(1).max(3) }).strict();
export const Oral = z.object({
  ...base, kind: z.enum(['theory', 'compare', 'practice']), q: text, keys: z.array(Key).min(3).max(10),
  followups: z.array(z.object({ q: text, a: text }).strict()).length(2), points: z.array(z.number().int().min(1)),
}).strict();
export const Written = z.object({
  ...base, kind: z.enum(['essay', 'fill', 'chain']), q: text, points: z.array(z.number().int().min(1)),
  keys: z.array(Key), model: z.string(), rows: z.array(z.array(text)), chain: z.array(text),
}).strict();
export const Case = z.object({ ...base, text, qs: z.array(z.object({ q: text, a: text, kw: z.array(z.array(text)).min(1) }).strict()).min(3).max(4) }).strict();
export const Term = z.object({ id: text, term: text, latin: z.string(), alt: z.array(text), def: text }).strict();
export const Algo = z.object({ id: text, title: text, steps: z.array(text).min(4), points: z.array(z.number().int().min(1)) }).strict();
export const Summary = z.object({
  points: z.array(text).min(5).max(8), table: z.array(z.array(text)).min(2),
  numbers: z.array(z.tuple([text, text])), confuse: z.array(z.tuple([text, text, text])),
  mnemonics: z.array(z.tuple([text, text])),
}).strict();

export const Topic = z.object({
  id: text, subject: z.enum(['biomat', 'anat', 'biochem', 'immuno', 'odonto']), title: text, room: text, sources: srcs,
  summary: Summary, loci: z.array(Locus).length(10), quiz: z.array(Quiz).min(1), oral: z.array(Oral).min(1),
  written: z.array(Written).min(1), cases: z.array(Case), terms: z.array(Term), algos: z.array(Algo),
}).strict();

export const Source = z.object({ id: text, title: text, url: z.url(), opened: z.iso.date(), note: z.string().optional() }).strict();
export const ImageCredit = z.object({ file: text, title: text, author: text, license: text, url: z.url() }).strict();

export type TopicT = z.infer<typeof Topic>;
export type QuizT = z.infer<typeof Quiz>;
export type ChoiceT = z.infer<typeof Choice>;
export type LocusT = z.infer<typeof Locus>;
export type OralT = z.infer<typeof Oral>;
export type WrittenT = z.infer<typeof Written>;
export type CaseT = z.infer<typeof Case>;
export type TermT = z.infer<typeof Term>;
export type AlgoT = z.infer<typeof Algo>;
export type KeyT = z.infer<typeof Key>;
export type SourceT = z.infer<typeof Source>;
export type ImageCreditT = z.infer<typeof ImageCredit>;
