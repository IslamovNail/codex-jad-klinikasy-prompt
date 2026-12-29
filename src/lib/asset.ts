/** claude.ai .glb, .hdr, .onnx түріндегі файлды барлық көрерменге бере бермейді, .json-ды береді. Сол нұсқада дерек base64 жолдарының тізімі болып жатады. */
export const VOICE_PARTS = 3, EAR_PARTS = 5;
export const encoded = import.meta.env?.VITE_PACK === '1';
export function decode(json: string): Uint8Array<ArrayBuffer>[] { return (JSON.parse(json) as string[]).map((line) => { const s = atob(line), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }); }
export const encode = (b: Uint8Array): string => { const out: string[] = [], step = 49152; for (let i = 0; i < b.length; i += step) { let s = ''; const x = b.subarray(i, i + step); for (let j = 0; j < x.length; j += 8192) s += String.fromCharCode(...x.subarray(j, j + 8192)); out.push(btoa(s)); } return `[\n${out.map((x) => JSON.stringify(x)).join(',\n')}\n]\n`; };
/** Файлдың нақты мекенжайы: кәдімгі сайтта сол күйі, claude.ai ішінде ашылған blob. Пайдаланған соң free() шақырылады. */
export async function asset(url: string): Promise<{ url: string; free(): void }> {
  if (!encoded) return { url, free() { } }; const r = await fetch(`${url}.json`); if (!r.ok) throw new Error(`${url}: ${r.status}`); const u = URL.createObjectURL(new Blob(decode(await r.text()))); return { url: u, free: () => URL.revokeObjectURL(u) };
}
