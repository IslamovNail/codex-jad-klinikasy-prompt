import { useState } from 'react';
import type { KeyT } from '../../scripts/schema.ts';
import { checkKey, scoreOf, type Verdict } from '../lib/check.ts';

export const NAMES: Record<Verdict, string> = { said: 'айтылды', partial: 'толық емес', missing: 'жоқ' };
const NEXT: Record<Verdict, Verdict> = { said: 'partial', partial: 'missing', missing: 'said' };
/** Тірек ойлар: алдымен шамалап белгіленеді, пайдаланушы басып түзетеді. */
export function Keys({ keys, value, onChange, auto }: { keys: KeyT[]; value: Verdict[]; onChange: (v: Verdict[]) => void; auto: boolean }) {
  return (
    <div>
      {auto && <p className="note">Автотексеру түйін сөзге қарап шамалайды. Келіспесеңіз, жолды басып түзетіңіз.</p>}
      <ul className="verdicts">{keys.map((k, i) => <li key={i}><button className={`v-${value[i]}`} onClick={() => onChange(value.map((v, j) => (j === i ? NEXT[v] : v)))}><span>{k.t}</span><small>{NAMES[value[i]]}</small></button></li>)}</ul>
    </div>
  );
}
export const autoCheck = (keys: KeyT[], text: string): Verdict[] => keys.map((k) => checkKey(k, text));

export const RUBRIC: [string, number][] = [['Тақырыпты түсінуі', 20], ['Логика және дәлелді қорытынды', 20], ['Сұраққа сәйкестігі', 10], ['Қажет теориялық фактілер', 20], ['Дұрыс мысалдар', 10], ['Кәсіби терминология', 10], ['Сөйлеу-жазу мәдениеті', 10]];
/** Ресми парақ. Код тек факт (3) пен терминді (5) шамалайды, қалғанын пайдаланушы қояды. */
export function Rubric({ verdicts, spoken }: { verdicts: Verdict[]; spoken: boolean }) {
  const share = scoreOf(verdicts);
  const [v, set] = useState<(number | null)[]>(() => RUBRIC.map(([, max], i) => (i === 3 || i === 5 ? Math.round(share * max) : null)));
  const set1 = (i: number, x: number) => set(v.map((y, j) => (j === i ? x : y)));
  const open = v.filter((x) => x === null).length, sum = v.reduce<number>((a, x) => a + (x ?? 0), 0);
  return (
    <section className="rubric"><h2>Бағалау парағы</h2>
      <p className="note">Факт пен терминді қолданба түйін сөз бойынша шамалады. Қалған бес критерийді үлгі жауапқа қарап өзіңіз бағалаңыз.</p>
      {RUBRIC.map(([name, max], i) => <label key={name}><span>{i === 6 ? (spoken ? 'Сөйлеу мәдениеті' : 'Жазу мәдениеті') : name}{(i === 3 || i === 5) && <em> шамамен</em>}</span><output>{v[i] ?? '–'} / {max}</output><input type="range" min={0} max={max} step={1} value={v[i] ?? 0} onChange={(e) => set1(i, +e.target.value)} onPointerUp={(e) => set1(i, +e.currentTarget.value)} /></label>)}
      <p className="total" role="status">{open ? `Қойылғаны: ${sum}. Тағы ${open} критерийді бағалаңыз.` : `Барлығы: ${sum} / 100`}</p>
    </section>
  );
}
