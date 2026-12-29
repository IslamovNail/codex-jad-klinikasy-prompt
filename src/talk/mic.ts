/** Микрофон: еркін әңгіме және басып тұрып сөйлеу. Ұстаз сөйлеп тұрғанда да тыңдайды, өз даусын сұрақ деп алмайды. */
import { ear, hasEar } from './ear.ts';
import { audioMode, safari } from '../lib/device.ts';
import { packed } from '../lib/voice.ts';
import { isEcho } from './find.ts';

const FRAME_MS = 40;
/** Сөз басталды ма, бітті ме: тек дыбыс деңгейімен. Ұстаз сөйлеп тұрса, шегі жоғарылайды. */
export class Vad {
  private floor = .006; private up = 0; private quiet = 0; private len = 0; talking = false;
  /** Тыныштық қанша созылса, сөйлем бітті деп саналады, мс. */
  hang: number; constructor(hang = 950) { this.hang = hang; }
  push(rms: number, teacher: boolean): 'start' | 'end' | null {
    const lim = Math.max(this.floor * 3.2, teacher ? .035 : .014), hot = rms > lim; if (!hot && !teacher) this.floor += (Math.min(rms, .02) - this.floor) * .04;
    if (!this.talking) { this.up = hot ? this.up + FRAME_MS : Math.max(0, this.up - FRAME_MS / 2); if (this.up >= (teacher ? 280 : 160)) { this.talking = true; this.quiet = 0; this.len = 0; return 'start'; } return null; }
    this.len += FRAME_MS; this.quiet = rms > lim * .6 ? 0 : this.quiet + FRAME_MS; if (this.quiet >= this.hang || this.len > 40_000) { this.talking = false; this.up = 0; return 'end'; } return null;
  }
  reset() { this.talking = false; this.up = this.quiet = 0; }
}
export interface MicHooks { state(on: boolean): void; /** Микрофон шынымен естіп тұр. */ ready(): void; start(): void; partial(t: string): void; final(t: string): void; echo(): void; level(v: number): void; error(t: string): void; teacher(): string }
interface Rec { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null }
const Ctor = () => { if (typeof window === 'undefined') return undefined; const w = window as unknown as Record<string, new () => Rec>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
const DENIED = packed ? 'Микрофонға рұқсат керек. «Allow» деп бассаңыз, бет қайта ашылады, сосын микрофонды тағы бір басыңыз. Claude телефон қосымшасында микрофон жоқ: бетті браузерде ашыңыз.' : 'Микрофонға рұқсат берілмеді. Сұрақты жазып та қоюға болады.';
/** server – өз серверіміз, browser – браузердің өз тануы, device – құрылғының ішіндегі модель. */
export type Way = 'server' | 'browser' | 'device';
export const micWays = (server: boolean): Way | null => (server && typeof AudioWorkletNode !== 'undefined' && !!navigator.mediaDevices ? 'server' : (safari() || packed) && hasEar() ? 'device' : Ctor() ? 'browser' : hasEar() ? 'device' : null);

export class Mic {
  on = false; held = false; private h: MicHooks; private way: Way; private stream: MediaStream | null = null; private ac: AudioContext | null = null; private ws: WebSocket | null = null; private vad = new Vad(); private pre: ArrayBuffer[] = []; private wait: ArrayBuffer[] = []; private rec: Rec | null = null; private began = false; private heard = ''; private n = 0; private live = false;
  constructor(way: Way, h: MicHooks) { this.way = way; this.h = h; }
  /** hold – басып тұрған кезде ғана тыңдау. */
  async open(hold = false) { if (this.on) return; this.held = hold; this.on = true; this.live = false; const n = ++this.n; this.h.state(true); audioMode('play-and-record'); if (this.way === 'browser') { this.listen(); return; } try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); if (n !== this.n) { s.getTracks().forEach((t) => t.stop()); return; } this.stream = s; const ac = this.ac = new AudioContext(); await ac.audioWorklet.addModule(`${import.meta.env.BASE_URL}pcm.js`); if (n !== this.n) return; const w = new AudioWorkletNode(ac, 'pcm', { numberOfOutputs: 0 }); ac.createMediaStreamSource(s).connect(w); if (this.way === 'device') this.device(n); else { this.live = true; this.h.ready(); } w.port.onmessage = (e: MessageEvent<{ rms: number; pcm: ArrayBuffer }>) => { if (n === this.n) this.frame(e.data); }; if (hold && this.way === 'server') this.begin(); } catch (e) { if (n === this.n) { this.close(); this.h.error((e as Error).name === 'NotAllowedError' ? DENIED : 'Микрофон қосылмады. Сұрақты жазып қойыңыз.'); } } }
  /** Құрылғыдағы модель: дайын болғанша күтіп, сосын дыбысты соған береді. */
  private device(n: number) {
    const go = () => { if (n !== this.n) return; if (ear.state === 'fail') { this.close(); this.h.error('Қазақша тану моделі ашылмады. Жауапты жазып қойыңыз.'); return; } if (ear.state !== 'ready') return; ear.onState = () => { }; let on = false; ear.hear = (t, final) => { if (this.held) { this.h.partial(`${this.heard} ${t}`.trim()); if (final) this.heard = `${this.heard} ${t}`.trim(); return; } if (!on) { on = true; this.h.start(); } if (final) { on = false; this.h.final(t); } else this.h.partial(t); }; ear.open(); this.live = true; this.pre.forEach((b) => ear.push(b)); this.pre = []; this.h.ready(); };
    ear.start(); ear.onState = go; go();
  }
  private frame({ rms, pcm }: { rms: number; pcm: ArrayBuffer }) {
    this.h.level(rms); if (this.way === 'device') { if (this.h.teacher()) return; if (this.live) ear.push(pcm); else { this.pre.push(pcm); if (this.pre.length > 375) this.pre.shift(); } return; } if (this.held) { this.send(pcm); return; } const ev = this.vad.push(rms, !!this.h.teacher()); this.pre.push(pcm); if (this.pre.length > 14) this.pre.shift(); if (ev === 'start') { const p = this.pre; this.pre = []; this.begin(); p.forEach((b) => this.send(b)); } else if (this.vad.talking) this.send(pcm); else if (ev === 'end') this.finish();
  }
  private begin() {
    this.ws?.close(); this.wait = []; const said = this.h.teacher(), ws = this.ws = new WebSocket(new URL('api/hear', document.baseURI).href.replace(/^http/, 'ws')); this.h.start(); ws.binaryType = 'arraybuffer'; ws.onopen = () => { this.wait.forEach((b) => ws.send(b)); this.wait = []; };
    let done = false; ws.onmessage = (e) => { const d = JSON.parse(String(e.data)) as { partial?: string; final?: string }; if (d.partial) this.h.partial(d.partial); if (d.final !== undefined) { done = true; if (!d.final || (said && isEcho(d.final, said))) this.h.echo(); else this.h.final(d.final); } }; ws.onclose = () => { if (!done && ws === this.ws) { this.h.echo(); this.ws = null; } };
  }
  private send(b: ArrayBuffer) { const w = this.ws; if (!w) return; if (w.readyState === 1) w.send(b); else if (w.readyState === 0) this.wait.push(b); }
  private finish() { const w = this.ws; if (!w) return; if (w.readyState === 1) w.send('end'); else if (w.readyState === 0) { const o = w.onopen; w.onopen = (e) => { o?.call(w, e); w.send('end'); }; } }
  /** Сервер жоқ кезде: браузердің өз тануы. */
  private listen() {
    const C = Ctor(); if (!C) return; const r = new C(), n = this.n; let said = ''; this.rec = r; this.began = false; this.heard = ''; r.lang = 'kk-KZ'; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => { let mid = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript, now = this.h.teacher(); if (now) said = now; if (!e.results[i].isFinal) { mid += t; continue; } if (said && isEcho(t, said)) { if (this.began) this.h.echo(); this.began = false; said = ''; continue; } this.heard = `${this.heard} ${t}`.trim(); if (!this.held) { const q = this.heard; this.heard = ''; this.began = false; said = ''; if (q) this.h.final(q); } } if (mid.trim().split(/\s+/).length >= (said ? 2 : 1) && !(said && isEcho(mid, said))) { if (!this.began) { this.began = true; this.h.start(); } this.h.partial(`${this.heard} ${mid}`.trim()); } };
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.close(); this.h.error(DENIED); } else if (e.error === 'language-not-supported') { this.close(); this.h.error('Бұл браузер қазақша тыңдай алмайды. Сұрақты жазып қойыңыз.'); } else if (e.error === 'network') { this.close(); this.h.error('Дауыс тану қызметі жауап бермеді. Сұрақты жазып қойыңыз.'); } };
    r.onend = () => { if (n === this.n && this.on && !this.held) { try { r.start(); } catch { this.close(); } } }; try { r.start(); this.live = true; this.h.ready(); } catch { this.close(); this.h.error('Микрофон қосылмады.'); }
  }
  /** Басып тұрған түймені жіберді. */
  release() { if (!this.held || !this.on) return; if (!this.live) { this.close(); this.h.error('Микрофон енді ғана ашылды. Түймені қайта басып тұрып айтыңыз.'); return; } if (this.way === 'server') { this.finish(); this.shut(); } else if (this.way === 'device') { ear.finish(); this.shut(); setTimeout(() => { const q = this.heard; this.heard = ''; ear.drop(); if (q) this.h.final(q); else this.h.echo(); }, 700); } else { const r = this.rec; if (r) { r.onend = () => { const q = this.heard; this.heard = ''; if (q) this.h.final(q); else this.h.echo(); }; r.stop(); } } this.on = false; this.n++; audioMode('playback'); this.h.state(false); }
  private shut() { this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; void this.ac?.close().catch(() => { }); this.ac = null; this.vad.reset(); this.pre = []; }
  close() { if (!this.on && !this.stream) return; this.on = false; this.n++; audioMode('playback'); this.shut(); if (this.way === 'device') ear.drop(); this.ws?.close(); this.ws = null; const r = this.rec; this.rec = null; if (r) { r.onend = null; r.abort(); } this.h.state(false); }
}
