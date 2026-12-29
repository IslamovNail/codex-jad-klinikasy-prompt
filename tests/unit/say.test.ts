import { describe, expect, it } from 'vitest';
import { BILETS } from '../../src/lib/bilet.ts';
import { best, classesIn, enough, digits, joinHeard, judge, mistakes, numbers, pointKey, QA, readClaude, SETS, stepOf, stepsOf } from '../../src/lib/say.ts';
import { QAS } from '../../src/lib/extra.ts';
import { existsSync } from 'node:fs';

describe('айтылған жауапты тексеру', () => {
  it('сөзбен айтылған сан цифрға айналады', () => { expect(digits('он бес секунд, жүз, бір жарым миллиметр')).toBe('15 секунд жүз 1.5 миллиметр'); expect(numbers('15–30 с, 37%')).toMatchObject([{ lo: 15, hi: 30, u: 'с' }, { lo: 37, hi: 37, u: 'пайыз' }]); });
  it('класс нөмірін таниды', () => { expect(classesIn('бұл бірінші класс')).toEqual([1]); expect(classesIn('5 класс')).toEqual([5]); expect(classesIn('екінші моляр тіс туралы айтамын қазір міне')).toEqual([]); });
  it('толық жауапты оқып берсе, әр ой саналады, қате шықпайды', () => { const low: string[] = []; for (const n of SETS) for (const s of stepsOf(n)) { const r = judge({ n, step: s.id }, s.points.map((p) => p.t).join(' ')); expect(r.wrong, `${n} ${s.id}`).toEqual([]); for (const p of s.points) if (r.marks[p.id] !== 'said') low.push(p.t); } expect(low).toEqual([]); });
  it('бос не бөтен сөзге ой саналмайды', () => { for (const b of BILETS) for (const s of stepsOf(b.n)) for (const t of ['білмеймін ұмытып қалдым', 'бүгін ауа райы жақсы кешке киноға барамыз']) expect(Object.values(judge({ n: b.n, step: s.id }, t).marks).every((v) => v !== 'said'), `${b.n} ${s.id}`).toBe(true); });
  it('қате класты, қате санды, қате түрді табады', () => {
    expect(judge({ n: 9, step: 'klass' }, 'бұл бесінші класс').wrong[0]).toMatchObject({ said: '5-класс', id: 'klass-0' }); expect(judge({ n: 9, step: 'klass' }, 'бесінші емес, бірінші класс').wrong).toEqual([]);
    expect(judge({ n: 9, step: 'tech' }, 'қышқыл гельді алпыс секунд ұстап он секунд шаямын').wrong[0]).toMatchObject({ said: '60 с', id: 'tech-0' });
    expect(judge({ n: 2, step: 'group' }, 'бұл альфа дент, уақытша пломба').wrong[0]).toMatchObject({ said: 'уақытша' }); expect(judge({ n: 1, step: 'group' }, 'бұл кетак моляр').wrong[0]).toMatchObject({ said: 'Ketac Molar Easymix' });
  });
  it('файлдағы басқа санды да қабылдайды', () => { expect(judge({ n: 1, step: 'tech' }, 'ұнтақты бөліп шпательмен екі минут илеймін жеті минутта қатаяды').wrong).toEqual([]); expect(judge({ n: 8, step: 'tech' }, 'он секунд шаммен қатайтамын').wrong).toEqual([]); });
  it('даулы сұрақта кілт те, ғылыми жауап та қабылданады', () => { const step = `qa${QAS.findIndex((x) => x.q.startsWith('Adhesor'))}`; for (const t of ['силикофосфат цементі', 'мырыш фосфат цементі']) expect(judge({ n: QA, step }, t).marks[`${step}-0`], t).toBe('said'); });
  it('орысша, ғылыми атауды да таниды', () => { expect(judge({ n: 1, step: 'make' }, 'порошок оксид цинка он пайыз магний, жидкость фосфорная кислота алюминий').marks['make-0']).toBe('said'); });
  it('қайта айтқанда тек қалған ой сұралады, жақсы нәтиже сақталады', () => { expect(stepOf({ n: 9, step: 'tech', only: ['tech-1'] }).points).toHaveLength(1); expect(best({ a: 'said', b: 'missing' }, { a: 'missing', b: 'partial' })).toEqual({ a: 'said', b: 'partial' }); });
  it('телефон ұзартып қайталаған сөйлемді екі рет жазбайды', () => { expect(['бұл', 'бұл бірінші', 'бұл бірінші класс', 'азу тіс'].reduce(joinHeard, [] as string[])).toEqual(['бұл бірінші класс', 'азу тіс']); });
  it('қате дәптері жазбалардан құралады', () => { const rec = (ok: boolean) => ({ ok, at: 1, box: 1, due: 1 }) as never; expect(mistakes({ [pointKey(3, 'make-1')]: rec(false), [pointKey(3, 'make-0')]: rec(true) })).toEqual([{ n: 3, step: 'make', only: ['make-1'] }]); });
  it('Claude жауабының пішінін тексереді', () => { const s = stepsOf(1).find((x) => x.id === 'make')!; expect(readClaude(s, 'міне {"points":["said","missing"],"wrong":[{"said":"а","right":"б","n":2}]}')).toEqual({ marks: { 'make-0': 'said', 'make-1': 'missing' }, wrong: [{ said: 'а', right: 'б', id: 'make-1' }] }); expect(readClaude(s, '{"points":["said"]}')).toBeNull(); expect(readClaude(s, 'жоқ')).toBeNull(); });
  it('қысқа жауапты айтса, негізгі ойлардың бірі саналады, қате шықпайды', () => { for (const b of BILETS) for (const s of stepsOf(b.n)) { expect(s.easy, `${b.n} ${s.id}`).toBeTruthy(); const r = judge({ n: b.n, step: s.id }, s.easy![1]); expect(r.wrong, `${b.n} ${s.id}`).toEqual([]); expect(enough(s, s.easy![1], r)).toBe(true); expect(Object.values(r.marks).filter((v) => v !== 'missing').length, `${b.n} ${s.id}: ${s.easy![1]}`).toBeGreaterThan(0); } });
  it('әр билеттің екі суреті бар', () => { for (const b of BILETS) for (const f of [`t${b.n}`, b.mat]) expect(existsSync(`content/bilet/${f}.webp`), f).toBe(true); });
});
