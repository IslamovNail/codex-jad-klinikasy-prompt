import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { schemes } from '../../src/atlas/index.ts';

const assets = readFileSync('ASSETS.md', 'utf8'), credits = JSON.parse(readFileSync('content/image-credits.json', 'utf8')) as { file: string }[];
/** webp тақырыбынан ені мен биіктігі. */
const size = (f: string) => { const b = readFileSync(f), k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === 'VP8L' ? [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };

describe('атлас схемалары', () => {
  it('идентификаторлар қайталанбайды', () => { expect(new Set(schemes.map((s) => s.id)).size).toBe(schemes.length); });
  it.each(schemes.map((s) => [s.id, s] as const))('%s: суреті бар, кадрға дәл келеді, белгілер кадр ішінде, бір-бірін жаппайды', (_id, s) => {
    const files = s.kind === 'steps' ? s.frames.map((f) => f.image) : s.kind === 'pins' && s.image ? [s.image] : [];
    for (const f of files) {
      const path = `content/images/${f}.webp`; expect(existsSync(path), path).toBe(true); expect(statSync(path).size).toBeLessThan(400 * 1024);
      const [w, h] = size(path); expect(Math.abs(w / h / (s.w / s.h) - 1), `${f} ${w}×${h}`).toBeLessThan(0.02);
      expect(credits.some((c) => c.file === `${f}.webp`) || /\| `(biomat|odonto)-\*\.webp`/.test(assets) && /^(biomat|odonto)-/.test(f), `${f} авторы жазылмаған`).toBe(true);
    }
    if (s.kind !== 'pins') return;
    const r = 9.5 * (s.w / 360), at = s.labels.map((l) => [l.x + (l.dx ?? 0), l.y + (l.dy ?? 0)]);
    for (const [i, [x, y]] of at.entries()) {
      expect(x >= r && x <= s.w - r && y >= r && y <= s.h - r, `${s.labels[i].id} кадрдан шығып тұр: ${x}, ${y}`).toBe(true);
      for (const [j, [a, b]] of at.entries()) if (j > i) expect(Math.hypot(a - x, b - y), `${s.labels[i].id} мен ${s.labels[j].id}`).toBeGreaterThan(2 * r - 1);
    }
  });
});
