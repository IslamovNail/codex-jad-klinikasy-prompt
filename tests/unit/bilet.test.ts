import { describe, expect, it } from 'vitest';
import { BILETS, FAMILIES, KLASS, klassOf, MATS, matOf } from '../../src/lib/bilet.ts';

describe('15 практикалық билет', () => {
  it('билет саны 15, әрқайсысының класы мен материалы бар, материал қайталанбайды', () => {
    expect(BILETS.map((b) => b.n)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    for (const b of BILETS) { expect(klassOf(b.klass)).toBeTruthy(); expect(matOf(b.mat)).toBeTruthy(); }
    expect(new Set(BILETS.map((b) => b.mat)).size).toBe(15); expect(MATS).toHaveLength(15); expect(KLASS).toHaveLength(6);
  });
  it('әр жауап толық: топ, құрам, қасиет, көрсеткіш, техника', () => { for (const m of MATS) { expect(m.group.length).toBeGreaterThan(20); expect(m.make.length).toBeGreaterThan(1); expect(m.plus.length).toBeGreaterThan(1); expect(m.minus.length).toBeGreaterThan(1); expect(m.use.length).toBeGreaterThan(1); expect(m.steps.length).toBeGreaterThan(4); } expect(matOf(BILETS[6].mat).how).toBeTruthy(); });
  it('бес отбасы барлық материалды бір реттен қамтиды', () => { expect(FAMILIES.flatMap((f) => f.mats).sort()).toEqual(MATS.map((m) => m.id).sort()); });
});
