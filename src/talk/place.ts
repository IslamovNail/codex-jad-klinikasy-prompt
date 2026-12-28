/** Белгі жазуларын орналастыру: ұшы бөліктің өзінде қалады, жазуы тақтаны, ұстазды және басқа жазуды жаппайды. */
import type { Tag } from '../three/theatre.ts';

export interface Spot extends Tag { lx: number; ly: number; w: number }
interface Box { x: number; y: number; w: number; h: number }
const H = 28, hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** W, B – жазу сыятын жердің ені мен төменгі шегі; busy – бос емес жерлер; u – бір әріптің ені. */
export function place(tags: Tag[], W: number, B: number, busy: Box[], u = 8.3): Spot[] {
  const used = [...busy], out: Spot[] = []; for (const t of tags) used.push({ x: t.x - 9, y: t.y - 9, w: 18, h: 18 });
  for (const t of tags) {
    const w = t.label.length * u + 20, at = (dx: number, dy: number): Box => ({ x: Math.max(6, Math.min(W - w - 6, t.x + dx - w / 2)), y: t.y + dy - H / 2, w, h: H }); let best = at(0, -38), low = Infinity;
    for (const dy of [-38, 38, -72, 72, -106, 106, 0]) for (const dx of [0, w * .6, -w * .6, w, -w]) { if (!dy && Math.abs(dx) < w * .6 + 1) continue; const b = at(dx, dy), out_ = b.y < 6 || b.y + H > B - 4, cost = used.filter((q) => hit(b, q)).length * 1000 + (out_ ? 1e4 : 0) + Math.abs(dy) + Math.abs(dx) * .5; if (cost < low) { low = cost; best = b; } }
    used.push(best); out.push({ ...t, lx: best.x + w / 2, ly: best.y + H / 2, w });
  }
  return out;
}
