import { useEffect, useMemo, useRef, useState } from 'react';
import { LocusReview } from '../components/Locus.tsx';
import { QuizCard } from '../components/QuizCard.tsx';
import { Again, Head, Odontogram, topicTitle } from '../components/ui.tsx';
import { credits, findQuiz, index, items, sources, topic } from '../lib/content.ts';
import { useCloud } from '../lib/cloud.ts';
import { saveFile } from '../lib/host.ts';
import { drop, rest, slots, take, useKeep, useSlots } from '../lib/resume.ts';
import { go, resume } from '../lib/router.ts';
import { buildSession, makePlan, mastered, requeue, weakest, type Item } from '../lib/srs.ts';
import { exportJson, getState, grade, importJson, resetAll, saveFailed, setState, useStore } from '../lib/store.ts';
import { OralQuick } from './Oral.tsx';

interface Saved { queue: Item[]; pos: number; stat: { ok: number; no: number } }
export function Today() {
  const st = useStore(), [now] = useState(Date.now), [extra, setExtra] = useState(false);
  const all = items(st.subject), slot = `today:${st.subject}`;
  const [session, setSession] = useState<Saved | null>(() => take<Saved>(slot)), later = useSlots();
  const plan = useMemo(() => makePlan(all, st.recs, st.exams[st.subject], now), [all, st.recs, st.exams, st.subject, now]);
  if (session) return <Session key={slot} slot={slot} from={session} onEnd={(keep) => { if (keep) rest(slot); else drop(slot); setSession(null); }} />;
  const due = all.filter((i) => st.recs[i.id]?.due <= now).length, firm = all.filter((i) => mastered(st.recs[i.id])).length;
  const weak = weakest(all, st.recs), next = due || plan.todayNew;
  const start = (more: boolean) => { const s = buildSession(all, st.recs, st.exams[st.subject], Date.now(), more); if (s.length) setSession({ queue: s, pos: 0, stat: { ok: 0, no: 0 } }); else setExtra(true); };
  return (
    <main>
      <Head title="Бүгін" />
      {later.length > 0 && <section className="later" aria-label="Тоқтаған жерден жалғастыру">{later.slice(0, 4).map(([k, s]) => <Again key={k} title={s.title} note={s.note} onGo={() => resume(k, s)} />)}</section>}
      <section aria-label="Пәндер" className="subjects">{index.map((s) => (
        <div key={s.id} className={s.id === st.subject ? 'on' : ''} data-subject={s.id}>
          <button aria-pressed={s.id === st.subject} onClick={() => setState({ subject: s.id })}>{s.name}</button>
          <label><span className="sr">{s.name}: емтихан күні</span><input type="date" value={st.exams[s.id] ?? ''} onChange={(e) => setState((x) => ({ exams: { ...x.exams, [s.id]: e.target.value || undefined } }))} /></label>
        </div>))}</section>
      {st.subject === 'biomat' && <Again title="15 практикалық билет" note="Екінші кезең: толық жауап, сынау, бір кештік жоспар" act="Ашу" onGo={() => go('bilet')} />}
      <section className="start">
        <Odontogram subject={st.subject} base="memo" />
        <p className="plan">{plan.left === null ? 'Емтихан күнін қойсаңыз, күндік мөлшер есептеледі.' : plan.left < 0 ? 'Емтихан күні өтіп кеткен. Жаңа күн қойыңыз.' : plan.left === 0 ? 'Емтихан бүгін. Тек қайталаңыз.' : `Емтиханға ${plan.left} күн қалды.`} Қайталау: {due}. Бүгінгі жаңасы: {plan.todayNew}. Бекігені: {firm} / {all.length}.</p>
        {!plan.enough && plan.left !== null && plan.left > 0 && <p className="warn">Бәріне үлгермейсіз, алдымен маңыздысы беріледі: күніне {plan.perDay} жаңа элемент.</p>}
        {next > 0 && !extra ? <button className="primary huge" onClick={() => start(false)}>Бастау</button>
          : plan.fresh > 0 ? <><p>Бүгінгі мөлшер бітті.</p><button className="primary huge" onClick={() => start(true)}>Тағы 20 элемент</button></> : <p>Қазір қайталайтын ештеңе жоқ.</p>}
      </section>
      {weak.length > 0 && <section><h2>Ең әлсіз тақырыптар</h2><ul className="plain">{weak.map((w) => <li key={w.topicId}><button className="line" onClick={() => go(`memo/${w.topicId}/notes`)}>{topicTitle(w.topicId)}<small>Қате үлесі: {Math.round(w.share * 100)}%</small></button></li>)}</ul></section>}
      <Settings />
    </main>
  );
}
const CLOUD: Record<ReturnType<typeof useCloud>, string> = {
  off: 'Нәтиже мен тоқтаған жеріңіз осы браузерде сақталады. Телефон ауыстырсаңыз не браузер тарихын тазаласаңыз, өшіп кетеді, сондықтан кейде файлға сақтап қойыңыз.', load: 'Аккаунтыңыздағы сақталған нәтиже жүктеліп жатыр…', late: 'Аккаунттағы нәтижеге әзірге қосыла алмай тұрмын. Қазіргі жауаптарыңыз осы құрылғыда сақталып жатыр.',
  on: 'Нәтиже Claude аккаунтыңыздағы жеке жерде сақталады. Басқа телефоннан кірсеңіз де, тоқтаған жеріңізден жалғастырасыз.', fail: 'Аккаунтқа сақтау істемей тұр. Нәтиже осы құрылғыда ғана сақталады, файлға көшіріп қойыңыз.',
};
function Settings() {
  const st = useStore(), file = useRef<HTMLInputElement>(null), [msg, setMsg] = useState('');
  const cloud = useCloud(), [sure, setSure] = useState(false), save = async () => setMsg(await saveFile(new Blob([exportJson()], { type: 'application/json' }), `jad-klinikasy-${new Date().toISOString().slice(0, 10)}.json`) ? 'Нәтиже файлға сақталды.' : 'Файл сақталмады.');
  return (
    <details className="settings"><summary>Нәтижені сақтау және баптау</summary>
      <p>{CLOUD[cloud]}</p>
      {saveFailed && <p className="warn">Браузер сақтауға рұқсат бермей тұр. Бетті жаппай тұрып файлға сақтаңыз.</p>}
      <div className="row"><button className="ghost" onClick={() => void save()}>Файлға сақтау</button><button className="ghost" onClick={() => file.current?.click()}>Файлдан ашу</button></div>
      <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Нәтиже файлы" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setMsg(importJson(await f.text()) ? 'Нәтиже қалпына келді.' : 'Бұл файл осы қолданбаның нәтижесі емес.'); e.target.value = ''; }} />
      <label className="field"><span>Көрініс</span><select value={st.theme} onChange={(e) => setState({ theme: e.target.value as typeof st.theme })}><option value="auto">Құрылғыдағыдай</option><option value="light">Ақ фон</option><option value="dark">Қою фон</option></select></label>
      {sure ? <div className="row"><button className="ghost" onClick={() => setSure(false)}>Жоқ, қалсын</button><button className="primary" onClick={() => { resetAll(); for (const k of Object.keys(slots())) drop(k); setSure(false); setMsg('Нәтиже тазаланды.'); }}>Иә, бәрін өшір</button></div> : <button className="ghost" onClick={() => setSure(true)}>Барлық нәтижені өшіру</button>}
      {msg && <p role="status">{msg}</p>}
      <details><summary>Дереккөздер ({sources.length})</summary><ul className="refs">{sources.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></details>
      {credits.length > 0 && <details><summary>Сурет авторлары ({credits.length})</summary><ul className="refs">{credits.map((c) => <li key={c.file}><a href={c.url} target="_blank" rel="noreferrer">{c.title}</a> {c.author}. {c.license}</li>)}</ul></details>}
    </details>
  );
}
function Session({ slot, from, onEnd }: { slot: string; from: Saved; onEnd: (keep: boolean) => void }) {
  const [queue, setQueue] = useState(from.queue), [pos, setPos] = useState(from.pos), [stat, setStat] = useState(from.stat), done = stat.ok + stat.no;
  useKeep(slot, () => (done && done < queue.length ? { title: 'Күндік сабақ', note: `${done}/${queue.length} элемент өтілді`, path: 'today', data: { queue, pos: done, stat } satisfies Saved } : null), [queue, done]);
  useEffect(() => { if (done && done >= queue.length) drop(slot); }, [done, queue, slot]);
  const mark = (ok: boolean, item: Item) => { setStat((s) => (ok ? { ...s, ok: s.ok + 1 } : { ...s, no: s.no + 1 })); if (!ok) setQueue((q) => requeue(q, pos, item)); };
  const next = () => { setPos(pos + 1); window.scrollTo(0, 0); };
  if (pos >= queue.length) return <main><Head title="Бөлік бітті" /><div className="panel"><p className="big">{stat.ok} дұрыс, {stat.no} қате</p><p>{stat.no ? 'Қате элементтер осы сессияда қайталанды, енді 10 минуттан кейін тағы келеді.' : 'Бұл элементтер ертең немесе кейінірек қайталанады.'}</p><button className="primary wide" onClick={() => onEnd(false)}>Жалғастыру</button></div></main>;
  const it = queue[pos], key = `${it.id}#${pos}`;
  return (
    <main className="session">
      <div className="bar"><button className="ghost" onClick={() => onEnd(true)}>Шығу</button><progress value={pos} max={queue.length} aria-label="Барысы" /><span>{pos + 1}/{queue.length}</span></div>
      {it.kind === 'l' && <LocusReview key={key} topicId={it.topicId} id={it.id} fresh={!getState().recs[it.id]} onGrade={(g) => { grade(it.id, g); mark(g !== 'forgot', it); next(); }} />}
      {it.kind === 'q' && <QuizCard key={key} q={findQuiz(it.id)} onAnswer={(ok) => { grade(it.id, ok ? 'knew' : 'forgot'); mark(ok, it); }} onNext={next} />}
      {it.kind === 'o' && <OralQuick key={key} o={topic(it.topicId).oral.find((o) => o.id === it.id)!} onGrade={(g) => { grade(it.id, g); mark(g !== 'forgot', it); next(); }} />}
    </main>
  );
}
