/** Алдын ала жазылған қазақ дауысы: әр сөйлем – бөлек mp3, тізімі мен дыбыс деңгейі voice.json ішінде. */
import data from './voice.json' with { type: 'json' };
import { rings } from './burs.ts';
import type { Lesson } from './lesson.ts';
import type { Mood } from './tutor.ts';

/** Мәтіннен файл аты (cyrb53). */
export function voiceKey(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/** Кадр ұзақтығы, мс: дыбыс деңгейінің бір таңбасы. */
export const FRAME = 80;
export const clips = data as unknown as Record<string, [ms: number, level: string]>;
export const TICKET = 'Соңғысы – ауызша билет.';
/** Ұстаз айтатын барлық сөйлем. Дауыс жасайтын скрипт пен тест осыған сүйенеді. */
export function allLines(lessons: Lesson[], say: Record<Mood, string[]>): string[] {
  const out = Object.values(say).flat(); out.push(TICKET);
  out.push(...rings.map((r) => r.about));
  for (const l of lessons) { for (const s of l.steps) { out.push(...s.say, s.example, s.apartSay); for (const a of s.asks) out.push(a.q, a.easy, ...(a.kind === 'choice' ? a.why : [a.ok, a.no])); } out.push(...l.tickets.map((t) => t.q)); }
  return [...new Set(out)];
}
export const clipOf = (t: string) => { const k = voiceKey(t), c = clips[k]; return c ? { url: `${import.meta.env.BASE_URL}voice/${k}.mp3`, ms: c[0], level: c[1] } : null; };
