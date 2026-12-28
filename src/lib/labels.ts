import type { LabelPos } from '../three/viewer.ts';

interface Box { id: string; name: string; side: 'left' | 'right'; top: number; ax: number; ay: number; px: number; py: number }
/** Белгілерді екі шетке тізіп, бір-бірін баспайтындай орналастыру. */
export function layout(pos: LabelPos[], defs: { id: string; name: string }[], w: number, h: number): Box[] {
  const H = 34, vis = pos.filter((p) => !p.hidden && p.x > 0 && p.x < w && p.y > 0 && p.y < h), out: Box[] = [], max = Math.max(1, Math.floor((h - 60) / H)), sorted = [...vis].sort((a, b) => a.x - b.x), left = new Set(sorted.slice(0, Math.ceil(sorted.length / 2)).map((p) => p.id));
  for (const side of ['left', 'right'] as const) {
    const l = vis.filter((p) => left.has(p.id) === (side === 'left')).sort((a, b) => a.y - b.y).slice(0, max), tops = l.map((p) => p.y - H / 2); for (let i = 0; i < tops.length; i++) tops[i] = Math.max(tops[i], i ? tops[i - 1] + H : 6); const over = tops.length ? tops[tops.length - 1] + H - (h - 48) : 0; if (over > 0) { tops[tops.length - 1] -= over; for (let i = tops.length - 2; i >= 0; i--) tops[i] = Math.min(tops[i], tops[i + 1] - H); }
    l.forEach((p, i) => { const name = defs.find((d) => d.id === p.id)!.name, len = Math.min(w * .35, name.length * 7 + 14); out.push({ id: p.id, name, side, top: tops[i], ax: p.x, ay: p.y, px: side === 'left' ? 6 + len : w - 6 - len, py: tops[i] + H / 2 - 2 }); });
  } return out;
}
