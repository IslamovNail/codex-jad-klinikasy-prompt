/** Құрылғының өзінде жұмыс істейтін қазақ құлағы: Vosk (Apache 2.0). Дауыс ешқайда жіберілмейді, сақталмайды. */
import { packed } from '../lib/voice.ts';

export type EarState = 'off' | 'load' | 'ready' | 'fail';
type Msg = { event: 'load' | 'result' | 'partialresult' | 'error'; result?: boolean | { text?: string; partial?: string }; error?: string; recognizerId?: string };
/** Claude нұсқасында модель жоқ: ол жерде беттің микрофоны бәрібір жабық. */
export const hasEar = () => !packed && typeof Worker !== 'undefined' && typeof AudioWorkletNode !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
class Ear {
  state: EarState = 'off'; onState: () => void = () => { }; hear: (t: string, final: boolean) => void = () => { }; private w: Worker | null = null; private words = ''; private alias: [string, string][] = []; private id = ''; /** Билеттің сөздерін күту: терминді дәлірек таниды. Еркін әңгімеде өшік. */ exam = false;
  start() {
    if (this.state !== 'off') return; this.set('load'); const at = (f: string) => new URL(`${import.meta.env.BASE_URL}ear/${f}`, document.baseURI).href;
    try { this.w = new Worker(at('worker.js'), { type: 'module' }); } catch { this.set('fail'); return; }
    const words = fetch(at('words.json')).then((r) => r.json() as Promise<{ phrases: string[]; alias: [string, string][] }>).then((x) => { this.words = JSON.stringify([...x.phrases, '[unk]']); this.alias = x.alias; }).catch(() => { });
    this.w.onerror = () => this.fail(); this.w.onmessage = (e: MessageEvent<Msg | undefined>) => {
      const m = e.data; if (!m) return; if (m.event === 'load') { if (m.result) void words.then(() => this.set('ready')); else this.fail(); } else if (m.event === 'error') { console.warn('Құлақ', m.error); if (this.state === 'load') this.fail(); }
      else if (typeof m.result === 'object' && m.recognizerId === this.id) { const clean = (t = '') => t.replace(/\\[unk\\]|\\[unk\\]?|<unk>/g, ' ').replace(/\\s+/g, ' ').trim(); if (m.event === 'result') { const t = clean(m.result.text); if (t) this.hear(this.mend(t), true); } else { const t = clean(m.result.partial); if (t) this.hear(this.mend(t), false); } }
    };
    this.w.postMessage({ action: 'set', key: 'logLevel', value: -1 }); this.w.postMessage({ action: 'load', wasmUrl: at('vosk.wasm'), modelUrl: at('kz.tar.gz') });
  }
  /** Модель білмейтін терминдер: «қалай естіледі» → дұрыс жазылуы. */
  private mend(t: string) { let s = ` ${t} `; for (const [a, b] of this.alias) s = s.replaceAll(` ${a} `, ` ${b} `); return s.trim(); }
  private set(s: EarState) { this.state = s; this.onState(); }
  private fail() { this.w?.terminate(); this.w = null; this.id = ''; this.set('fail'); }
  open() { this.drop(); this.id = `r${Date.now()}`; this.w?.postMessage({ action: 'create', recognizerId: this.id, sampleRate: 16000, ...(this.exam && this.words ? { grammar: this.words } : {}) }); }
  push(pcm: ArrayBuffer) { if (!this.id || !this.w) return; const data = Float32Array.from(new Int16Array(pcm)); this.w.postMessage({ action: 'audioChunk', recognizerId: this.id, data, sampleRate: 16000 }, [data.buffer]); }
  finish() { if (this.id) this.w?.postMessage({ action: 'retrieveFinalResult', recognizerId: this.id }); }
  drop() { if (this.id) this.w?.postMessage({ action: 'remove', recognizerId: this.id }); this.id = ''; }
}
export const ear = new Ear();
