import { stem } from '../lib/check.ts';
/** Белгі қай сәтте жанады: атауы айтылған сөздің орны, әріппен. Табылмаса, null. */
export function cueAt(say: string, label: string): number | null {
  const want = label.toLowerCase().match(/[\p{L}]{3,}/gu)?.map(stem) ?? []; for (const m of say.toLowerCase().matchAll(/[\p{L}]{3,}/gu)) if (want.includes(stem(m[0]))) return m.index; return null;
}
