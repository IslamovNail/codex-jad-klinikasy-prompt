import { useEffect, useMemo, useState } from 'react';
import { QuizCard } from '../components/QuizCard.tsx';
import { Again, Head, SubjectPicker, Tabs, TopicSelect, topicTitle } from '../components/ui.tsx';
import { findQuiz, quizMeta, typeName, type QuizMeta } from '../lib/content.ts';
import { clock, useCountdown } from '../lib/hooks.ts';
import { drop, peek, rest, take, useKeep } from '../lib/resume.ts';
import { byMatrix } from '../lib/sheet.ts';
import { shuffle } from '../lib/srs.ts';
import { grade, setState, useStore, type State, type SubjectId } from '../lib/store.ts';

type F = 'all' | 'wrong' | 'pic' | 'case';
interface Saved { exam: boolean; ids: string[]; i: number; ok: number; res: Record<string, boolean>; left: number }
interface Run { ids: QuizMeta[]; exam: boolean; /** Бағдарлама матрицасы бойынша. */ full?: boolean; from?: Saved }
const open = (s: SubjectId, d: Saved | null): Run | null => { if (!d) return null; const by = new Map(quizMeta(s).map((q) => [q.id, q])), ids = d.ids.map((x) => by.get(x)).filter((q) => q !== undefined); return ids.length === d.ids.length && d.i < ids.length ? { ids, exam: d.exam, from: d } : null; };
export function Test({ path = [] }: { path?: string[] }) {
  const st = useStore();
  const [mode, setMode] = useState<'train' | 'exam'>('train'), [topicId, setTopic] = useState(path[0] ?? ''), [level, setLevel] = useState<'0' | '3' | '2' | '1'>('0'), [flt, setFlt] = useState<F>('all');
  const slot = `test:${st.subject}`, [run, setRun] = useState<Run | null>(() => open(st.subject, take<Saved>(slot))), old = run ? null : open(st.subject, peek<Saved>(slot)), end = (keep: boolean) => { if (keep) rest(slot); else drop(slot); setRun(null); };
  const pool = useMemo(() => quizMeta(st.subject).filter((q) => (!topicId || q.topicId === topicId) && (level === '0' || q.level === +level)
    && (flt === 'all' || (flt === 'wrong' ? st.recs[q.id]?.ok === false : flt === 'pic' ? q.type === 'hotspot' : q.type === 'case'))), [st.subject, st.recs, topicId, level, flt]);
  const sure = pool.filter((q) => q.verified);
  if (run) return run.exam ? <Exam slot={slot} ids={run.ids} from={run.from} minutes={run.full ? 100 : st.exam.minutes} onEnd={end} /> : <Train slot={slot} ids={run.ids} from={run.from} onEnd={end} />;
  const n = Math.min(st.exam.count, sure.length);
  return (
    <main>
      <Head title="Тест" /><SubjectPicker />
      {old && <Again title={old.exam ? 'Сынақ аяқталмаған' : 'Жаттығу аяқталмаған'} note={`${old.from!.i}/${old.ids.length} сұрақ өтілді${old.exam ? `, ${clock(old.from!.left)} уақыт қалды` : ''}`} onGo={() => setRun(old)} />}
      <Tabs label="Режим" value={mode} onChange={setMode} options={[['train', 'Жаттығу'], ['exam', 'Сынақ']]} />
      <TopicSelect key={st.subject} subject={st.subject} value={topicId.startsWith(st.subject) ? topicId : ''} onChange={setTopic} />
      <label className="field"><span>Деңгей</span><select value={level} onChange={(e) => setLevel(e.target.value as typeof level)}><option value="0">Қиыннан жеңілге</option><option value="3">Тек қиын</option><option value="2">Тек орташа</option><option value="1">Тек жеңіл</option></select></label>
      <Tabs label="Сүзгі" value={flt} onChange={setFlt} options={[['all', 'Барлығы'], ['wrong', 'Қателерім'], ['pic', 'Суретті'], ['case', 'Клиника']]} />
      {mode === 'exam' && <>
        <div className="two"><label className="field"><span>Сұрақ саны</span><input type="number" min={5} max={200} value={st.exam.count} onChange={(e) => setState({ exam: { ...st.exam, count: clamp(+e.target.value, 1, 200) } })} /></label><label className="field"><span>Уақыты, минут</span><input type="number" min={5} max={240} value={st.exam.minutes} onChange={(e) => setState({ exam: { ...st.exam, minutes: clamp(+e.target.value, 1, 240) } })} /></label></div>
        <p className="note">Сан мен уақыт шартты: силлабуста нақты мөлшері жазылмаған. Сынаққа тек дереккөзбен расталған сұрақтар кіреді ({sure.length}).</p></>}
      {mode === 'exam' && st.subject === 'biomat' && !topicId && <><button className="primary huge" onClick={() => setRun({ exam: true, ids: shuffle(byMatrix(byAge(quizMeta('biomat').filter((q) => q.verified), st.recs))), full: true })}>Нақты емтихан: 100 сұрақ, 100 минут</button><p className="note">Сұрақ саны мен тақырыптары – 2026–2027 емтихан бағдарламасының матрицасынан. Уақыты бағдарламада жазылмаған, 100 минут шартты.</p></>}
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

interface Part { slot: string; ids: QuizMeta[]; from?: Saved; onEnd: (keep: boolean) => void }
function Train({ slot, ids, from, onEnd }: Part) {
  const [i, setI] = useState(from?.i ?? 0), [ok, setOk] = useState(from?.ok ?? 0), [done, setDone] = useState(from?.i ?? 0);
  useKeep(slot, () => (done ? { title: 'Тест, жаттығу', note: `${done}/${ids.length} сұрақ өтілді`, path: 'test', data: { exam: false, ids: ids.map((q) => q.id), i: done, ok, res: {}, left: 0 } satisfies Saved } : null), [done, ok]);
  useEffect(() => { if (done >= ids.length) drop(slot); }, [done, ids, slot]);
  if (i >= ids.length) return <main><Head title="Нәтиже" /><div className="panel"><p className="big">{ok} / {ids.length}</p><button className="primary wide" onClick={() => onEnd(false)}>Тестке қайту</button></div></main>;
  return (
    <main className="session"><div className="bar"><button className="ghost" onClick={() => onEnd(true)}>Шығу</button><progress value={i} max={ids.length} aria-label="Барысы" /><span>{i + 1}/{ids.length}</span></div>
      <QuizCard key={ids[i].id} q={findQuiz(ids[i].id)} onAnswer={(r) => { grade(ids[i].id, r ? 'knew' : 'forgot'); if (r) setOk(ok + 1); setDone(i + 1); }} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} /></main>
  );
}
function Exam({ slot, ids, from, minutes, onEnd }: Part & { minutes: number }) {
  const [res, setRes] = useState<Record<string, boolean>>(from?.res ?? {}), [i, setI] = useState(from?.i ?? 0), [stop, setStop] = useState(false), [done, setDone] = useState(from?.i ?? 0), [total] = useState(from?.left ?? minutes * 60);
  const over = stop || i >= ids.length;
  const left = useCountdown(total, !over, () => setStop(true));
  useKeep(slot, () => (over ? null : { title: 'Тест, сынақ', note: `${done}/${ids.length} сұрақ өтілді`, path: 'test', data: { exam: true, ids: ids.map((q) => q.id), i: done, ok: 0, res, left } satisfies Saved }), [done, res, over, Math.floor(left / 10)]);
  useEffect(() => { if (over) drop(slot); }, [over, slot]);
  if (over) {
    const by = new Map<string, [number, number]>();
    ids.forEach((q) => { const c = by.get(q.topicId) ?? [0, 0]; c[1]++; if (res[q.id]) c[0]++; by.set(q.topicId, c); });
    const good = ids.filter((q) => res[q.id]).length, bad = ids.filter((q) => !res[q.id]);
    return (
      <main><Head title="Сынақ нәтижесі" />
        <div className="panel"><p className="big">{Math.round((good / ids.length) * 100)}%</p><p>{good} дұрыс, {ids.length} сұрақтан. {i < ids.length ? `Жауапсыз қалғаны: ${ids.length - i}.` : ''}</p></div>
        <h2>Тақырыптар</h2><ul className="plain bars">{[...by].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([t, [a, b]]) => <li key={t}><span>{topicTitle(t)}</span><progress value={a} max={b} aria-label={topicTitle(t)} /><small>{a}/{b}</small></li>)}</ul>
        {bad.length > 0 && <><h2>Қателер</h2>{bad.map((m) => { const q = findQuiz(m.id); return <details key={m.id} className="review"><summary>{q.q}</summary><p>{'options' in q ? <b>{q.options[q.answer]}. </b> : <i>{typeName[q.type]}. </i>}{q.type === 'order' ? q.steps.join(' → ') + '. ' : q.type === 'match' ? q.pairs.map((p) => p.join(': ')).join('; ') + '. ' : ''}{q.explain}</p></details>; })}</>}
        <button className="primary wide" onClick={() => onEnd(false)}>Тестке қайту</button></main>
    );
  }
  return (
    <main className="session"><div className="bar"><button className="ghost" onClick={() => onEnd(true)}>Шығу</button><button className="ghost" onClick={() => setStop(true)}>Аяқтау</button><progress value={i} max={ids.length} aria-label="Барысы" /><span className={left < 60 ? 'hot' : ''} role="timer">{clock(left)}</span></div>
      <QuizCard key={ids[i].id} exam q={findQuiz(ids[i].id)} onAnswer={(r) => { grade(ids[i].id, r ? 'knew' : 'forgot'); setRes((x) => ({ ...x, [ids[i].id]: r })); setDone(i + 1); }} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} /></main>
  );
}
