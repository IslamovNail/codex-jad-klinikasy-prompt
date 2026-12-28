import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { all } from '../../scripts/molecules.ts';
import { ACTORS } from '../../src/three/actors.ts';
import { idsOf, ordinal, plan, sounds, spoken, words } from '../../src/talk/g2p.ts';
import { addMade, adopt, library } from '../../src/talk/library.ts';
import { wellFormed } from '../../src/talk/library-make.ts';
import { askLive, promptFor, type Sample } from '../../src/talk/live.ts';
import { rank } from '../../src/talk/materials.ts';
import { checkMake, mendMake, mendShot } from '../../src/talk/mend.ts';
import { fromNotes, tour } from '../../src/talk/notes.ts';
import { processes } from '../../src/talk/processes.ts';
import { AnswerZ, checkAnswer, type Make, type Shot } from '../../src/talk/script.ts';
import { loadMaterials } from '../../server/catalog.ts';
import { decode, encode } from '../../src/lib/asset.ts';
import { merge, snapshot } from '../../src/lib/cloud.ts';
import { drop, firstPath, peek, put, slots } from '../../src/lib/resume.ts';
import { getState, grade, resetAll, setState } from '../../src/lib/store.ts';
import { addHistory, clearHistory, readHistory } from '../../src/talk/history.ts';

const notes = loadMaterials('.'), body = (question: string) => ({ question, deep: false, turns: [], student: { weak: [], mistakes: [] } });
const stage: Make = { id: 'demo', title: 'Екі жасуша', about: 'Екі жасуша кездеседі', kind: 'molecule', smiles: 'CCO' } as unknown as Make;
const talker = (text: string, step = 37): Sample => async (_i, o) => { for (let i = 0; i < text.length; i += step) o.onText?.({ text: text.slice(0, i + step), delta: text.slice(i, i + step) }); return { text, truncated: false }; };
const hooks = () => { const got = { title: '', make: [] as Make[], shots: [] as Shot[], check: null as unknown }; return { got, on: { title: (t: string) => { got.title = t; }, sure: () => { }, make: (m: Make[]) => { got.make = m; }, shot: (s: Shot) => { got.shots.push(s); }, check: (c: unknown) => { got.check = c; } } }; };

describe('3D кітапхана', () => {
  it('id қайталанбайды, әр модельдің аты мен сипаттамасы бар', () => { const ids = library.models.map((m) => m.id); expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThan(180); for (const m of library.models) { expect(m.names.kk).toBeTruthy(); expect(m.about.length).toBeGreaterThan(5); expect(m.licence).not.toMatch(/\b(NC|ND)\b/); } });
  it('үдерістің кейіпкерлерінің бәрі салына алады', () => { for (const p of processes) { const s = JSON.stringify(p.build); for (const m of s.matchAll(/"actor":"([^"]+)"/g)) expect(Object.keys(ACTORS)).toContain(m[1]); expect(p.clips.length).toBeGreaterThan(1); } });
  it('молекула формуласы SMILES жазбасымен бір, тізімі жаңа', () => { const { bad, out } = all(); expect(bad).toEqual([]); expect(Object.keys(out).length).toBeGreaterThanOrEqual(70); expect(JSON.parse(readFileSync('library/molecule-groups.json', 'utf8'))).toEqual(out); });
  it('әр модельдің таныстыруы ережеге сай', () => { for (const m of library.models) { const a = { title: m.names.kk.slice(0, 120), sure: 'high' as const, shots: JSON.parse(JSON.stringify(tour(m))) as Shot[] }; expect([m.id, AnswerZ.safeParse(a).success, checkAnswer(a, library)]).toEqual([m.id, true, []]); } });
});
describe('сахна құру', () => {
  it('қате жазылған молекула өтпейді', () => { expect(wellFormed('OCC1OC(O)C(O)C(O)C1O')).toBe(true); for (const x of ['C(((', 'C1CC', '', 'hello world']) expect(wellFormed(x)).toBe(false); expect(checkMake([{ ...stage, smiles: 'C((' }]).errors.length).toBeGreaterThan(0); });
  it('құрылған сахна сақталып, қайта ашылғанда орнына келеді', () => { const m = mendMake([stage]); expect(m).toHaveLength(1); const { make, ids } = addMade(m), id = ids.get('demo')!; expect(id).toMatch(/^x-/); library.models.splice(library.models.findIndex((x) => x.id === id), 1); adopt({ title: 'т', sure: 'high', make, shots: [] }); expect(library.models.some((x) => x.id === id)).toBe(true); });
  it('жоқ модель сұралса, сұраққа жақыны қойылады', () => { const r = mendShot({ say: 'Жүрек соғады.', scene: { model: 'zzz' } }, library, null, new Map(), 'Жүрек қалай соғады?'); expect(r?.model).toBe('heart'); expect(mendShot({ say: '' }, library, null, new Map(), 'а')).toBeNull(); });
});
describe('бет ішіндегі Claude', () => {
  it('сұрауға ереже, каталог, материал мен сұрақ кіреді, 256 КБ-тан аспайды', () => { const p = promptFor(body('Блэк бойынша қуыстардың жіктемесі'), notes), t = p.map((x) => x.content).join('\n'); expect(new TextEncoder().encode(t).length).toBeLessThan(200_000); for (const m of library.models.slice(0, 40)) if (!m.id.startsWith('x-')) expect(t).toContain(m.id); expect(t).toMatch(/Блэк/); expect(p.at(-1)!.content).toMatch(/жіктемесі$/); });
  it('ағыннан кадр шығарады, жаңа сахнаны қосады, қате жерін түзетеді', async () => {
    const { got, on } = hooks(), ans = { title: 'Этанол', sure: 'high', make: [stage], shots: [{ say: 'Бұл этанол.', scene: { model: 'demo', enter: 'fade' }, teacher: { pose: 'talk', face: 'calm' } }, { say: 'Енді жүрекке қарайық.', scene: { model: 'heart' }, highlight: [{ part: 'жоқ_бөлік', label: 'а' }], teacher: { pose: 'би', face: 'calm' } }], check: { question: 'Неге?', answer: 'Себебі.' } };
    const r = await askLive(talker('```json\n' + JSON.stringify(ans) + '\n```'), body('Этанол деген не?'), notes, on, new AbortController().signal); expect(r.ok).toBe(true); expect(got.title).toBe('Этанол'); expect(got.shots).toHaveLength(2); expect(got.shots[0].scene!.model).toMatch(/^x-/); expect(got.check).toEqual(ans.check); expect(AnswerZ.safeParse({ title: 'а', sure: 'high', make: got.make, shots: got.shots }).success).toBe(true); expect(checkAnswer({ title: 'а', sure: 'high', shots: got.shots }, library)).toEqual([]);
  });
  it.each([['not_granted', 'no'], ['refused', 'refusal'], ['бөтен', 'busy']])('қате %s → %s', async (code, error) => { const { on } = hooks(); expect(await askLive(() => Promise.reject(Object.assign(new Error('x'), { code })), body('а'), [], on, new AbortController().signal)).toEqual({ ok: false, error }); });
  it('кадр келмесе, жауап берілді деп саналмайды', async () => { const { on } = hooks(); expect(await askLive(talker('Кешіріңіз, жауап жоқ.'), body('а'), [], on, new AbortController().signal)).toEqual({ ok: false, error: 'bad' }); });
});
describe('конспектіден жауап', () => {
  const ask = ['Кариес қалай пайда болады?', 'Жүрек қалай соғады?', 'Фагоцитоз қалай өтеді?', 'Инсулин қалай әсер етеді?', 'Жақ буыны қалай қозғалады?', 'Блэк бойынша қуыстардың жіктемесі', 'Пародонт деген не?', 'Гемоглобин оттекті қалай тасиды?', 'Анестезия қалай әсер етеді?', 'Иммуноглобулин G қандай қызмет атқарады?'];
  it.each(ask)('%s: 3D моделі бар жауап', (q) => { const f = fromNotes(q, notes)!; expect(f).toBeTruthy(); expect(f.answer.shots[0].scene).toBeTruthy(); expect(checkAnswer(f.answer, library)).toEqual([]); expect(AnswerZ.safeParse(f.answer).success).toBe(true); });
  it.each([['Тіс неге ауырады?', 'tooth_section'], ['Жүрек қалай соғады?', 'heart'], ['Кариес қалай пайда болады?', 'p_acid'], ['ДНҚ қалай көшіріледі?', 'polymerase'], ['Ақуыз қалай түзіледі?', 'p_protein'], ['АТФ қалай түзіледі?', 'atp_synthase'], ['Инсулин қалай әсер етеді?', 'insulin'], ['Үшкіл жүйке қайда?', 'head_nerve'], ['Иммундық жасуша вирусты қалай таниды?', 'p_tkiller'], ['Вирус қалай көбейеді?', 'p_virus'], ['Бүйрек қандай қызмет атқарады?', 'kidneys'], ['Бұлшықет қалай жиырылады?', 'p_muscle'], ['Қан қалай ұйиды?', 'p_clot'], ['Антидене деген не?', 'p_antibody'], ['Аллергия қалай дамиды?', 'p_allergy'], ['Глюкоза деген не?', 'm_glucose'], ['Көз қалай көреді?', 'eye'], ['Құлақ қалай естиді?', 'ear'], ['Ми қандай бөліктерден тұрады?', 'brain'], ['Тіл асты сілекей безі қайда?', 'mouth'], ['Лидокаин қалай әсер етеді?', 'm_lidocaine'], ['Фермент қалай жұмыс істейді?', 'p_enzyme'], ['Гемоглобин оттекті қалай тасиды?', 'hemoglobin'], ['Композит қалай қатаяды?', 'p_fill'], ['Шыны иономерлі цемент деген не?', 'p_fill'], ['Өкпе қалай тыныс алады?', 'lungs'], ['Самай сүйегі қайда орналасқан?', 'skull'], ['Адреналин деген не?', 'm_epinephrine'], ['Жүйке импульсі қалай беріледі?', 'p_nerve'], ['Пародонт деген не?', 'tooth_section']])('%s → %s', (q, id) => { expect(fromNotes(q, notes)!.answer.shots[0].scene!.model).toBe(id); });
  it('«2-класс» дегенде дәл 2-класс алынады', () => { expect(fromNotes('Блэк бойынша 2-класс деген не?', notes)!.topic).toContain('2-класс'); });
  it('білмейтінін ойдан шығармайды', () => { expect(fromNotes('Бүгін ауа райы қандай?', notes)).toBeNull(); expect(rank('Футболдан кім ұтты?', notes, 1).every((x) => !x.exact)).toBe(true); });
});
describe('қазақша айту', () => {
  it('сан, реттік сан, аралық', () => { expect(words(1945)).toBe('мың тоғыз жүз қырық бес'); expect(words(200000)).toBe('екі жүз мың'); expect(words(0)).toBe('нөл'); expect(['бір', 'алты', 'он', 'жиырма', 'отыз'].map(ordinal)).toEqual(['бірінші', 'алтыншы', 'оныншы', 'жиырмасыншы', 'отызыншы']); expect(spoken('2-класс, 1,5–2 мм')).toBe('екінші класс, бір жарымнан екі миллиметрге дейін'); expect(spoken('pH 5,5-тен төмен')).toBe('пэ аш бес жарымнан төмен'); });
  it('айтылатын мәтінде сан мен латын қалмайды', () => { for (const x of ['ДНҚ, IgG 45% Ca2+', 'Streptococcus mutans', '36–37 °C']) expect(spoken(x)).not.toMatch(/[0-9A-Za-z%°]/); });
  it('екпін мен жұмсақ л', () => { expect(sounds('бөлігі')).toBe('bɵlɪɡˈɪ'); expect(sounds('болады')).toBe('boɫˈɑdə'); expect(sounds('мм')).toBe('məmə'); });
  it('әр сөйлем бөлек жоспарланады, белгілері толық', () => { const p = plan('Бірінші сөйлем. Екіншісі осы!'); expect(p.map((x) => x.from)).toEqual([0, 16]); for (const x of p) { expect(x.ids[0]).toBe(1); expect(x.ids.at(-1)).toBe(2); expect(x.ids.every((n) => Number.isInteger(n) && n < 130)).toBe(true); } expect(idsOf('a')).toEqual([1, 0, 14, 0, 2]); });
});
describe('сақтау мен жалғастыру', () => {
  it('аяқталмаған жұмыс сақталады, бітсе тізімнен шығады', () => { put('test:biomat', { live: true, title: 'Тест', note: '3/10', path: 'test', data: { i: 3 } }); expect(peek<{ i: number }>('test:biomat')).toEqual({ i: 3 }); expect(firstPath()).toBe('test'); drop('test:biomat'); expect(peek('test:biomat')).toBeNull(); });
  it('екінші құрылғы бәрін алады, жаңасы ескіге жеңілмейді', () => {
    vi.useFakeTimers({ now: 1_900_000_000_000 }); const id = 'biomat-01-q1', id2 = 'anat-01-q1'; grade(id, 'knew'); grade(id2, 'forgot'); setState({ theme: 'dark' }); put('test:anat', { live: true, title: 'Тест', note: '', path: 'test', data: { i: 5 } }); clearHistory(1); addHistory({ id: 'h1', q: 'Сұрақ', at: Date.now(), deep: false, from: 'claude', answer: { title: 'т', sure: 'high', shots: [{ say: 'а', teacher: { pose: 'talk', face: 'calm' } }] } });
    const cloud = new Map([...snapshot()].map(([k, v]) => [k, JSON.parse(JSON.stringify(v)) as Record<string, unknown>])); const want = getState().recs[id];
    vi.setSystemTime(1_900_000_100_000); setState({ recs: { [id2]: { ...getState().recs[id2], at: Date.now(), ok: true } }, theme: 'auto' }); vi.setSystemTime(1_900_000_200_000); merge(cloud);
    expect(getState().recs[id]).toEqual(want); expect(getState().recs[id2].ok).toBe(true); expect(getState().theme).toBe('auto'); expect(slots()['test:anat'].data).toEqual({ i: 5 }); expect(readHistory().map((h) => h.id)).toContain('h1');
    resetAll(); merge(cloud); expect(Object.keys(getState().recs)).toHaveLength(0); vi.useRealTimers();
  });
});
describe('claude.ai нұсқасының файлдары', () => {
  it('модель JSON-ға салынып, қайтадан бір байты өзгермей шығады', () => { const b = readFileSync('public/models/eye.glb'); expect(Buffer.concat(decode(encode(b))).equals(b)).toBe(true); expect(decode(encode(new Uint8Array()))).toEqual([]); });
});
