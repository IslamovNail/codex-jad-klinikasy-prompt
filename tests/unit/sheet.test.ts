import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BILETS } from '../../src/lib/bilet.ts';
import { judge, SHEET, stepsOf } from '../../src/lib/say.ts';
import { byMatrix, mark5, MATRIX } from '../../src/lib/sheet.ts';
describe('емтихан бағдарламасы', () => {
  it('парақта 19 критерий сұралады, 20-сы – жалпы меңгеруі; id қайталанбайды', () => { for (const b of BILETS) { const s = stepsOf(SHEET + b.n); expect(s, `${b.n}`).toHaveLength(19); expect(new Set(s.map((x) => x.id)).size).toBe(19); for (const x of s) { expect(x.crit, x.id).toBeTruthy(); expect(x.points.length).toBeGreaterThan(0); } } });
  it('парақ сұрағында да қате класс табылады', () => { expect(judge({ n: SHEET + 9, step: 'klass' }, 'бұл бесінші класс').wrong[0]).toMatchObject({ said: '5-класс' }); });
  it('баға шкаласы', () => { expect([1, .7, .5, .2, 0].map(mark5)).toEqual([5, 4, 3, 2, 0]); });
  it('матрица 100 сұрақ, әр тақырыптан қажетті саны жиналады', () => { expect(MATRIX.reduce((a, [, x, y]) => a + x + y, 0)).toBe(100); const pool = readdirSync('content/biomat').flatMap((f) => { const t = JSON.parse(readFileSync(`content/biomat/${f}`, 'utf8')) as { id: string; quiz: { id: string; level: number; type: string; verified: boolean }[] }; return t.quiz.filter((q) => q.verified).map((q) => ({ ...q, topicId: t.id })); }), got = byMatrix(pool); expect(got).toHaveLength(100); expect(new Set(got.map((q) => q.id)).size).toBe(100); expect(got.filter((q) => ['24', '26', '27', '28', '29'].includes(q.topicId.slice(-2)))).toHaveLength(12); });
});
