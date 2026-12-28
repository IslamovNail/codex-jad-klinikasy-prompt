import { useState } from 'react';
import { go } from '../lib/router.ts';
import type { AlgoT, OralT } from '../../scripts/schema.ts';
import { autoCheck, Keys } from '../components/Keys.tsx';
import { Grades } from '../components/Locus.tsx';
import { Followups, Ticket, type TicketQ } from '../components/Ticket.tsx';
import { AnswerBox, Head, Sources, SubjectPicker, Tabs, TopicSelect } from '../components/ui.tsx';
import { index, topic } from '../lib/content.ts';
import { clock, useCountdown } from '../lib/hooks.ts';
import { drawOne, freshFirst, markSeen } from '../lib/fresh.ts';
import { shuffle, type Grade } from '../lib/srs.ts';
import { grade, useStore, type SubjectId } from '../lib/store.ts';

const KIND = { theory: 'Теория', compare: 'Салыстыру немесе механизм', practice: 'Практика немесе клиника' } as const;
const topicsOf = (s: SubjectId, t: string) => (t ? [t] : index.find((x) => x.id === s)!.topics.map((x) => x.id));
/** Әр түрден бір сұрақ, мүмкін болса әр тақырыптан. Бұрын түскені ең соңында қайталанады. */
function draw(s: SubjectId, t: string): TicketQ[] {
  const all = freshFirst(topicsOf(s, t).flatMap((id) => topic(id).oral), (x) => x.id), out: TicketQ[] = [];
  for (const k of ['theory', 'compare', 'practice'] as const) {
    const free = all.filter((o) => !out.some((x) => x.id === o.id)), top = (id: string) => id.slice(0, id.lastIndexOf('-')), far = (o: OralT) => !out.some((x) => top(x.id) === top(o.id));
    const o = free.find((x) => x.kind === k && far(x)) ?? free.find((x) => x.kind === k) ?? free[0]; if (o) out.push({ ...o, label: KIND[o.kind] });
  }
  markSeen(out.map((x) => x.id)); return out;
}
export function Oral() {
  const { subject } = useStore(), [mode, setMode] = useState<'ticket' | 'minute' | 'algo'>('ticket'), [t, setT] = useState(''), [mins, setMins] = useState('10');
  const [ticket, setTicket] = useState<TicketQ[] | null>(null), [one, setOne] = useState<OralT | null>(null), [algo, setAlgo] = useState<AlgoT | null>(null);
  const tid = t.startsWith(subject) ? t : '';
  if (ticket) return <Ticket spoken qs={ticket} minutes={+mins} onEnd={() => setTicket(null)} />;
  const pick = () => drawOne(topicsOf(subject, tid).flatMap((id) => topic(id).oral), (x) => x.id);
  if (one) return <main className="session"><Head title="60 секунд"><button className="ghost" onClick={() => setOne(null)}>Шығу</button></Head><Minute key={one.id} o={one} onNext={() => setOne(pick())} /></main>;
  if (algo) return <AlgoRun a={algo} onEnd={() => setAlgo(null)} />;
  const algos = mode === 'algo' ? topicsOf(subject, tid).flatMap((id) => topic(id).algos) : [];
  return (
    <main>
      <Head title="Ауызша" /><Tabs label="Түрі" value="oral" onChange={(v) => go(v)} options={[['oral', 'Ауызша'], ['written', 'Жазбаша']]} /><SubjectPicker />
      <Tabs label="Режим" value={mode} onChange={setMode} options={[['ticket', 'Билет'], ['minute', '60 секунд'], ['algo', 'Алгоритм']]} />
      <TopicSelect subject={subject} value={tid} onChange={setT} />
      {mode === 'ticket' && <><label className="field"><span>Дайындық уақыты (шартты)</span><select value={mins} onChange={(e) => setMins(e.target.value)}>{['3', '5', '10', '15', '20'].map((m) => <option key={m} value={m}>{m} минут</option>)}</select></label><p className="note">Билетте 3 сұрақ: теория, салыстыру немесе механизм, практика.</p><button className="primary huge" onClick={() => setTicket(draw(subject, tid))}>Билет тарту</button></>}
      {mode === 'minute' && <><p className="note">Бір сұраққа бір минут. Ең маңызды ойды бірінші айтыңыз.</p><button className="primary huge" onClick={() => setOne(pick())}>Сұрақ алу</button></>}
      {mode === 'algo' && (algos.length ? <ul className="plain">{algos.map((a) => <li key={a.id}><button className="line" onClick={() => setAlgo(a)}>{a.title}<small>{a.steps.length} қадам</small></button></li>)}</ul> : <p className="panel">Бұл таңдауда практикалық алгоритм жоқ. Басқа тақырыпты таңдаңыз.</p>)}
    </main>
  );
}
function Minute({ o, onNext }: { o: OralT; onNext: () => void }) {
  const [open, setOpen] = useState(false), left = useCountdown(60, !open, () => setOpen(true));
  return <>{!open && <p className={`timer${left < 11 ? ' hot' : ''}`} role="timer">{clock(left)}</p>}<h2 className="q">{o.q}</h2>
    {open ? <><SelfKeys o={o} text="" /><button className="primary wide" onClick={onNext}>Келесі сұрақ</button></> : <button className="primary wide" onClick={() => setOpen(true)}>Айтып болдым</button>}</>;
}
function SelfKeys({ o, text }: { o: OralT; text: string }) {
  const [v, set] = useState(() => autoCheck(o.keys, text));
  return <><Keys keys={o.keys} value={v} onChange={set} auto={!!text.trim()} /><Followups list={o.followups} /><Sources ids={o.sources} verified={o.verified} /></>;
}
/** Күндік сессиядағы ауызша сұрақ. */
export function OralQuick({ o, onGrade }: { o: OralT; onGrade: (g: Grade) => void }) {
  const [open, setOpen] = useState(false), [text, setText] = useState('');
  return <article><p className="meta">Ауызша. {KIND[o.kind]}</p><h2 className="q">{o.q}</h2>
    {open ? <><SelfKeys o={o} text={text} /><Grades onGrade={onGrade} /></> : <><AnswerBox label="Жауап" value={text} onChange={setText} rows={4} /><button className="primary wide" onClick={() => setOpen(true)}>Тірек ойларды ашу</button></>}</article>;
}
function AlgoRun({ a, onEnd }: { a: AlgoT; onEnd: () => void }) {
  const [stage, setStage] = useState<'order' | 'recite' | 'end'>('order'), [n, setN] = useState(0), [bad, setBad] = useState(-1), [miss, setMiss] = useState(0), [open, setOpen] = useState(false);
  const [pool] = useState(() => shuffle(a.steps.map((_, i) => i)));
  if (stage === 'end') return <main><Head title={a.title} /><div className="panel"><p className="big">{a.steps.length - miss} / {a.steps.length}</p><p>қадам жатқа айтылды.</p><button className="primary wide" onClick={() => { grade(a.id, miss ? 'forgot' : 'knew'); onEnd(); }}>Аяқтау</button></div><ol className="seq">{a.steps.map((s) => <li key={s}>{s}</li>)}</ol></main>;
  return (
    <main className="session"><Head title={a.title}><button className="ghost" onClick={onEnd}>Шығу</button></Head>
      {stage === 'order' ? <>
        <p className="note">1-бөлім. Қадамдарды ретімен басыңыз.</p><ol className="seq">{a.steps.slice(0, n).map((s) => <li key={s} className="ok">{s}</li>)}</ol>
        {n < a.steps.length ? <div className="options">{pool.filter((i) => i >= n).map((i) => <button key={i} className={bad === i ? 'no' : ''} onClick={() => { if (a.steps[i] === a.steps[n]) { setN(n + 1); setBad(-1); } else setBad(i); }}>{a.steps[i]}</button>)}</div>
          : <button className="primary wide" onClick={() => { setStage('recite'); setN(0); }}>Енді жатқа айту</button>}
      </> : <>
        <p className="note">2-бөлім. Қадамды дауыстап айтып, сосын ашыңыз.</p><p className="big">{n + 1}-қадам</p>
        {open ? <><p className="q">{a.steps[n]}</p><div className="row">{[['Айтпадым', 1], ['Айттым', 0]].map(([t, m]) => <button key={t} className={m ? 'ghost' : 'primary'} onClick={() => { setMiss(miss + +m); setOpen(false); if (n + 1 === a.steps.length) setStage('end'); else setN(n + 1); }}>{t}</button>)}</div></>
          : <button className="primary wide" onClick={() => setOpen(true)}>Ашу</button>}
      </>}
    </main>
  );
}
