import { useState } from 'react';
import type { QuizT } from '../../scripts/schema.ts';
import { scheme } from '../atlas/index.ts';
import type { FlowScheme } from '../atlas/types.ts';
import { levelName, typeName } from '../lib/content.ts';
import { go } from '../lib/router.ts';
import { shuffle } from '../lib/srs.ts';
import { FlowCanvas, flowOptions, PinCanvas } from './AtlasView.tsx';
import { Sources, topicTitle } from './ui.tsx';

type Choice = Extract<QuizT, { options: string[] }>;
/** Бір сұрақ. exam=true болса, жауап ашылмайды, тек onAnswer шақырылады. Ата-компонент key={q.id...} беруі керек. */
export function QuizCard({ q, onAnswer, onNext, nextLabel = 'Келесі', exam = false }: { q: QuizT; onAnswer: (ok: boolean) => void; onNext: () => void; nextLabel?: string; exam?: boolean }) {
  const [done, setDone] = useState<null | boolean>(null);
  const answer = (ok: boolean) => { setDone(ok); onAnswer(ok); if (exam) onNext(); };
  const shut = done !== null;
  return (
    <article className="quiz">
      <p className="meta"><span className={`lv lv${q.level}`}>{levelName[q.level]}</span> {typeName[q.type]}{!exam && !q.verified && <b className="unv">Тексерілмеген</b>}</p>
      <h2 className="q">{q.q}</h2>
      {'options' in q && <Options q={q} shut={shut} reveal={shut && !exam} answer={answer} />}
      {q.type === 'order' && <OrderQ steps={q.steps} shut={shut} reveal={shut && !exam} answer={answer} />}
      {q.type === 'match' && <MatchQ pairs={q.pairs} shut={shut} reveal={shut && !exam} answer={answer} />}
      {q.type === 'hotspot' && <HotspotQ q={q} shut={shut} answer={answer} />}
      {shut && !exam && (
        <div className={`feedback ${done ? 'fb-ok' : 'fb-no'}`} role="status">
          <b>{done ? 'Дұрыс' : 'Қате'}</b><p>{q.explain}</p>
          {q.seenIn && <p className="note">Осы тақырып ашық базаларда кездескен: {q.seenIn.join(', ')}.</p>}
          <Sources ids={q.sources} verified={q.verified} />
          <div className="row"><button className="ghost" onClick={() => go(`memo/${q.topicId}/room`)}>Бөлмеде көру</button><button className="primary" onClick={onNext}>{nextLabel}</button></div>
          <small className="note">{topicTitle(q.topicId)}</small>
        </div>)}
    </article>
  );
}
function Options({ q, shut, reveal, answer }: { q: Choice; shut: boolean; reveal: boolean; answer: (ok: boolean) => void }) {
  const [order] = useState(() => shuffle([0, 1, 2, 3])), [pick, setPick] = useState(-1);
  return <div className="options">{order.map((i) => (
    <button key={i} disabled={shut} className={reveal ? (i === q.answer ? 'ok' : i === pick ? 'no' : '') : ''} onClick={() => { setPick(i); answer(i === q.answer); }}>
      {q.options[i]}{reveal && q.whyWrong[i] && <small>{q.whyWrong[i]}</small>}
    </button>))}</div>;
}
function OrderQ({ steps, shut, reveal, answer }: { steps: string[]; shut: boolean; reveal: boolean; answer: (ok: boolean) => void }) {
  const [pool] = useState(() => { let s = shuffle(steps.map((_, i) => i)); if (s.every((x, i) => x === i)) s = [...s].reverse(); return s; });
  const [seq, setSeq] = useState<number[]>([]);
  if (reveal) return <ol className="seq">{steps.map((s, i) => <li key={i} className={seq[i] === i ? 'ok' : 'no'}>{s}</li>)}</ol>;
  return <>
    <ol className="seq">{seq.map((i) => <li key={i}><button disabled={shut} onClick={() => setSeq(seq.filter((x) => x !== i))} aria-label={`Алып тастау: ${steps[i]}`}>{steps[i]}</button></li>)}</ol>
    <p className="note">{seq.length ? 'Қателессеңіз, тізімдегі жолды басып алып тастаңыз.' : 'Бірінші қадамнан бастап ретімен басыңыз.'}</p>
    <div className="options">{pool.filter((i) => !seq.includes(i)).map((i) => <button key={i} onClick={() => setSeq([...seq, i])}>{steps[i]}</button>)}</div>
    {seq.length === steps.length && !shut && <button className="primary wide" onClick={() => answer(seq.every((x, i) => x === i))}>Тексеру</button>}
  </>;
}
function MatchQ({ pairs, shut, reveal, answer }: { pairs: [string, string][]; shut: boolean; reveal: boolean; answer: (ok: boolean) => void }) {
  const [right] = useState(() => shuffle(pairs.map((p) => p[1]))), [sel, setSel] = useState<string[]>(() => pairs.map(() => ''));
  return <>
    <div className="match">{pairs.map(([a, b], i) => (
      <label key={i} className={reveal ? (sel[i] === b ? 'ok' : 'no') : ''}><span>{a}</span>
        <select value={sel[i]} disabled={shut} onChange={(e) => setSel(sel.map((x, j) => (j === i ? e.target.value : x)))}><option value="">Таңдаңыз</option>{right.map((r) => <option key={r} value={r}>{r}</option>)}</select>
        {reveal && sel[i] !== b && <small>Дұрысы: {b}</small>}
      </label>))}</div>
    {!shut && <button className="primary wide" disabled={sel.some((x) => !x)} onClick={() => answer(sel.every((x, i) => x === pairs[i][1]))}>Тексеру</button>}
  </>;
}
function HotspotQ({ q, shut, answer }: { q: Extract<QuizT, { type: 'hotspot' }>; shut: boolean; answer: (ok: boolean) => void }) {
  const s = scheme(q.atlasId)!, [picked, pick] = useState(''), [opts] = useState(() => (s.kind === 'flow' ? flowOptions(s, q.labelId) : []));
  const on = (id: string) => { if (shut) return; pick(id); answer(id === q.labelId); };
  if (s.kind === 'pins') return <PinCanvas s={s} hide asking picked={picked} answer={shut ? q.labelId : undefined} onPick={on} />;
  return <><FlowCanvas s={s as FlowScheme} mask={shut ? undefined : q.labelId} /><div className="options">{opts.map((id) => <button key={id} disabled={shut} className={shut ? (id === q.labelId ? 'ok' : id === picked ? 'no' : '') : ''} onClick={() => on(id)}>{(s as FlowScheme).edges.find((e) => e.id === id)!.t}</button>)}</div></>;
}
