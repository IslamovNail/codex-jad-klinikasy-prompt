/** Алдын ала жазылған мәтін: үлгі жауап, бөлік сипаттамасы, күту сөздері. Бұларды Claude айтқан жоқ, экранда солай жазылады. */
import sample from '../../library/answers/tis-nege-auyrady.json' with { type: 'json' };
import manifest from '../../library/manifest.json' with { type: 'json' };
import type { Answer, Library, ModelInfo, PartInfo } from './script.ts';
import { similar } from './find.ts';

export const library = manifest as unknown as Library;
export interface Sample { id: string; question: string; ask: string[]; sources: { title: string; url: string }[]; answer: Answer }
export const samples = [sample as unknown as Sample];
export const sampleFor = (q: string): Sample | null => samples.find((s) => [s.question, ...s.ask].some((x) => similar(x, q) >= .66)) ?? null;
/** Жауап келгенше айтылатын қысқа сөздер. */
export const FILLERS = ['Жақсы сұрақ. Қазір көрсетемін.', 'Тоқта, модельді дайындап алайын.', 'Қане, бірге қарап көрейік.', 'Мұны көзбен көрген дұрыс.', 'Бір сәт, ойланып алайын.', 'Түсіндім. Қазір айтып беремін.', 'Осыны жұрт жиі шатастырады. Қарайық.', 'Ал, қара да тұр.'];
export const LINES = { hello: 'Сәлем! Сұрағыңды айт, мен модельмен көрсетіп түсіндіремін.', day: 'Бүгінгі сұрақ шегі бітті. Дайын сабақтармен жалғастырайық.', offline: 'Claude әзірге қосылмаған. Дайын жауаптарды көрсете аламын.', again: 'Естімей қалдым. Қайта айтшы.' };
/** Бөлікті басқандағы бір кадрлық түсінік. */
export function partAnswer(m: ModelInfo, p: PartInfo): Answer {
  return { title: p.name, sure: 'high', shots: [{ say: p.about, board: p.latin ? [`${p.name} – ${p.latin}`] : [p.name], scene: { model: m.id, enter: 'fade' }, camera: { target: p.id, view: 'close', move: 'fly' }, show: [p.id], highlight: [{ part: p.id, label: p.name }], teacher: { pose: 'point', face: 'calm' } }] };
}
/** Дауыс жасайтын скриптке: осы файлдағы айтылатын барлық сөйлем. */
export const readyLines = (): string[] => [...Object.values(LINES), ...FILLERS, ...samples.flatMap((s) => [...s.answer.shots.map((x) => x.say), ...(s.answer.check ? [s.answer.check.question, s.answer.check.answer] : [])]), ...library.models.flatMap((m) => m.parts.map((p) => p.about))];
