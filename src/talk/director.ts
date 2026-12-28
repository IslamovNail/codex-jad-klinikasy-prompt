/** Режиссёр: кадр кезегін ойнатады. Дауыс, камера, белгі, анимация және ұстаз қимылы бір уақытқа байланған. */
import { stem } from '../lib/check.ts';
import type { Action } from '../three/azu.ts';
import type { Theatre } from '../three/theatre.ts';
import type { Shot } from './script.ts';
import type { Track, Voice } from './voice.ts';

export type Phase = 'idle' | 'wait' | 'play' | 'pause' | 'done';
export interface View { phase: Phase; i: number; n: number; text: string; board: string[]; whole: boolean }
const TALK: Action[] = ['explain1', 'explain2', 'explain3', 'explain4'];
/** Белгі қай сәтте жанады: атауы айтылған сөздің орны, әріппен. Табылмаса, null. */
export function cueAt(say: string, label: string): number | null {
  const want = label.toLowerCase().match(/[\p{L}]{3,}/gu)?.map(stem) ?? []; for (const m of say.toLowerCase().matchAll(/[\p{L}]{3,}/gu)) if (want.includes(stem(m[0]))) return m.index; return null;
}
/** Субтитр: ұзын сөйлемді оқуға ыңғайлы бөлікке бөледі, қазір айтылып жатқанын қайтарады. */
export function caption(say: string, at: number, max = 92): string {
  const parts: [number, string][] = []; let from = 0; const s = say; while (from < s.length) { let end = Math.min(s.length, from + max); const dot = /[.!?…]\s/g; dot.lastIndex = from; const m = dot.exec(s); if (m && m.index + 1 <= from + max) end = m.index + 1; else if (end < s.length) { const cut = Math.max(s.lastIndexOf(', ', end), s.lastIndexOf(' ', end)); if (cut > from + 20) end = cut + 1; } parts.push([from, s.slice(from, end).trim()]); from = end; while (s[from] === ' ') from++; }
  let cur = parts[0]?.[1] ?? ''; for (const [i, t] of parts) if (i <= at + 1) cur = t; return cur;
}

export class Director {
  shots: Shot[] = []; i = -1; phase: Phase = 'idle'; rate = 1; whole = false; /** Күту сөзі біткенше бірінші кадр бөлмейді. */ hold: Promise<void> | null = null; onView: (v: View) => void = () => { }; onDone: () => void = () => { }; onFirst: (() => void) | null = null;
  private t: Theatre | null = null; private v: Voice; private cues: { at: number; run: () => void }[] = []; private text = ''; private run = 0; private gap = 0; private timer = 0; private talkN = 0; private last = ''; private starting = false;
  constructor(v: Voice) { this.v = v; this.timer = window.setInterval(() => this.tick(), 50); }
  attach(t: Theatre) { this.t = t; }
  /** Жаңа жауап басталды: кадрлар push арқылы келеді. */
  begin() { this.halt(); this.starting = false; this.hold = null; this.shots = []; this.i = -1; this.whole = false; this.set('wait'); }
  push(s: Shot) { this.shots.push(s); void this.v.prepare(s.say); if (s.scene) void this.t?.preload(s.scene.model).catch(() => { }); if (this.phase === 'wait' && !this.starting) void this.go(this.i + 1); else this.emit(); }
  /** Барлық кадр келіп болды. */
  end() { this.whole = true; if (this.phase === 'wait' && !this.starting && this.i >= this.shots.length - 1) this.finish(); else this.emit(); }
  load(shots: Shot[]) { this.begin(); this.shots = shots; this.whole = true; for (const s of shots) if (s.scene) void this.t?.preload(s.scene.model).catch(() => { }); void this.go(0); }
  private halt() { this.run++; clearTimeout(this.gap); this.v.stop(); this.cues = []; this.t?.azu.hush(); this.t?.mark([]); if (this.t) this.t.paused = false; }
  stop() { this.halt(); this.text = ''; this.set('idle'); }

  async go(i: number) {
    if (i < 0) i = 0; if (i >= this.shots.length) { if (this.whole) this.finish(); else this.set('wait'); return; } if (this.hold) { const h = this.hold, r = this.run; this.hold = null; this.starting = true; void this.t?.stageShot(this.shots[i]).catch(() => { }); await h; if (r !== this.run) return; } this.starting = false; this.halt(); const run = this.run, s = this.shots[i], t = this.t; this.i = i; this.text = s.say; this.set('play'); if (this.shots[i + 1]) void this.v.prepare(this.shots[i + 1].say);
    // артқа не ортаға секіргенде алдыңғы кадрлардың сахнасы қалпына келеді
    const need = s.scene ? s : { ...s, scene: this.sceneAt(i) }; const [track] = await Promise.all([this.v.prepare(s.say), Promise.race([t?.stageShot(need).catch(() => { }), new Promise((k) => setTimeout(k, 2600))])]); if (run !== this.run) return; this.cue(s, track); this.v.onEnd = () => { if (run !== this.run) return; this.fire(1e9); t?.azu.hush(); this.gap = window.setTimeout(() => { if (run === this.run) void this.go(i + 1); }, 260 / this.rate); }; if (this.phase === 'pause') { this.v.play(track, this.rate); this.v.pause(); return; }
    this.v.play(track, this.rate); this.onFirst?.(); this.onFirst = null; t?.azu.voice({ text: track.text, seconds: track.ms / 1000, level: track.level || '6'.repeat(Math.ceil(track.ms / 80)), time: () => this.v.time(), at: track.at }); this.act(s);
  }
  private sceneAt(i: number): Shot['scene'] { for (let k = i; k >= 0; k--) { const m = this.shots[k].scene?.model; if (m) return { model: m, enter: 'fade' }; } return undefined; }
  private cue(s: Shot, track: Track) {
    const sec = track.ms / 1000, when = (c: number) => { let a = 0, b = sec; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if (track.at(m) < c) a = m; else b = m; } return a; }, t = this.t; this.cues = []; if (s.action) { const a = s.action; this.cues.push({ at: Math.min(.5, sec * .1), run: () => t?.act(a) }); }
    const on: { part: string; label: string }[] = []; (s.highlight ?? []).forEach((h, k) => { const c = cueAt(s.say, h.label); this.cues.push({ at: Math.max(.35, c === null ? sec * Math.min(.8, .15 + .2 * k) : when(c) - .12), run: () => { on.push(h); t?.mark([...on]); } }); }); this.cues.sort((a, b) => a.at - b.at);
  }
  private act(s: Shot) {
    const t = this.t; if (!t) return; const { pose, face } = s.teacher, part = s.highlight?.[0]?.part ?? s.camera?.target ?? null; t.aimAt(pose === 'point' && part ? part : null); const a: Action = pose === 'point' ? 'model' : pose === 'hold_model' ? 'turn' : pose === 'think' ? 'think' : pose === 'praise' ? (face === 'happy' ? 'clap' : 'praise') : pose === 'slam' ? 'glass' : face === 'surprised' ? 'surprise' : face === 'angry' ? 'scold' : TALK[this.talkN++ % 4]; t.pose(a, pose === 'point' ? 'model' : 'idle');
  }
  private fire(time: number) { while (this.cues.length && this.cues[0].at <= time) this.cues.shift()!.run(); }
  private tick() { if (this.phase !== 'play') return; const tr = this.v.now; if (!tr || !this.v.speaking) return; const time = this.v.time(); this.fire(time); const c = caption(tr.text, tr.at(time)); if (c !== this.last) { this.last = c; this.emit(); } }
  pause() { if (this.phase !== 'play') return; this.v.pause(); this.t?.azu.hush(); clearTimeout(this.gap); if (this.t) this.t.paused = true; this.set('pause'); }
  /** Студент модельді ұстады: дауыс тоқтайды, модель оның қолында. */
  resume() { if (this.phase !== 'pause') return; const t = this.t, tr = this.v.now; if (t) { t.paused = false; if (t.free) t.resume(); } this.set('play'); if (!tr) { void this.go(Math.max(0, this.i)); return; } if (!this.v.time() || tr.ms / 1000 - this.v.time() < .05) { void this.go(this.i + (this.v.time() ? 1 : 0)); return; } this.v.resume(); t?.azu.voice({ text: tr.text, seconds: tr.ms / 1000, level: tr.level || '6'.repeat(Math.ceil(tr.ms / 80)), time: () => this.v.time(), at: tr.at }); }
  toggle() { if (this.phase === 'play') this.pause(); else if (this.phase === 'pause') this.resume(); else if (this.phase === 'done') void this.go(0); }
  setRate(r: number) { this.rate = r; this.v.setRate(r); if (this.t) this.t.pace = r; }
  private finish() { this.halt(); this.t?.pose('listen'); this.t?.rest(); this.phase = 'done'; this.emit(); this.onDone(); }
  private set(p: Phase) { this.phase = p; this.last = ''; this.emit(); }
  private emit() { const s = this.shots[this.i]; this.onView({ phase: this.phase, i: this.i, n: this.shots.length, text: this.last || (this.text ? caption(this.text, 0) : ''), board: s?.board ?? [], whole: this.whole }); }
  dispose() { this.halt(); clearInterval(this.timer); }
}
