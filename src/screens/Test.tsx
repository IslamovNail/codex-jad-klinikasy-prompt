import { useMemo, useState } from 'react';
import { QuizCard } from '../components/QuizCard.tsx';
import { Head, SubjectPicker, Tabs, TopicSelect, topicTitle } from '../components/ui.tsx';
import { findQuiz, quizMeta, typeName, type QuizMeta } from '../lib/content.ts';
import { clock, useCountdown } from '../lib/hooks.ts';
import { shuffle } from '../lib/srs.ts';
import { grade, setState, useStore, type State } from '../lib/store.ts';

type F = 'all' | 'wrong' | 'pic' | 'case';
export function Test() {
  const st = useStore();
  const [mode, setMode] = useState<'train' | 'exam'>('train'), [topicId, setTopic] = useState(''), [level, setLevel] = useState<'0' | '3' | '2' | '1'>('0'), [flt, setFlt] = useState<F>('all');
  const [run, setRun] = useState<{ ids: QuizMeta[]; exam: boolean } | null>(null);
  const pool = useMemo(() => quizMeta(st.subject).filter((q) => (!topicId || q.topicId === topicId) && (level === '0' || q.level === +level)
    && (flt === 'all' || (flt === 'wrong' ? st.recs[q.id]?.ok === false : flt === 'pic' ? q.type === 'hotspot' : q.type === 'case'))), [st.subject, st.recs, topicId, level, flt]);
  const sure = pool.filter((q) => q.verified);
  if (run) return run.exam ? <Exam ids={run.ids} minutes={st.exam.minutes} onEnd={() => setRun(null)} /> : <Train ids={run.ids} onEnd={() => setRun(null)} />;
  const n = Math.min(st.exam.count, sure.length);
  return (
    <main>
      <Head title="Тест" /><SubjectPicker />
      <Tabs label="Режим" value={mode} onChange={setMode} options={[['train', 'Жаттығу'], ['exam', 'Сынақ']]} />
      <TopicSelect key={st.subject} subject={st.subject} value={topicId.startsWith(st.subject) ? topicId : ''} onChange={setTopic} />
      <label className="field"><span>Деңгей</span><select value={level} onChange={(e) => setLevel(e.target.value as typeof level)}><option value="0">Қиыннан жеңілге</option><option value="3">Тек қиын</option><option value="2">Тек орташа</option><option value="1">Тек жеңіл</option></select></label>
      <Tabs label="Сүзгі" value={flt} onChange={setFlt} options={[['all', 'Барлығы'], ['wrong', 'Қателерім'], ['pic', 'Суретті'], ['case', 'Клиника']]} />
      {mode === 'exam' && <>
        <div className="two"><label className="field"><span>Сұрақ саны</span><input type="number" min={5} max={200} value={st.exam.count} onChange={(e) => setState({ exam: { ...st.exam, count: clamp(+e.target.value, 1, 200) } })} /></label><label className="field"><span>Уақыты, минут</span><input type="number" min={5} max={240} value={st.exam.minutes} onChange={(e) => setState({ exam: { ...st.exam, minutes: clamp(+e.target.value, 1, 240) } })} /></label></div>
        <p className="note">Сан мен уақыт шартты: силлабуста нақты мөлшері жазылмаған. Сынаққа тек дереккөзбен расталған сұрақтар кіреді ({sure.length}).</p></>}
      {topicId && !topicId.startsWith(st.subject) ? <button className="primary huge" onClick={() => setTopic('')}>Осы пәннің бәрін көрсету</button>
        : mode === 'train' ? (pool.length ? <button className="primary huge" onClick={() => setRun({ exam: false, ids: hardFirst(pool, st.recs) })}>{pool.length} сұрақ: бастау</button> : <Empty flt={flt} />)
          : sure.length ? <button className="primary huge" onClick={() => setRun({ exam: true, ids: hardFirst(byAge(sure, st.recs).slice(0, n), st.recs) })}>{n} сұрақ, {st.exam.minutes} минут: бастау</button> : <Empty flt={flt} />}
    </main>
  );
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(v) || a));
/** Жауап берілмегені алдымен, одан кейін ең бұрын көрілгені: әр сессия жаңа сұрақтан басталады. */
const byAge = (l: QuizMeta[], recs: State['recs']) => shuffle(l).sort((a, b) => (recs[a.id]?.at ?? 0) - (recs[b.id]?.at ?? 0));
const hardFirst = (l: QuizMeta[], recs: State['recs']) => byAge(l, recs).sort((a, b) => b.level - a.level);
const Empty = ({ flt }: { flt: F }) => <p className="panel">{flt === 'wrong' ? 'Қате жауаптар жоқ. Қателескен сұрақтарыңыз осында жиналады.' : 'Бұл сүзгіге сай сұрақ жоқ. Басқа деңгейді не тақырыпты таңдаңыз.'}</p>;

function Train({ ids, onEnd }: { ids: QuizMeta[]; onEnd: () => void }) {
  const [i, setI] = useState(0), [ok, setOk] = useState(0);
  if (i >= ids.length) return <main><Head title="Нәтиже" /><div className="panel"><p className="big">{ok} / {ids.length}</p><button className="primary wide" onClick={onEnd}>Тестке қайту</button></div></main>;
  return (
    <main className="session"><div className="bar"><button className="ghost" onClick={onEnd}>Шығу</button><progress value={i} max={ids.length} aria-label="Барысы" /><span>{i + 1}/{ids.length}</span></div>
      <QuizCard key={ids[i].id} q={findQuiz(ids[i].id)} onAnswer={(r) => { grade(ids[i].id, r ? 'knew' : 'forgot'); if (r) setOk(ok + 1); }} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} /></main>
  );
}
function Exam({ ids, minutes, onEnd }: { ids: QuizMeta[]; minutes: number; onEnd: () => void }) {
  const [res, setRes] = useState<Record<string, boolean>>({}), [i, setI] = useState(0), [stop, setStop] = useState(false);
  const over = stop || i >= ids.length;
  const left = useCountdown(minutes * 60, !over, () => setStop(true));
  if (over) {
    const by = new Map<string, [number, number]>();
    ids.forEach((q) => { const c = by.get(q.topicId) ?? [0, 0]; c[1]++; if (res[q.id]) c[0]++; by.set(q.topicId, c); });
    const good = ids.filter((q) => res[q.id]).length, bad = ids.filter((q) => !res[q.id]);
    return (
      <main><Head title="Сынақ нәтижесі" />
        <div className="panel"><p className="big">{Math.round((good / ids.length) * 100)}%</p><p>{good} дұрыс, {ids.length} сұрақтан. {i < ids.length ? `Жауапсыз қалғаны: ${ids.length - i}.` : ''}</p></div>
        <h2>Тақырыптар</h2><ul className="plain bars">{[...by].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([t, [a, b]]) => <li key={t}><span>{topicTitle(t)}</span><progress value={a} max={b} aria-label={topicTitle(t)} /><small>{a}/{b}</small></li>)}</ul>
        {bad.length > 0 && <><h2>Қателер</h2>{bad.map((m) => { const q = findQuiz(m.id); return <details key={m.id} className="review"><summary>{q.q}</summary><p>{'options' in q ? <b>{q.options[q.answer]}. </b> : <i>{typeName[q.type]}. </i>}{q.type === 'order' ? q.steps.join(' → ') + '. ' : q.type === 'match' ? q.pairs.map((p) => p.join(': ')).join('; ') + '. ' : ''}{q.explain}</p></details>; })}</>}
        <button className="primary wide" onClick={onEnd}>Тестке қайту</button></main>
    );
  }
  return (
    <main className="session"><div className="bar"><button className="ghost" onClick={() => setStop(true)}>Аяқтау</button><progress value={i} max={ids.length} aria-label="Барысы" /><span className={left < 60 ? 'hot' : ''} role="timer">{clock(left)}</span></div>
      <QuizCard key={ids[i].id} exam q={findQuiz(ids[i].id)} onAnswer={(r) => { grade(ids[i].id, r ? 'knew' : 'forgot'); setRes((x) => ({ ...x, [ids[i].id]: r })); }} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} /></main>
  );
}
