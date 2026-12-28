import { describe, expect, it } from 'vitest';
import { lessons } from '../../src/lib/lesson.ts';
import { newRun, phrase, react, SAY, type Mood } from '../../src/lib/tutor.ts';
import sources from '../../content/sources.json';
import { layout } from '../../src/lib/labels.ts';
import { models, modelSources } from '../../src/three/models.ts';

const play = (list: [boolean, number][]) => { let r = newRun(); return list.map(([ok, s]) => { const [m, n] = react(r, ok, s); r = n; return m; }); };
describe('ұстаздың реакциясы', () => {
  it('дұрыс, қатарынан үш, баяу', () => { expect(play([[true, 5], [true, 5], [true, 5], [true, 60]])).toEqual(['ok', 'ok', 'streak', 'slow']); });
  it('қателер күшейеді, үшіншіден соң санақ басталады', () => { expect(play([[false, 5], [false, 5], [false, 5], [false, 5]])).toEqual(['err1', 'err2', 'err3', 'err1']); });
  it('дұрыс жауап қате санағын үзеді', () => { expect(play([[false, 5], [true, 5], [false, 5]])).toEqual(['err1', 'ok', 'err1']); });
  it('әр жағдайда кемінде 12 түрлі сөз бар, қатарынан қайталанбайды', () => {
    for (const m of Object.keys(SAY) as Mood[]) { expect(new Set(SAY[m]).size, m).toBeGreaterThanOrEqual(12); let last = ''; for (let i = 0; i < 60; i++) { const s = phrase(m); expect(s).not.toBe(last); last = s; } }
  });
  it('ұрысу ақылға, түрге, отбасыға тиіспейді', () => { expect(Object.values(SAY).flat().join(' ')).not.toMatch(/ақымақ|миың|топас|шешең|әкең|ата-анаң|ұсқын|жалқау/i); });
});
describe('сабақ дерегі', () => {
  const ids = new Set(sources.map((s) => s.id));
  for (const l of lessons) for (const s of l.steps) it(`${l.id}: ${s.title}`, () => {
    expect(s.say.length).toBeGreaterThanOrEqual(3); expect(s.say.length).toBeLessThanOrEqual(5); expect(s.board.length).toBeGreaterThanOrEqual(3); expect(s.board.length).toBeLessThanOrEqual(5); expect(s.src.length).toBeGreaterThan(0); for (const x of s.src) expect(ids.has(x), x).toBe(true);
    const m = models.find((x) => x.id === l.model)!; for (const c of [s.scene, s.apart]) { expect(m.states!.some((x) => x.id === c.state)).toBe(true); if (c.cut) expect(m.cuts.some((x) => x.id === c.cut![0])).toBe(true); }
    if (s.point) expect(m.labels.some((x) => x.id === s.point)).toBe(true); if (s.ask.kind === 'tap') { const id = s.ask.label; expect(m.labels.some((x) => x.id === id)).toBe(true); } else { expect(s.ask.why).toHaveLength(s.ask.options.length); expect(new Set(s.ask.options).size).toBe(s.ask.options.length); }
  });
});
describe('3D белгілер', () => {
  it('әр белгінің бөлігі бар, дереккөзі не бар, не «тексерілмеген» болып көрінеді', () => { for (const m of models) for (const l of m.labels) { expect(m.parts.some((p) => p.id === l.part), l.id).toBe(true); if (l.src) expect(modelSources[l.src], l.src).toBeTruthy(); } });
  it('белгілер бірін-бірі баспайды', () => {
    const pos = Array.from({ length: 14 }, (_, i) => ({ id: `${i}`, x: 150 + (i % 3) * 20, y: 200 + (i % 5), hidden: i === 3 })), b = layout(pos, pos.map((p) => ({ id: p.id, name: 'Белгі' })), 360, 520); expect(b).toHaveLength(13);
    for (const s of ['left', 'right']) { const t = b.filter((x) => x.side === s).map((x) => x.top).sort((p, q) => p - q); for (let i = 1; i < t.length; i++) expect(t[i] - t[i - 1]).toBeGreaterThanOrEqual(33.9); expect(t[0]).toBeGreaterThanOrEqual(0); expect(t[t.length - 1]).toBeLessThanOrEqual(480); }
  });
});
