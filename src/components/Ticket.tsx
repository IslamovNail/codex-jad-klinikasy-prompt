import { useEffect, useState } from 'react';
import type { KeyT } from '../../scripts/schema.ts';
import { clock, useCountdown } from '../lib/hooks.ts';
import { drop, useKeep } from '../lib/resume.ts';
import type { Verdict } from '../lib/check.ts';
import { getState, setDraft } from '../lib/store.ts';
import { autoCheck, Keys, Rubric } from './Keys.tsx';
import { AnswerBox, Head, Sources } from './ui.tsx';

export interface TicketQ { id: string; label: string; q: string; keys: KeyT[]; model?: string; followups?: { q: string; a: string }[]; sources: string[]; verified: boolean }
export interface TicketAt { stage: 'prep' | 'answer'; left: number }
/** Билет: дайындық → жауап → тірек ойлар мен қосымша сұрақ → ресми бағалау парағы. */
export function Ticket({ qs, spoken, minutes, from, slot, title, ids, onEnd }: { qs: TicketQ[]; spoken: boolean; minutes: number; from?: TicketAt; slot: string; title: string; ids: string[]; onEnd: (keep: boolean) => void }) {
  const [stage, setStage] = useState<'prep' | 'answer' | 'check'>(from?.stage ?? (spoken ? 'prep' : 'answer')), [total] = useState(from?.left || minutes * 60);
  const [text, setText] = useState(() => qs.map((q) => getState().drafts[q.id] ?? '')), [late, setLate] = useState(false);
  const [ver, setVer] = useState<Verdict[][]>([]), [free, setFree] = useState(false);
  const left = useCountdown(total, stage === (spoken ? 'prep' : 'answer'), () => { setLate(true); if (spoken) setStage('answer'); });
  useKeep(slot, () => (stage === 'check' ? null : { title, note: stage === 'prep' ? `Дайындық, ${clock(left)} қалды` : 'Жауап жазылып жатыр', path: spoken ? 'oral' : 'written', data: { k: 'ticket', ids, mins: minutes, at: { stage, left } } }), [stage, Math.floor(left / 10)]);
  useEffect(() => { if (stage === 'check') drop(slot); }, [stage, slot]);
  const write = (i: number, t: string) => { setText((x) => x.map((y, j) => (j === i ? t : y))); setDraft(qs[i].id, t); };
  const check = () => { setVer(qs.map((q, i) => autoCheck(q.keys, text[i]))); setFree(!text.some((t) => t.trim())); setStage('check'); qs.forEach((q) => setDraft(q.id, '')); window.scrollTo(0, 0); };
  return (
    <main className="session">
      <Head title={stage === 'prep' ? 'Дайындық' : stage === 'answer' ? 'Жауап' : 'Тексеру'}>{stage !== 'check' && <button className="ghost" onClick={() => onEnd(true)}>Шығу</button>}</Head>
      {(stage === 'prep' || (!spoken && stage === 'answer')) && <p className={`timer${left < 60 ? ' hot' : ''}`} role="timer">{clock(left)}</p>}
      {late && stage === 'answer' && <p className="warn">{spoken ? 'Дайындық уақыты бітті, жауап беріңіз.' : 'Уақыт бітті. Ойыңызды аяқтап, тексеріңіз.'}</p>}
      {qs.map((q, i) => (
        <section key={q.id} className="tq">
          <p className="meta">{i + 1}. {q.label}</p><h2 className="q">{q.q}</h2>
          {stage === 'answer' && <AnswerBox about={q.id} label={`${i + 1}-сұраққа жауап`} value={text[i]} onChange={(t) => write(i, t)} rows={spoken ? 4 : 8} />}
          {stage === 'check' && <>
            {text[i] && <details><summary>Сіздің жауабыңыз</summary><p className="pre">{text[i]}</p></details>}
            <Keys keys={q.keys} value={ver[i]} auto={!!text[i].trim()} onChange={(v) => setVer(ver.map((x, j) => (j === i ? v : x)))} />
            {q.model && <details><summary>Үлгі жауап</summary><p className="pre">{q.model}</p></details>}
            {q.followups && <Followups list={q.followups} />}
            <Sources ids={q.sources} verified={q.verified} />
          </>}
        </section>))}
      {stage === 'prep' && <button className="primary wide" onClick={() => setStage('answer')}>Жауап беруге дайынмын</button>}
      {stage === 'answer' && <>{spoken && <p className="note">Дауыстап айтып шығыңыз. Жазбасаңыз, тірек ойларды өзіңіз белгілейсіз.</p>}<button className="primary wide" onClick={check}>Тексеру</button></>}
      {stage === 'check' && <>{free && <p className="note">Мәтін жазылмады: айтқан ойларыңызды жоғарыда өзіңіз белгілеп, балды да өзіңіз қойыңыз.</p>}<Rubric verdicts={ver.flat()} key={free ? 'free' : ver.flat().join('')} spoken={spoken} /><button className="primary wide" onClick={() => onEnd(false)}>Аяқтау</button></>}
    </main>
  );
}
export function Followups({ list }: { list: { q: string; a: string }[] }) {
  return <div className="follow"><h3>Оқытушының қосымша сұрағы</h3>{list.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>;
}
