/** Құрылғының өзінде жұмыс істейтін қазақ даусы. Модель: Piper kk_KZ-iseke-x_low (ISSAI KazakhTTS, CC BY 4.0). */
import { plan } from './g2p.ts';
export interface Spoke { url: string; ms: number; level: string; marks: [number, number][] }
export type Engine = 'off' | 'load' | 'ready' | 'fail';
const RATE = 16000;
const wav = (pcm: ArrayBuffer) => { const h = new DataView(new ArrayBuffer(44)), s = (o: number, t: string) => [...t].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); h.setUint32(4, 36 + pcm.byteLength, true); s(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, RATE, true); h.setUint32(28, RATE * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); s(36, 'data'); h.setUint32(40, pcm.byteLength, true); return new Blob([h.buffer, pcm], { type: 'audio/wav' }); };
export class Kazakh {
  state: Engine = 'off'; progress = 0; onState: () => void = () => { }; private w: Worker | null = null; private n = 0; private wait = new Map<number, (x: Spoke | null) => void>(); private parts = [0, 0]; private up: (() => void)[] = [];
  /** Модельді жүктеу. Екінші шақыруда ештеңе істемейді. */
  start() {
    if (this.state !== 'off' || typeof Worker === 'undefined') return; this.set('load'); try { this.w = new Worker(new URL('./speak-worker.ts', import.meta.url), { type: 'module' }); } catch { this.set('fail'); return; }
    this.w.onerror = () => { if (this.state === 'load') this.set('fail'); }; this.w.onmessage = (e: MessageEvent<{ type: string; part: number; p: number; id: number; wav?: ArrayBuffer; ms: number; level: string; marks: [number, number][]; why?: string }>) => { const d = e.data; if (d.type === 'load') { this.parts[d.part] = d.p; const p = Math.round((this.parts[0] * .66 + this.parts[1] * .34) * 100); if (p !== this.progress) { this.progress = p; this.onState(); } } else if (d.type === 'ready') this.set('ready'); else if (d.type === 'fail') { console.warn('Дауыс қосылмады', d.why); this.set('fail'); } else { const f = this.wait.get(d.id); this.wait.delete(d.id); f?.(d.wav ? { url: URL.createObjectURL(wav(d.wav)), ms: d.ms, level: d.level, marks: d.marks } : null); } };
    this.w.postMessage({ model: new URL(`${import.meta.env.BASE_URL}voice-live/kk.onnx`, document.baseURI).href });
  }
  private set(s: Engine) { this.state = s; if (s !== 'load') { this.up.forEach((f) => f()); this.up = []; } if (s === 'fail') { this.wait.forEach((f) => f(null)); this.wait.clear(); this.w?.terminate(); this.w = null; } this.onState(); }
  /** Жүктеліп жатса, шамалы күту. */
  soon(ms: number): Promise<boolean> { if (this.state !== 'load') return Promise.resolve(this.state === 'ready'); return new Promise((ok) => { const t = setTimeout(() => ok(this.state === 'ready'), ms); this.up.push(() => { clearTimeout(t); ok(this.state === 'ready'); }); }); }
  say(text: string): Promise<Spoke | null> { const pieces = plan(text); if (this.state !== 'ready' || !pieces.length) return Promise.resolve(null); const id = ++this.n; return new Promise((ok) => { this.wait.set(id, ok); this.w!.postMessage({ id, pieces }); }); }
  dispose() { this.w?.terminate(); this.w = null; this.wait.forEach((f) => f(null)); this.wait.clear(); this.up = []; this.state = 'off'; }
}
/** Дауыс моделі бет ашық тұрғанда бір рет қана жүктеледі. */
export const kazakh = new Kazakh();
