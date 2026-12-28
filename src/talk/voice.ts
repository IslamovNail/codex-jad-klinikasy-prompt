/** Ұстаздың даусы: алдын ала жазылған файл → серверден Azure → осы құрылғыда жасалған дауыс → құрылғының қазақ даусы → үнсіз субтитр. */
import { clipOf, clipSrc, FRAME, packed } from '../lib/voice.ts';
import { sound } from '../lib/tutor.ts';
import { sayOnServer } from './api.ts';
import { kazakh } from './kazakh.ts';

export interface Track { text: string; ms: number; level: string; at: (t: number) => number; from: 'file' | 'azure' | 'live' | 'device' | 'mute'; url?: string }
const PACE = 13.5; // үнсіз режимде секундына әріп
const linear = (text: string, ms: number) => (t: number) => (t * 1000 / ms) * text.length;
/** Сөз шекараларынан: уақыт → әріптің орны. */
export const byWords = (words: [number, number, number][], text: string, ms: number) => (t: number) => { const m = t * 1000; let a: [number, number] = [0, 0]; for (const [w, i] of words) { if (w > m) return a[1] + ((i - a[1]) * (m - a[0])) / Math.max(1, w - a[0]); a = [w, i]; } return a[1] + ((text.length - a[1]) * (m - a[0])) / Math.max(1, ms - a[0]); };
const kkVoice = () => (typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis.getVoices().find((v) => /^kk\b/i.test(v.lang)));
const loud = async (b64: string): Promise<string> => { try { const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), b = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(bin.buffer), d = b.getChannelData(0), n = Math.round((b.sampleRate * FRAME) / 1000), v: number[] = []; for (let i = 0; i < d.length; i += n) { let s = 0; for (let k = i; k < Math.min(d.length, i + n); k++) s += d[k] * d[k]; v.push(Math.sqrt(s / n)); } const m = Math.max(...v, .001); return v.map((x) => Math.min(9, Math.round((x / m) * 9))).join(''); } catch { return ''; } };

export class Voice {
  server = false; /** Жауап бір дауыспен айтылсын: дайын файл емес, беттің өз даусы. */ own = false; speaking = false; current = ''; level = 0; onEnd: (() => void) | null = null; private el: HTMLAudioElement | null = null; private track: Track | null = null; private rate = 1; private t0 = 0; private held = 0; private run = false; private timer = 0; private n = 0; private ac: AudioContext | null = null; private out: MediaStreamAudioDestinationNode | null = null; private cache = new Map<string, Promise<Track>>();
  /** Бірінші түртуде: браузер дыбысқа рұқсат берсін. */
  unlock() { if (this.el || typeof Audio === 'undefined') return; this.el = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='); this.el.preload = 'auto'; this.el.play().catch(() => { }); }
  /** Сөйлемнің дыбысын дайындау. Ешқашан қате бермейді: ең соңында үнсіз тізбек қайтады. */
  prepare(text: string): Promise<Track> {
    const k = `${this.own ? 1 : 0}${text}`; let p = this.cache.get(k); if (!p) { p = this.make(text); this.cache.set(k, p); if (this.cache.size > 60) { const old = this.cache.keys().next().value!; void this.cache.get(old)!.then((t) => { if (t.from === 'live' && t !== this.track) URL.revokeObjectURL(t.url!); }); this.cache.delete(old); } void p.then((t) => { if (t.from === 'mute' || t.from === 'device') this.cache.delete(k); }); } return p;
  }
  private async make(text: string): Promise<Track> {
    const c = this.own && kazakh.state === 'ready' ? null : clipOf(text); if (c) try { const url = await clipSrc(c.url); if (!packed) void fetch(url).catch(() => { }); return { text, ms: c.ms, level: c.level, at: linear(text, c.ms), from: 'file', url }; } catch { /* топ жүктелмесе, төмендегі жолмен */ }
    if (this.server) try {
      const r = await sayOnServer(text), ms = r.ms, sil = r.visemes; let level = ''; if (sil.length) for (let f = 0, k = 0; f * FRAME < ms; f++) { while (k + 1 < sil.length && sil[k + 1][0] <= f * FRAME) k++; level += sil[k][1] === 0 ? '0' : '6'; } else level = await loud(r.audio); return { text, ms, level, at: r.words.length ? byWords(r.words, text, ms) : linear(text, ms), from: 'azure', url: `data:audio/mpeg;base64,${r.audio}` };
    } catch { /* сервер дауысы келмесе, төмендегі жолмен */ }
    if (sound.on && (await kazakh.soon(6000))) { const r = await kazakh.say(text); if (r) return { text, ms: r.ms, level: r.level, at: byWords(r.marks.map(([a, b]) => [a, b, 0]), text, r.ms), from: 'live', url: r.url }; }
    const ms = Math.max(1600, (text.length / PACE) * 1000); return { text, ms, level: '', at: linear(text, ms), from: kkVoice() ? 'device' : 'mute' };
  }
  play(t: Track, rate: number): void {
    this.stop(); const n = this.n; this.track = t; this.rate = rate; this.current = t.text; this.speaking = this.run = true; this.held = 0; this.t0 = performance.now(); const end = () => { if (n !== this.n) return; this.speaking = this.run = false; this.onEnd?.(); };
    if (!sound.on || t.from === 'mute') { this.wait(end); return; }
    if (t.from === 'device') { const u = new SpeechSynthesisUtterance(t.text), v = kkVoice(); if (!v) { this.wait(end); return; } u.voice = v; u.lang = v.lang; u.rate = rate; u.onend = end; u.onerror = () => { if (n === this.n) this.wait(end); }; speechSynthesis.speak(u); return; }
    const a = (this.el ??= new Audio()); a.onended = end; a.onerror = () => { if (n === this.n && this.run) { this.track = { ...t, from: 'mute' }; this.wait(end); } }; a.src = t.url!; a.defaultPlaybackRate = a.playbackRate = rate; a.preservesPitch = true; a.play().catch(() => { if (n === this.n && this.run) { this.track = { ...t, from: 'mute' }; this.t0 = performance.now(); this.held = 0; this.wait(end); } });
  }
  private wait(end: () => void) { clearInterval(this.timer); const n = this.n; this.timer = window.setInterval(() => { if (n !== this.n) { clearInterval(this.timer); return; } if (this.run && this.time() * 1000 >= this.track!.ms) { clearInterval(this.timer); end(); } }, 40); }
  /** Сөйлем ішіндегі уақыт, секунд (жылдамдыққа тәуелсіз). */
  time(): number { const t = this.track; if (!t) return 0; if (t.from !== 'device' && t.from !== 'mute' && sound.on && this.el && this.el.src) return this.el.currentTime; return this.held + (this.run ? ((performance.now() - this.t0) / 1000) * this.rate : 0); }
  get now() { return this.track; }
  setRate(r: number) { if (this.run) { this.held = this.time(); this.t0 = performance.now(); } this.rate = r; if (this.el) this.el.playbackRate = r; }
  pause() { if (!this.run) return; this.held = this.time(); this.run = false; this.speaking = false; const f = this.track?.from; if (f === 'device') speechSynthesis.cancel(); else if (f && f !== 'mute') this.el?.pause(); if (f === 'device') this.n++; }
  /** Жалғастыру. Құрылғы даусы сөйлемді басынан айтады: оны ортасынан бастау мүмкін емес. */
  resume() { const t = this.track; if (!t || this.run) return; if (t.from === 'device') { this.play(t, this.rate); return; } this.run = this.speaking = true; this.t0 = performance.now(); if (t.from !== 'mute' && sound.on) this.el?.play().catch(() => { }); }
  stop() { this.n++; this.run = this.speaking = false; clearInterval(this.timer); if (this.track?.from === 'device') speechSynthesis.cancel(); this.el?.pause(); this.track = null; this.current = ''; }
  /** Видеоға жазу үшін дыбыс ағыны. */
  tap(): MediaStream | null { try { if (!this.out) { this.unlock(); this.ac = new AudioContext(); const s = this.ac.createMediaElementSource(this.el!); this.out = this.ac.createMediaStreamDestination(); s.connect(this.ac.destination); s.connect(this.out); } void this.ac!.resume(); return this.out.stream; } catch { return null; } }
  dispose() { this.stop(); void this.ac?.close().catch(() => { }); }
}
