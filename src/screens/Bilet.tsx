import { useState } from 'react';
import { Grades } from '../components/Locus.tsx';
import { Again, Head, Tabs } from '../components/ui.tsx';
import { BILETS, FAMILIES, KLASS, klassOf, MAT_HOOK, matOf, PHANTOM, PLAN, Q1_HOOK, STAGE_HOOK, STAGES, TOOLS, type Bilet as B, type Klass, type Material } from '../lib/bilet.ts';
import { drop, peek, rest, take, useKeep } from '../lib/resume.ts';
import { go } from '../lib/router.ts';
import { shuffle, type Grade } from '../lib/srs.ts';
import { getState, grade, useStore } from '../lib/store.ts';

const SLOT = 'bilet:biomat', rid = (n: number) => `biomat-bilet-${n}`, byNo = (n: number) => BILETS.find((b) => b.n === n)!;
interface Run { queue: number[]; pos: number; part: 1 | 2; low: boolean; bad: number[] }
export function Bilet({ path }: { path: string[] }) {
  const { recs } = useStore(), tab = path[0] ?? 'drill', [run, setRun] = useState<Run | null>(() => take<Run>(SLOT)), old = peek<Run>(SLOT);
  if (run) return <Drill from={run} onEnd={(keep) => { if (keep) rest(SLOT); else drop(SLOT); setRun(null); }} />;
  const one = BILETS.find((b) => String(b.n) === tab);
  if (one) return <main><Head title={`${one.n}-билет`} back="bilet/list" /><article className="notes"><First b={one} /><Second m={matOf(one.mat)} /></article><div className="row">{one.n > 1 && <button className="ghost" onClick={() => go(`bilet/${one.n - 1}`)}>Алдыңғы</button>}{one.n < BILETS.length && <button className="primary" onClick={() => go(`bilet/${one.n + 1}`)}>Келесі билет</button>}</div></main>;
  const start = (list: number[]) => setRun({ queue: shuffle(list), pos: 0, part: 1, low: false, bad: [] }), all = BILETS.map((b) => b.n), weak = all.filter((n) => recs[rid(n)] && !recs[rid(n)].ok), done = all.filter((n) => recs[rid(n)]?.ok).length;
  return (
    <main>
      <Head title="15 практикалық билет" back="today" />
      <Tabs label="Бөлім" value={tab} onChange={(v) => go(`bilet/${v}`)} options={[['drill', 'Сынау'], ['list', 'Жауаптар'], ['base', 'Негіз'], ['plan', 'Жоспар']]} />
      {tab === 'list' ? <ul className="plain">{BILETS.map((b) => <li key={b.n}><button className="line" onClick={() => go(`bilet/${b.n}`)}>{b.n}. {klassOf(b.klass).name} және {matOf(b.mat).name}<small>{b.why}</small></button></li>)}</ul>
        : tab === 'base' ? <Base />
          : tab === 'plan' ? <article className="notes"><p>Екінші кезең, биоматериалдар. 15 билетте 6 класс пен 5 материал отбасы ғана қайталанады.</p><dl className="nums">{PLAN.map(([a, t], i) => <div key={i}><dt>{a}</dt><dd>{t}</dd></div>)}</dl><h2>Бес отбасы</h2>{FAMILIES.map((f) => <div className="pair" key={f.name}><b>{f.name}</b>, {f.mats.map((m) => BILETS.find((b) => b.mat === m)!.n).join(', ')}-билет<p>{f.same}</p></div>)}</article>
            : <>
              {old && <Again title="Сынау аяқталмаған" note={`${old.pos + 1}/${old.queue.length}, ${old.queue[old.pos]}-билет`} onGo={() => setRun(old)} />}
              <p>Билет аралас түседі. Жауапты дауыстап айтып болғанша ашпаңыз. Қателескен билет соңында қайта келеді.</p>
              <button className="primary huge" onClick={() => start(all)}>15 билетті сынау</button>
              {weak.length > 0 && <button className="ghost wide" onClick={() => start(weak)}>Тек қателерім: {weak.length}</button>}
              <p className="note">Білгеніңіз: {done} / {BILETS.length}. Материал мен тіс мұнда сөзбен сипатталған.</p>
              <div className="mnemo"><b>1-сұрақ</b><span>{Q1_HOOK}</span></div><div className="mnemo"><b>Егеудің бес кезеңі</b><span>{STAGE_HOOK}</span></div><div className="mnemo"><b>2-сұрақ</b><span>{MAT_HOOK}</span></div>
            </>}
    </main>
  );
}
const List = ({ a, n }: { a: string[]; n?: boolean }) => n ? <ol className="keys">{a.map((x) => <li key={x}>{x}</li>)}</ol> : <ul>{a.map((x) => <li key={x}>{x}</li>)}</ul>;
const KlassBody = ({ k }: { k: Klass }) => <><p><b>Орны.</b> {k.where}</p><p><b>Қиындығы.</b> {k.hard}</p><List a={k.points} n /><p><b>Толтыратын материал.</b> {k.fill}.</p><div className="mnemo"><b>Есте сақтау</b><span>{k.hook}</span></div></>;
const Stages = () => <ol className="keys">{STAGES.map(([a, t]) => <li key={a}><b>{a}</b>: {t}.</li>)}</ol>;
function First({ b }: { b: B }) {
  const k = klassOf(b.klass);
  return <><h2>1-сұрақ: {k.name}</h2><p>{b.tooth}: {b.why}.</p>{b.note && <p className="warn">{b.note}</p>}<p><b>Аспап.</b> Берілген аспаптың атауын, бөліктерін, қызметін айтып, фантомда қалай ұстайтынымды көрсетемін.</p><KlassBody k={k} /><details><summary>Егеп тазалаудың бес кезеңі</summary><Stages /></details></>;
}
function Second({ m }: { m: Material }) {
  return <><h2>2-сұрақ: {m.name}</h2><p><b>Топ.</b> {m.group} {m.about}</p><p><b>Құрам.</b></p><List a={m.make} /><p><b>Қасиет, жақсысы.</b></p><List a={m.plus} /><p><b>Қасиет, жаманы.</b></p><List a={m.minus} /><p><b>Көрсеткіш.</b></p><List a={m.use} /><p><b>Қолданбаймын.</b> {m.no}</p>{m.how && <p><b>Әсер ету механизмі.</b> {m.how}</p>}<p><b>Техника.</b></p><List a={m.steps} n /><div className="mnemo"><b>Есте сақтау</b><span>{m.hook}</span></div></>;
}
const Base = () => <article className="notes"><h2>Аспаптар</h2><p>Аспапты емтиханда қолыңызға береді. Реті: атауы, бөліктері, қызметі, қалай ұстаймын.</p>{TOOLS.map(([a, t, w]) => <div className="pair" key={a}><b>{a}</b><p>{t}.</p><p>Қызметі: {w[0].toLowerCase() + w.slice(1)}.</p></div>)}<h2>Фантомда жұмыс</h2><List a={PHANTOM} n /><h2>Егеудің бес кезеңі</h2><Stages />{KLASS.map((k) => <section key={k.id}><h2>{k.name}</h2><KlassBody k={k} /></section>)}<p className="note">Уақыт пен пропорция – оқуға арналған үлгі сандар. Кафедра не нұсқаулық басқа сан берсе, соны айтыңыз.</p></article>;
function Drill({ from, onEnd }: { from: Run; onEnd: (keep: boolean) => void }) {
  const [r, set] = useState(from), [open, setOpen] = useState(false), b = byNo(r.queue[r.pos]);
  useKeep(SLOT, () => (r.pos < r.queue.length ? { title: '15 билетті сынау', note: `${r.pos + 1}/${r.queue.length}, ${r.queue[r.pos]}-билет`, path: 'bilet', data: r } : null), [r]);
  if (!b) return <main><Head title="Сынау бітті" /><div className="panel"><p className="big">{BILETS.filter((x) => getState().recs[rid(x.n)]?.ok).length} билет бекіді</p><p>{r.bad.length ? `Қиын болғаны: ${r.bad.join(', ')}. Ұйықтар алдында осыларды тағы бір қараңыз.` : 'Бәрін бірінші реттен айттыңыз. Таңертең бір рет қайталаңыз.'}</p><button className="primary wide" onClick={() => onEnd(false)}>Билеттерге қайту</button></div></main>;
  const mark = (g: Grade) => {
    const low = r.low || g === 'forgot'; setOpen(false); window.scrollTo(0, 0);
    if (r.part === 1) { set({ ...r, part: 2, low }); return; }
    grade(rid(b.n), low ? 'forgot' : g); const left = r.queue.slice(r.pos + 1).includes(b.n);
    set({ queue: low && !left ? [...r.queue, b.n] : r.queue, pos: r.pos + 1, part: 1, low: false, bad: low && !r.bad.includes(b.n) ? [...r.bad, b.n] : r.bad });
  };
  const m = matOf(b.mat);
  return (
    <main className="session">
      <div className="bar"><button className="ghost" onClick={() => onEnd(true)}>Шығу</button><progress value={r.pos + (r.part - 1) / 2} max={r.queue.length} aria-label="Барысы" /><span>{r.pos + 1}/{r.queue.length}</span></div>
      {open ? <><article className="notes">{r.part === 1 ? <First b={b} /> : <Second m={m} />}</article><Grades onGrade={mark} /></>
        : <><p className="note">{r.part}-сұрақ. Суретте мынау:</p><h2 className="q">{r.part === 1 ? `${b.tooth}: ${b.why}` : m.look}</h2><p>{r.part === 1 ? 'Қай класс? Орнын, қиындығын, егеу ерекшелігін айтыңыз. Аспап пен фантомды ұмытпаңыз.' : m.how && b.n === 7 ? 'Не зат? Сипаттамасын, көрсеткішін, техникасын, әсер ету механизмін айтыңыз.' : 'Не зат? Топ, құрам, қасиет, көрсеткіш, техника ретімен айтыңыз.'}</p><button className="primary wide" onClick={() => setOpen(true)}>Айтып болдым, жауапты ашу</button><details className="hint"><summary>Кішкене көмек</summary><p>{r.part === 1 ? Q1_HOOK : m.hook}</p></details></>}
    </main>
  );
}
