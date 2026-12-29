import { useState } from 'react';
import { PackArt, ToothArt } from '../components/BiletArt.tsx';
import { AskTeacher } from '../components/AskTeacher.tsx';
import { Grades } from '../components/Locus.tsx';
import { Again, Head, Tabs } from '../components/ui.tsx';
import { BILETS, FAMILIES, KLASS, klassOf, MAT_HOOK, matOf, PHANTOM, PLAN, Q1_HOOK, RULES, STAGE_HOOK, STAGES, TOOLS, type Bilet as B, type Klass, type Material } from '../lib/bilet.ts';
import { claude, LIVE } from '../lib/host.ts';
import { unlock } from '../lib/tutor.ts';
import { drop, peek, rest, take, useKeep } from '../lib/resume.ts';
import { go } from '../lib/router.ts';
import { shuffle, type Grade } from '../lib/srs.ts';
import { EASY_KLASS, EASY_MAT, type Easy } from '../lib/easy.ts';
import { ALT, ALT_WARN, EXTRA, QA_REST, QA_REST_NOTE, QAS } from '../lib/extra.ts';
import { COMMON, EX, mistakes, QA, setName, SHEET, stepsOf, type Task } from '../lib/say.ts';
import { getState, grade, useStore } from '../lib/store.ts';
import { Listen, Viva, VSLOT, type VivaRun } from './Viva.tsx';

const SLOT = 'bilet:biomat', rid = (n: number) => `biomat-bilet-${n}`, byNo = (n: number) => BILETS.find((b) => b.n === n)!;
interface Run { queue: number[]; pos: number; part: 1 | 2; low: boolean; bad: number[] }
export function Bilet({ path }: { path: string[] }) {
  const { recs } = useStore(), at = path[0] ?? '', tab = at === 'plan' || at === 'base' || at === 'more' ? at : 'all', [run, setRun] = useState<Run | null>(() => take<Run>(SLOT)), old = peek<Run>(SLOT);
  const [oral, setOral] = useState<VivaRun | null>(() => take<VivaRun>(VSLOT)), oldOral = peek<VivaRun>(VSLOT), [hear, setHear] = useState<number | null>(null);
  const say = (title: string, tasks: Task[], learn = false) => { unlock(); setOral({ title, tasks, i: 0, first: {}, learn }); }, sayOne = (n: number, learn = false) => say(setName(n), (n === QA ? shuffle(stepsOf(n)) : stepsOf(n)).map((s) => ({ n, step: s.id })), learn);
  if (oral) return <Viva from={oral} key={oral.title + oral.tasks.length} onEnd={(keep) => { if (keep) rest(VSLOT); else drop(VSLOT); setOral(null); window.scrollTo(0, 0); }} onBook={(tasks) => { drop(VSLOT); say('Қателермен жұмыс', tasks); }} />;
  if (hear !== null) return <Listen n={hear} onEnd={() => setHear(null)} onSay={() => { const n = hear; setHear(null); sayOne(n); }} />;
  if (run) return <Drill from={run} onEnd={(keep) => { if (keep) rest(SLOT); else drop(SLOT); setRun(null); }} />;
  const one = BILETS.find((b) => String(b.n) === at);
  if (one) return <main><Head title={`${one.n}-билет`} back="bilet" /><button className="primary huge" onClick={() => sayOne(one.n, true)}>Мұғалім түсіндірсін, сосын сұрасын</button><button className="ghost wide" onClick={() => sayOne(one.n)}>Мұғалімге айтып беру</button><button className="ghost wide" onClick={() => sayOne(SHEET + one.n)}>Нақты емтихандағыдай: 20 критерий, 100 балл</button><button className="ghost wide" onClick={() => { unlock(); setHear(one.n); }}>Мұғалім оқып берсін, тыңдаймын</button><AskTeacher key={one.n} context={`${one.n}-билет. ${stepsOf(one.n).map((s) => `${s.title}: ${s.points.map((p) => p.t).join(' ')}`).join('\n').slice(0, 5000)}`} /><article className="notes"><First b={one} /><Second m={matOf(one.mat)} /></article><div className="row">{one.n > 1 && <button className="ghost" onClick={() => go(`bilet/${one.n - 1}`)}>Алдыңғы</button>}{one.n < BILETS.length && <button className="primary" onClick={() => go(`bilet/${one.n + 1}`)}>Келесі билет</button>}</div></main>;
  const start = (list: number[]) => setRun({ queue: shuffle(list), pos: 0, part: 1, low: false, bad: [] }), all = BILETS.map((b) => b.n), weak = all.filter((n) => recs[rid(n)] && !recs[rid(n)].ok), done = all.filter((n) => recs[rid(n)]?.ok).length, book = mistakes(recs), wrongs = book.reduce((k, t) => k + t.only!.length, 0);
  return (
    <main>
      <Head title="15 билет" />
      <Tabs label="Бөлім" value={tab} onChange={(v) => go(v === 'all' ? 'bilet' : `bilet/${v}`)} options={[['all', 'Билеттер'], ['more', 'Сұрақ-жауап'], ['base', 'Аспап'], ['plan', 'Әдіс']]} />
      {tab === 'base' ? <><button className="primary huge" onClick={() => sayOne(COMMON)}>Мұғалімге айтып беру</button><button className="ghost wide" onClick={() => { unlock(); setHear(COMMON); }}>Мұғалім оқып берсін, тыңдаймын</button><Base /></> : tab === 'more' ? <More say={sayOne} hear={(n) => { unlock(); setHear(n); }} /> : tab === 'plan' ? <Method /> : <>
        {!claude() && <p className="tip">Claude-тың өзі ойланып, кез келген сұрағыңызға жауап берсін десеңіз, <a href={LIVE} target="_blank" rel="noreferrer">Claude нұсқасын ашыңыз</a>. Онда да дауыспен сөйлесуге болады.</p>}
        <p>Биоматериалдар, практикалық емтихан. Сіз айтасыз, мұғалім тыңдайды, жазып отырады, қатеңізді тауып айтады.</p>
        {oldOral && <Again title={`Ауызша жауап аяқталмаған: ${oldOral.title}`} note={`${oldOral.i + 1}/${oldOral.tasks.length} сұрақ`} onGo={() => { unlock(); setOral(oldOral); }} />}
        <button className="primary huge" onClick={() => sayOne(shuffle(all.filter((n) => !recs[rid(n)]?.ok).length ? all.filter((n) => !recs[rid(n)]?.ok) : all)[0])}>Мұғалім билет сұрасын</button>
        <button className="ghost wide" onClick={() => sayOne(SHEET + shuffle(all)[0])}>Нақты емтихандағыдай: 20 критерий, 100 балл</button>
        {wrongs > 0 && <button className="ghost wide" onClick={() => say('Қателермен жұмыс', book)}>Қате дәптері: {wrongs} қатемен жұмыс</button>}
        {old && <Again title="Сынау аяқталмаған" note={`${old.pos + 1}/${old.queue.length}, ${old.queue[old.pos]}-билет`} onGo={() => setRun(old)} />}
        <button className="ghost wide" onClick={() => start(all)}>15 билетті өзім сынаймын</button>
        {weak.length > 0 && <button className="ghost wide" onClick={() => start(weak)}>Білмеген билеттерім: {weak.length}</button>}
        <p className="note">Білгеніңіз: {done} / {BILETS.length}</p>
        <ul className="blist">{BILETS.map((b) => { const [name, ...kind] = matOf(b.mat).name.split(' – '); return <li key={b.n}><button onClick={() => go(`bilet/${b.n}`)}><b className={recs[rid(b.n)]?.ok ? 'bno ok' : 'bno'}>{b.n}<span className="sr">-билет{recs[rid(b.n)]?.ok ? ', білдіңіз' : ''}</span></b><ToothArt n={b.n} flat /><PackArt id={b.mat} flat /><span className="btext"><b>{klassOf(b.klass).name}. {name}</b><small>{kind.join(' – ') || 'уақытша пломба'}</small></span></button></li>; })}</ul>
        <p className="note">Суреттер – өзіміз салған 3D үлгі, емтихандағы фото емес. Қаптаманың нақты түрі сәл басқаша болуы мүмкін.</p>
      </>}
    </main>
  );
}
const Method = () => <article className="notes">
  <h2>Емтихан бағдарламасы, 2026–2027</h2><dl className="nums"><div><dt>1-кезең</dt><dd>100 тест сұрағы, бағаның 40%-ы. «Тест» бөлімінде бағдарламаның матрицасы бойынша дайын сынақ бар.</dd></div><div><dt>2-кезең</dt><dd>Практика, бағаның 60%-ы. Екі бөлім: аспап пен қуысты егеу, сосын материал мен пломбалау. Әрқайсысында 10 критерий, әр критерий 5 балл.</dd></div></dl><details><summary>Оқытушы толтыратын парақ: 20 критерий</summary><ol className="keys">{stepsOf(SHEET + 1).map((s, i) => <li key={i}>{s.crit}</li>)}<li>Материалды еркін меңгерген, сенімді</li></ol><p className="note">5 – тамаша, 4 – өте жақсы, 3 – қабылданады, 2 – түзету керек, 0 – қабылданбайды.</p></details>
  <p>15 билетте 6 класс пен 5 материал отбасы ғана қайталанады. Сондықтан 30 жауап емес, 11 нәрсе жаттайсыз.</p>
  <div className="mnemo"><b>1-сұрақтың қаңқасы</b><span>{Q1_HOOK}</span></div><div className="mnemo"><b>Егеудің бес кезеңі</b><span>{STAGE_HOOK}</span></div><div className="mnemo"><b>2-сұрақтың қаңқасы</b><span>{MAT_HOOK}</span></div>
  <h2>Қай билет қай класс</h2><dl className="nums">{KLASS.map((k) => <div key={k.id}><dt>{k.name}</dt><dd><b>{BILETS.filter((b) => b.klass === k.id).map((b) => b.n).join(', ') || 'билетте жоқ'}</b><br />{k.hook}</dd></div>)}</dl>
  <h2>Бес отбасы</h2><p>Әр отбасыдан біреуін толық үйреніңіз, қалғанының тек айырмасын жаттаңыз.</p>{FAMILIES.map((f) => <div className="pair" key={f.name}><b>{f.name}</b>, {f.mats.map((m) => BILETS.find((b) => b.mat === m)!.n).join(', ')}-билет<p>{f.same}</p></div>)}
  <h2>Кештік жоспар: шамамен 3 сағат</h2><dl className="nums">{PLAN.map(([a, t], i) => <div key={i}><dt>{a}</dt><dd>{t}</dd></div>)}</dl>
  <h2>Үш ереже</h2><List n a={RULES} />
</article>;
const List = ({ a, n }: { a: string[]; n?: boolean }) => n ? <ol className="keys">{a.map((x) => <li key={x}>{x}</li>)}</ol> : <ul>{a.map((x) => <li key={x}>{x}</li>)}</ul>;
const KlassBody = ({ k }: { k: Klass }) => <><p><b>Орны.</b> {k.where}</p><p><b>Қиындығы.</b> {k.hard}</p><List a={k.points} n /><p><b>Толтыратын материал.</b> {k.fill}.</p><div className="mnemo"><b>Есте сақтау</b><span>{k.hook}</span></div></>;
const Stages = () => <ol className="keys">{STAGES.map(([a, t]) => <li key={a}><b>{a}</b>: {t}.</li>)}</ol>;
/** Оңай тілмен: мағынасы мен емтиханда айтатын қысқа жауап. */
const Simple = ({ a }: { a: Easy[] }) => <details open className="easy"><summary>Оңай тілмен</summary>{a.map(([w, s]) => <p key={s}>{w}<br /><b>{s}</b></p>)}</details>;
function First({ b }: { b: B }) {
  const k = klassOf(b.klass);
  return <><h2>1-сұрақ: {k.name}</h2><ToothArt n={b.n} /><Simple a={[EASY_KLASS[b.klass].klass, EASY_KLASS[b.klass].prep]} /><p>{b.tooth}: {b.why}.</p>{b.note && <p className="warn">{b.note}</p>}<p><b>Аспап.</b> Берілген аспаптың атауын, бөліктерін, қызметін айтып, фантомда қалай ұстайтынымды көрсетемін.</p><KlassBody k={k} /><details><summary>Егеп тазалаудың бес кезеңі</summary><Stages /></details></>;
}
function Second({ m }: { m: Material }) {
  const n = BILETS.find((b) => b.mat === m.id)!.n;
  return <><h2>2-сұрақ: {m.name}</h2><PackArt id={m.id} /><Simple a={Object.values(EASY_MAT[m.id])} />{n <= 6 && m.id !== 'dentin' && <p className="warn">Сұрақта «уақытша пломбаны араластыру» деген сөз де бар. Алдымен суреттегі материалды айтыңыз. Уақытша пломбаны бөлек сұраса, 5-билеттегі дентин-порошок техникасын көрсетіңіз.</p>}<p><b>Топ.</b> {m.group} {m.about}</p><p><b>Құрам.</b></p><List a={m.make} /><p><b>Қасиет, жақсысы.</b></p><List a={m.plus} /><p><b>Қасиет, жаманы.</b></p><List a={m.minus} /><p><b>Көрсеткіш.</b></p><List a={m.use} /><p><b>Қолданбаймын.</b> {m.no}</p>{m.how && <p><b>Әсер ету механизмі.</b> {m.how}</p>}<p><b>Техника.</b></p><List a={m.steps} n /><div className="mnemo"><b>Есте сақтау</b><span>{m.hook}</span></div><h3>Сіздің файлдан қосымша</h3>{ALT_WARN[m.id] && <p className="warn">{ALT_WARN[m.id]}</p>}<List a={ALT[m.id]} /><p className="note">Саны жоғарыдағыдан бөлек болса, мұғалім екеуін де дұрыс деп қабылдайды.</p></>;
}
const More = ({ say, hear }: { say: (n: number) => void; hear: (n: number) => void }) => <article className="notes"><h2>{QAS.length} сұрақ-жауап</h2><p>Файлыңыздағы 40 сұрақтан қайталанғаны біріктірілді. Кілт даулы болса, астында жазылған.</p><button className="primary huge" onClick={() => say(QA)}>Мұғалім сұрасын</button><button className="ghost wide" onClick={() => hear(QA)}>Мұғалім оқып берсін, тыңдаймын</button>{QAS.map((x) => <div className="pair" key={x.q}><b>{x.q}</b><p>{x.a}.</p>{x.note && <p className="note">{x.note}</p>}</div>)}<h3>Сұрағы толық емес жолдар</h3><p className="note">{QA_REST_NOTE}</p><dl className="nums">{QA_REST.map(([a, t]) => <div key={a}><dt>{a}</dt><dd>{t}</dd></div>)}</dl><h2>Қосымша материалдар</h2>{EXTRA.map((e, i) => <details key={e.id}><summary>{e.name}: {e.group}</summary>{e.warn && <p className="warn">{e.warn}</p>}<p><b>Құрам.</b></p><List a={e.make} /><p><b>Жақсысы.</b></p><List a={e.plus} /><p><b>Жаманы.</b></p><List a={e.minus} /><p><b>Қолданылуы.</b></p><List a={e.use} /><div className="row"><button className="primary" onClick={() => say(EX + i)}>Айтып беру</button><button className="ghost" onClick={() => hear(EX + i)}>Тыңдау</button></div></details>)}<p className="note">Эндовит туралы файлдағы мәтін «болуы мүмкін» деп жазылған, нақты құрамы расталмады, сондықтан қосылмады.</p></article>;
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
        : <><p className="note">{r.part}-сұрақ. Мына суретке қарап айтыңыз:</p>{r.part === 1 ? <ToothArt n={b.n} /> : <PackArt id={m.id} />}<h2 className="q">{r.part === 1 ? b.tooth : m.look}</h2><p>{r.part === 1 ? 'Қай класс? Орнын, қиындығын, егеу ерекшелігін айтыңыз. Аспап пен фантомды ұмытпаңыз.' : m.how && b.n === 7 ? 'Не зат? Сипаттамасын, көрсеткішін, техникасын, әсер ету механизмін айтыңыз.' : 'Не зат? Топ, құрам, қасиет, көрсеткіш, техника ретімен айтыңыз.'}</p><button className="primary wide" onClick={() => setOpen(true)}>Айтып болдым, жауапты ашу</button><details className="hint"><summary>Кішкене көмек</summary><p>{r.part === 1 ? `Суретте: ${b.why}.` : m.hook}</p></details></>}
    </main>
  );
}
