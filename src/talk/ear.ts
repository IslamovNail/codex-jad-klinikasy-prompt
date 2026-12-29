/** Құрылғының өзінде жұмыс істейтін қазақ құлағы: Vosk (Apache 2.0). Дауыс ешқайда жіберілмейді, сақталмайды. */
import { normalize } from '../lib/check.ts';
import { EAR_PARTS } from '../lib/asset.ts';
import { packed } from '../lib/voice.ts';

export type EarState = 'off' | 'load' | 'ready' | 'fail';
type Msg = { p?: number; event: 'progress' | 'load' | 'result' | 'partialresult' | 'error'; result?: boolean | { text?: string; partial?: string }; error?: string; recognizerId?: string };
export const hasEar = () => typeof Worker !== 'undefined' && typeof AudioWorkletNode !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
const ONE = ['нөл', 'бір', 'екі', 'үш', 'төрт', 'бес', 'алты', 'жеті', 'сегіз', 'тоғыз'], TEN = ['', 'он', 'жиырма', 'отыз', 'қырық', 'елу', 'алпыс', 'жетпіс', 'сексен', 'тоқсан'];
const count = (n: number): string => (n < 10 ? ONE[n] : n < 100 ? `${TEN[Math.floor(n / 10)]}${n % 10 ? ` ${ONE[n % 10]}` : ''}` : `${n < 200 ? '' : `${ONE[Math.floor(n / 100)]} `}жүз${n % 100 ? ` ${count(n % 100)}` : ''}`);
const COMMON_WORDS = [...ONE, ...TEN.slice(1), 'жүз', ...'білмеймін және бұл осы ол олар мен сосын содан кейін алдымен соңында болады керек емес бар жоқ үшін сияқты мысалы себебі сондықтан егер бірақ сонда бірінші екінші үшінші төртінші бесінші алтыншы ең өте көп аз үлкен кіші жоғары төмен ішінде сыртында арасында жақсы жаман бірге әр барлық кейде арқылы дейін басталады аяқталады өтеді шығады кіреді тұрады жатады деп аталады бөлінеді пайда береді алады'.split(' ')];
class Ear {
  state: EarState = 'off'; /** Модельдің жүктелгені, пайыз. */ percent = 0; onPercent: () => void = () => { }; onState: () => void = () => { }; hear: (t: string, final: boolean) => void = () => { }; private w: Worker | null = null; private words = ''; private alias: [string, string][] = []; private odd: Record<string, string[]> = {}; private near: { words: string; alias: [string, string][] } | null = null; private topic: string[] = []; private id = ''; /** Билеттің сөздерін күту: терминді дәлірек таниды. Еркін әңгімеде өшік. */ exam = false;
  start() {
    if (this.state !== 'off') return; this.set('load'); const at = (f: string) => new URL(`${import.meta.env.BASE_URL}ear/${f}`, document.baseURI).href;
    try { this.w = new Worker(at('worker.js'), { type: 'module' }); } catch { this.set('fail'); return; }
    const words = fetch(at('words.json')).then((r) => r.json() as Promise<{ phrases: string[]; alias: [string, string][] }>).then((x) => { this.words = JSON.stringify([...x.phrases, '[unk]']); this.alias = x.alias; }).then(() => fetch(at('alias.json'))).then((r) => r.json()).then((x: Record<string, string[]>) => { this.odd = x; this.focus(this.topic); }).catch(() => { });
    this.w.onerror = () => this.fail(); this.w.onmessage = (e: MessageEvent<Msg | undefined>) => {
      const m = e.data; if (!m) return; if (m.event === 'progress') { const p = Math.round((m.p ?? 0) * 100); if (p !== this.percent) { this.percent = p; this.onPercent(); } } else if (m.event === 'load') { if (m.result) void words.then(() => this.set('ready')); else this.fail(); } else if (m.event === 'error') { console.warn('Құлақ', m.error); if (this.state === 'load') this.fail(); }
      else if (typeof m.result === 'object' && m.recognizerId === this.id) { const clean = (t = '') => t.replace(/\[unk\]|<unk>/g, ' ').replace(/\s+/g, ' ').trim(); if (m.event === 'result') { const t = clean(m.result.text); if (t) this.hear(this.mend(t), true); } else { const t = clean(m.result.partial); if (t) this.hear(this.mend(t), false); } }
    };
    this.w.postMessage({ action: 'set', key: 'logLevel', value: -1 }); this.w.postMessage({ action: 'load', wasmUrl: at('vosk.wasm') + (packed ? '#parts=1' : ''), modelUrl: at('kz.tar.gz') + (packed ? `#parts=${EAR_PARTS}` : '') });
  }
  /** Модель білмейтін терминдер: «қалай естіледі» → дұрыс жазылуы. */
  private mend(t: string) { let s = ` ${t} `; for (const [a, b] of this.exam ? this.alias : this.near?.alias ?? []) s = s.replaceAll(` ${a} `, ` ${b} `); return s.trim(); }
  /** Қай тақырып сұралып отыр: соның мәтініндегі сөздерді күтеді. Бос болса, кез келген сөз. */
  focus(texts: string[]) {
    this.topic = texts; if (!texts.length) { this.near = null; return; } const alias = new Map<string, string>(), out = new Set<string>(), all = new Set<string>();
    for (const t of texts) { const w = normalize(t).split(' ').flatMap((x) => (/^\d{1,3}$/.test(x) ? count(+x).split(' ') : /^[а-яәғқңөұүһіё]{2,}$/.test(x) ? [x] : [])); if (!w.length) continue; for (const n of [0, 1]) out.add(w.map((x) => { const a = this.odd[x]; if (!a) { all.add(x); return x; } const p = a[Math.min(n, a.length - 1)]; alias.set(p, x); return p; }).join(' ')); }
    for (const x of COMMON_WORDS) all.add(x); this.near = { words: JSON.stringify([...out, ...all, ...alias.keys(), '[unk]']), alias: [...alias].filter(([a]) => !all.has(a)).sort((a, b) => b[0].length - a[0].length) };
  }
  private set(s: EarState) { this.state = s; this.onState(); }
  private fail() { this.w?.terminate(); this.w = null; this.id = ''; this.set('fail'); }
  open() { this.drop(); this.id = `r${Date.now()}`; this.w?.postMessage({ action: 'create', recognizerId: this.id, sampleRate: 16000, ...((this.exam ? this.words : this.near?.words) ? { grammar: this.exam ? this.words : this.near!.words } : {}) }); }
  push(pcm: ArrayBuffer) { if (!this.id || !this.w) return; const data = Float32Array.from(new Int16Array(pcm)); this.w.postMessage({ action: 'audioChunk', recognizerId: this.id, data, sampleRate: 16000 }, [data.buffer]); }
  finish() { if (this.id) this.w?.postMessage({ action: 'retrieveFinalResult', recognizerId: this.id }); }
  drop() { if (this.id) this.w?.postMessage({ action: 'remove', recognizerId: this.id }); this.id = ''; }
}
export const ear = new Ear();
