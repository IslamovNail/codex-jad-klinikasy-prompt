import { describe, expect, it } from 'vitest';
import { lessons } from '../../src/lib/lesson.ts';
import { readdirSync } from 'node:fs';
import { freshFirst, type Seen } from '../../src/lib/fresh.ts';
import { allLines, clips, FRAME, voiceKey } from '../../src/lib/voice.ts';
import { rings } from '../../src/lib/burs.ts';
import { sayLines } from '../../src/lib/say.ts';
import { spokenBilet, spoken, words } from '../../scripts/voice/spoken.ts';
import { newRun, phrase, react, SAY, type Mood } from '../../src/lib/tutor.ts';
import sources from '../../content/sources.json';
import { readyLines } from '../../src/talk/ready.ts';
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
    if (s.point) expect(m.labels.some((x) => x.id === s.point)).toBe(true); expect(s.asks.length).toBeGreaterThanOrEqual(5); expect(new Set(s.asks.map((a) => a.q)).size).toBe(s.asks.length);
    if (s.rack) { expect(s.rack).toHaveLength(s.say.length); for (const id of s.rack.flat()) expect(rings.some((r) => r.id === id), id).toBe(true); }
    for (const a of s.asks) { expect(a.src.length).toBeGreaterThan(0); for (const x of a.src) expect(ids.has(x), x).toBe(true); if (a.kind === 'ring') expect(rings.some((r) => r.id === a.label), a.q).toBe(true); else if (a.kind === 'order') expect(['down', 'up']).toContain(a.label); else if (a.kind === 'tap') expect(m.labels.some((x) => x.id === a.label)).toBe(true); else if (a.kind === 'choice') { expect(a.options).toHaveLength(4); expect(a.why).toHaveLength(4); expect(new Set(a.options).size).toBe(4); } }
  });
});
describe('3D белгілер', () => {
  it('әр белгінің бөлігі бар, дереккөзі не бар, не «тексерілмеген» болып көрінеді', () => { for (const m of models) for (const l of m.labels) { expect(m.parts.some((p) => p.id === l.part), l.id).toBe(true); if (l.src) expect(modelSources[l.src], l.src).toBeTruthy(); } });
  it('белгілер бірін-бірі баспайды', () => {
    const pos = Array.from({ length: 14 }, (_, i) => ({ id: `${i}`, x: 150 + (i % 3) * 20, y: 200 + (i % 5), hidden: i === 3 })), b = layout(pos, pos.map((p) => ({ id: p.id, name: 'Белгі' })), 360, 520); expect(b).toHaveLength(13);
    for (const s of ['left', 'right']) { const t = b.filter((x) => x.side === s).map((x) => x.top).sort((p, q) => p - q); for (let i = 1; i < t.length; i++) expect(t[i] - t[i - 1]).toBeGreaterThanOrEqual(33.9); expect(t[0]).toBeGreaterThanOrEqual(0); expect(t[t.length - 1]).toBeLessThanOrEqual(480); }
  });
});

describe('сабақ сұрақтары', () => {
  it('дұрыс жауап ең ұзын нұсқа болып көп шықпайды', () => { const c = lessons.flatMap((l) => l.steps.flatMap((s) => s.asks)).filter((a) => a.kind === 'choice'), long = c.filter((a) => a.options.every((o, i) => i === a.answer || o.length < a.options[a.answer].length)); expect(long.length / c.length).toBeLessThanOrEqual(.35); });
  it('сұралмағаны алдымен, содан ең бұрын сұралғаны шығады', () => {
    const seen: Seen = { n: 0, at: {} }, list = ['a', 'b', 'c', 'd', 'e'], got: string[] = []; for (let i = 0; i < 10; i++) { const x = freshFirst(list, (q) => q, seen)[0]; got.push(x); seen.at[x] = ++seen.n; }
    expect(new Set(got.slice(0, 5)).size).toBe(5); expect(got.slice(5)).toEqual(got.slice(0, 5));
  });
});
const own = new Set(sayLines()), voiced = (t: string) => (own.has(t) ? spokenBilet(t) : spoken(t));
describe('ұстаздың дауысы', () => {
  const lines = [...new Set([...allLines(lessons, SAY), ...readyLines(), ...sayLines()])], files = new Set(readdirSync('public/voice'));
  it('әр сөйлемнің дыбыс файлы бар, артық файл жоқ', () => { for (const t of lines) { const k = voiceKey(t); expect(clips[k], t).toBeTruthy(); expect(files.has(`${k}.mp3`), t).toBe(true); expect(Math.abs(clips[k][1].length - clips[k][0] / FRAME)).toBeLessThanOrEqual(1); } expect(files.size).toBe(lines.length); });
  it('ұзақтығы мәтінге сай, бос дыбыс емес', () => { for (const t of lines) { const [ms, lv] = clips[voiceKey(t)], rate = voiced(t).length / (ms / 1000); expect(rate, t).toBeGreaterThan(5); expect(rate, t).toBeLessThan(26); expect([...lv].filter((x) => +x > 1).length / lv.length, t).toBeGreaterThan(t.length < 16 ? .2 : .3); } });
});

describe('бор сақиналары', () => {
  it('ірісінен ұсағына, нөмірі 10-нан кемиді, өлшемі аралығында', () => { rings.forEach((r, i) => { const [a, b] = r.range.split('–').map(Number); expect(r.iso).toBe(544 - 10 * i); expect(r.um).toBeGreaterThanOrEqual(a); expect(r.um).toBeLessThanOrEqual(b); if (i) expect(r.um).toBeLessThan(rings[i - 1].um); expect(r.word[0]).toBe(r.name[0]); expect(r.about).toContain(`${r.iso}`); expect(r.about).toContain(`${r.um} `); }); });
  it('сандар қазақша дұрыс айтылады', () => { expect([8, 25, 107, 181, 494, 504, 544].map(words)).toEqual(['сегіз', 'жиырма бес', 'жүз жеті', 'жүз сексен бір', 'төрт жүз тоқсан төрт', 'бес жүз төрт', 'бес жүз қырық төрт']); expect(spoken('544-тен бастап')).toBe('бес жүз қырық төрттен бастап'); });
});
