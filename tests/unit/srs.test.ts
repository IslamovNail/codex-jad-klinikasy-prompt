import { describe, expect, it } from 'vitest';
import { addDays, buildSession, dayIndex, daysLeft, DAY, makePlan, mastered, MAX_NEW, MIN, newQueue, requeue, review, weakest, type Item, type Rec } from '../../src/lib/srs.ts';
import { parseState } from '../../src/lib/store.ts';

const now = new Date(2026, 4, 10, 23, 50).getTime();
const iso = (n: number) => { const d = new Date(addDays(now, n)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const items: Item[] = ['a', 'b', 'c', 'd'].flatMap((t) => [
  ...Array.from({ length: 10 }, (_, i): Item => ({ id: `${t}-l${i}`, topicId: t, kind: 'l', level: 1, core: true })),
  ...Array.from({ length: 30 }, (_, i): Item => ({ id: `${t}-q${i}`, topicId: t, kind: 'q', level: 1 + (i % 3), core: i % 3 === 2 })),
  ...Array.from({ length: 5 }, (_, i): Item => ({ id: `${t}-o${i}`, topicId: t, kind: 'o', level: 2, core: i < 2 })),
]);

describe('аралықтар', () => {
  it('қате жауап 0-қорапқа, 10 минутқа түсіреді', () => {
    const r = review({ box: 4, due: 0, ok: true, at: 0, days: [1, 2] }, 'forgot', now);
    expect(r).toMatchObject({ box: 0, due: now + 10 * MIN, ok: false, days: [] });
  });
  it('1, 2, 4, 8, 16 күн', () => {
    let r: Rec | undefined;
    const gaps = [1, 2, 3, 4, 5, 6].map(() => { r = review(r, 'knew', now); return dayIndex(r.due) - dayIndex(now); });
    expect(gaps).toEqual([1, 2, 4, 8, 16, 16]);
  });
  it('қиналса, қорап өспейді', () => expect(review({ box: 3, due: 0, ok: true, at: 0, days: [] }, 'hard', now).box).toBe(3));
  it.each([1, 3, 10, 30])('емтиханға %i күн қалғанда қайталау емтиханға дейін түседі', (left) => {
    for (let box = 0; box < 6; box++) {
      const r = review({ box, due: 0, ok: true, at: 0, days: [] }, 'knew', now, iso(left));
      expect(r.due).toBeGreaterThan(now);
      if (left > 1) expect(dayIndex(r.due)).toBeLessThan(dayIndex(now) + left);
      else expect(r.due).toBeLessThanOrEqual(now + 4 * 60 * MIN);
    }
  });
  it('10 күн қалса аралық қысқарады, 30 күн қалса өзгермейді', () => {
    const r = { box: 3, due: 0, ok: true, at: 0, days: [] };
    expect(dayIndex(review(r, 'knew', now, iso(10)).due) - dayIndex(now)).toBe(5);
    expect(dayIndex(review(r, 'knew', now, iso(30)).due) - dayIndex(now)).toBe(8);
  });
  it('күн ауысуы: 23:50-дегі жауап түн ортасынан кейін-ақ келеді', () => {
    const r = review(undefined, 'knew', now);
    expect(r.due - now).toBe(10 * MIN);
    expect(daysLeft(iso(1), now)).toBe(1); expect(daysLeft(iso(1), now + 20 * MIN)).toBe(0);
  });
});
describe('бекіді', () => {
  it('бір күнде екі рет жеткіліксіз, бөлек күні жеткілікті', () => {
    let r = review(undefined, 'knew', now); r = review(r, 'knew', now + MIN); expect(mastered(r)).toBe(false);
    r = review(r, 'knew', now + DAY); expect(mastered(r)).toBe(true);
    expect(mastered(review(r, 'forgot', now + DAY))).toBe(false);
  });
});
describe('сессия', () => {
  it('қате элемент 4–6 элементтен кейін қайта келеді', () => {
    const q = Array.from({ length: 20 }, (_, i) => i);
    for (const rnd of [0, 0.5, 0.99]) { const at = requeue(q, 2, 99, () => rnd).indexOf(99) - 2; expect(at - 1).toBeGreaterThanOrEqual(4); expect(at - 1).toBeLessThanOrEqual(6); }
    expect(requeue([1, 2], 1, 9)).toEqual([1, 2, 9]);
  });
  it('20 элемент, 2–3 тақырып, рет: ассоциация → тест → ауызша', () => {
    const s = buildSession(items, {}, iso(30), now);
    expect(s.length).toBe(20);
    const n = new Set(s.map((i) => i.topicId)).size; expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(3);
    const q = newQueue(items.filter((i) => i.topicId === 'a'), false).map((i) => i.kind).join('');
    expect(q).toMatch(/^l+q+o+$/);
  });
  it('мерзімі өткені бірінші беріледі', () => {
    const recs = { 'd-q1': { box: 1, due: now - DAY, ok: true, at: now - 2 * DAY, days: [1] } };
    expect(buildSession(items, recs, undefined, now).map((i) => i.id)).toContain('d-q1');
  });
  it('уақыт жетпесе, шынын айтып, өзегін алдымен береді', () => {
    const many = Array.from({ length: 10 }, (_, k) => items.map((i) => ({ ...i, id: `${k}${i.id}`, topicId: `${k}${i.topicId}` }))).flat();
    const p = makePlan(many, {}, iso(3), now);
    expect(p.enough).toBe(false); expect(p.perDay).toBe(MAX_NEW);
    const q = newQueue(many, true); expect(q.slice(0, 200).every((i) => i.core)).toBe(true);
    expect(makePlan(items, {}, iso(30), now).enough).toBe(true);
  });
  it('әлсіз тақырыптар', () => {
    const recs: Record<string, Rec> = {};
    for (let i = 0; i < 4; i++) { recs[`a-l${i}`] = { box: 0, due: 0, ok: false, at: 0, days: [] }; recs[`b-l${i}`] = { box: 0, due: 0, ok: i > 0, at: 0, days: [] }; }
    expect(weakest(items, recs).map((w) => w.topicId)).toEqual(['a', 'b']);
  });
});
describe('сақталған дерек', () => {
  it('бүлінген немесе бөтен JSON қабылданбайды', () => {
    expect(parseState({ v: 2 })).toBeNull(); expect(parseState([])).toBeNull(); expect(parseState(null)).toBeNull();
    const s = parseState({ v: 1, subject: 'x', recs: { a: { box: 9, due: 1, at: 1, ok: true, days: [1, 'z'] }, b: 5 }, exams: { anat: 'ертең' } });
    expect(s).toMatchObject({ subject: 'biomat', recs: { a: { box: 5, days: [1] } }, exams: {} }); expect(s?.recs.b).toBeUndefined();
  });
});
