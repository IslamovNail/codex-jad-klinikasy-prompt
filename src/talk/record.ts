/** Жауапты видеоға сақтау: 3D сахна, субтитр, белгілер және дыбыс бір файлға жазылады. Файл тек осы құрылғыда қалады. */
import type { Theatre } from '../three/theatre.ts';
import type { Spot } from './place.ts';

const TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream && TYPES.some((t) => MediaRecorder.isTypeSupported(t));
const wrap = (g: CanvasRenderingContext2D, text: string, w: number) => { const out: string[] = []; let l = ''; for (const x of text.split(' ')) { const t = l ? `${l} ${x}` : x; if (g.measureText(t).width > w && l) { out.push(l); l = x; } else l = t; } if (l) out.push(l); return out; };
export class Film {
  private rec: MediaRecorder; private parts: Blob[] = []; private off: () => void; readonly ext: string; private type: string;
  constructor(t: Theatre, audio: MediaStream | null, now: () => { text: string; tags: Spot[]; title: string; mark: string }) {
    this.type = TYPES.find((x) => MediaRecorder.isTypeSupported(x))!; this.ext = this.type.includes('mp4') ? 'mp4' : 'webm'; const src = t.renderer.domElement, k = Math.min(1, 1280 / Math.max(src.width, src.height)), W = Math.round((src.width * k) / 2) * 2, H = Math.round((src.height * k) / 2) * 2, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, u = W / t.w, old = t.onAfterRender;
    t.onAfterRender = () => {
      old?.(); g.drawImage(src, 0, 0, W, H); const v = now(), f = (px: number, w = 500) => { g.font = `${w} ${Math.round(px * u)}px 'Onest Variable', system-ui, sans-serif`; }; const sh = g.createLinearGradient(0, 0, 0, 90 * u); sh.addColorStop(0, 'rgba(11,18,21,.75)'); sh.addColorStop(1, 'rgba(11,18,21,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, 90 * u); g.textBaseline = 'middle'; f(13, 600);
g.strokeStyle = g.fillStyle = '#ffd27a'; g.lineWidth = 1.5 * u; for (const a of v.tags) { g.beginPath(); g.moveTo(a.lx * u, a.ly * u); g.lineTo(a.x * u, a.y * u); g.stroke(); g.beginPath(); g.arc(a.x * u, a.y * u, 4.5 * u, 0, 7); g.fill(); }
      for (const a of v.tags) { const w = g.measureText(a.label).width + 18 * u; g.fillStyle = 'rgba(12,18,20,.9)'; g.beginPath(); g.roundRect(a.lx * u - w / 2, (a.ly - 14) * u, w, 28 * u, 7 * u); g.fill(); g.fillStyle = '#fff'; g.fillText(a.label, a.lx * u - w / 2 + 9 * u, (a.ly + 1) * u); }
      f(17, 500); const lines = wrap(g, v.text, W - 32 * u), h = (lines.length * 24 + 20) * u; if (v.text) { g.fillStyle = 'rgba(10,15,17,.8)'; g.fillRect(0, H - h, W, h); g.fillStyle = '#fff'; lines.forEach((l, i) => g.fillText(l, 16 * u, H - h + (22 + i * 24) * u)); } f(15, 650); g.fillStyle = '#fff'; g.fillText(v.title, 14 * u, 22 * u); f(11, 500); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(v.mark, 14 * u, 41 * u);
    }; this.off = () => { t.onAfterRender = old; };
    const s = c.captureStream(30); audio?.getAudioTracks().forEach((a) => s.addTrack(a)); this.rec = new MediaRecorder(s, { mimeType: this.type, videoBitsPerSecond: 5_000_000 }); this.rec.ondataavailable = (e) => { if (e.data.size) this.parts.push(e.data); }; this.rec.start(500);
  }
  stop(): Promise<Blob> { return new Promise((ok) => { this.rec.onstop = () => { this.off(); ok(new Blob(this.parts, { type: this.type.split(';')[0] })); }; if (this.rec.state === 'inactive') { this.off(); ok(new Blob(this.parts)); } else this.rec.stop(); }); }
}
export const save = (b: Blob, name: string) => { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30_000); };
