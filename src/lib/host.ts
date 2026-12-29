/** Бет claude.ai ішінде ашылған ба: сол кезде ғана window.claude болады. */
export interface Claude { use(name: string): Promise<unknown> }
export const claude = (): Claude | null => (typeof window === 'undefined' ? null : (window as unknown as { claude?: Claude }).claude ?? null);
export const SITE = 'https://islamovnail.github.io/codex-jad-klinikasy-prompt/';
/** Файлды құрылғыға сақтау. claude.ai ішінде рұқсатпен, қарапайым бетте тікелей. */
export async function saveFile(b: Blob, name: string): Promise<boolean> {
  const c = claude(); if (c) { const d = await c.use('downloads').catch(() => null) as { save(x: { filename: string; data: Blob }): Promise<unknown> } | null; if (!d) return false; try { await d.save({ filename: name, data: b }); return true; } catch { return false; } }
  const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30_000); return true;
}
/** Ұстаздың Claude миы бар нұсқасы. */
export const LIVE = 'https://claude.ai/artifact/7EYG4XT728iTMXx7xCYT59';
/** Claude мұғалімді осы сұрақпен ашу: ол жақта бірден жауап бере бастайды. */
export const liveAsk = (q: string) => `${LIVE}#/tutor/ask/${encodeURIComponent(q.trim().slice(0, 500))}`;
/** Сұрақты алмасу буферіне де саламыз: сілтемемен өтпей қалса, қойып жіберуге болады. */
export const keepQuestion = (q: string) => { void navigator.clipboard?.writeText(q).catch(() => { }); };
