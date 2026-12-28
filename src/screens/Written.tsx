import { useMemo, useState } from 'react';
import { go } from '../lib/router.ts';
import type { CaseT, KeyT, TermT, WrittenT } from '../../scripts/schema.ts';
import { autoCheck, Keys } from '../components/Keys.tsx';
import { Ticket, type TicketQ } from '../components/Ticket.tsx';
import { AnswerBox, Head, Sources, SubjectPicker, Tabs, TopicSelect } from '../components/ui.tsx';
import { index, topic } from '../lib/content.ts';
import { checkTerm, type Verdict } from '../lib/check.ts';
import { shuffle } from '../lib/srs.ts';
import { getState, grade, setDraft, useStore, type SubjectId } from '../lib/store.ts';

const topicsOf = (s: SubjectId, t: string) => (t ? [t] : index.find((x) => x.id === s)!.topics.map((x) => x.id));
/** Жазба билетінің құрамы сақталады, сондықтан бетті жапқанда мәтін жоғалмайды. */
function drawTicket(s: SubjectId, t: string): TicketQ[] {
  const essays = shuffle(topicsOf(s, t)).flatMap((id) => topic(id).written.filter((w) => w.kind === 'essay').slice(0, t ? 3 : 1).map((w): TicketQ => ({ ...w, label: 'Жазбаша сұрақ' })));
  const more = shuffle(topicsOf(s, t).flatMap((id) => topic(id).oral.map((o): TicketQ => ({ ...o, label: 'Жазбаша сұрақ', followups: undefined }))));
  return [...essays, ...more].slice(0, 3);
}
const byId = (id: string): TicketQ | null => { const t = topic(id.split('-').slice(0, 2).join('-')); const x = t.written.find((w) => w.id === id) ?? t.oral.find((o) => o.id === id); return x ? { ...x, followups: undefined, label: 'Жазбаша сұрақ' } : null; };

type Mode = 'ticket' | 'terms' | 'fill' | 'case';
export function Written() {
  const { subject, drafts } = useStore(), [mode, setMode] = useState<Mode>('ticket'), [t, setT] = useState(''), [mins, setMins] = useState('30');
  const [run, setRun] = useState<{ k: 'ticket'; qs: TicketQ[] } | { k: 'terms'; list: TermT[] } | { k: 'fill'; list: WrittenT[] } | { k: 'case'; list: CaseT[] } | null>(null);
  const tid = t.startsWith(subject) ? t : '', end = () => setRun(null);
  if (run?.k === 'ticket') return <Ticket spoken={false} qs={run.qs} minutes={+mins} onEnd={() => { setDraft(`ticket:${subject}`, ''); end(); }} />;
  if (run) return <main className="session"><Runner run={run} onEnd={end} /></main>;
  const saved = (drafts[`ticket:${subject}`] ?? '').split(',').filter(Boolean).map(byId).filter((x) => x !== null);
  const all = topicsOf(subject, tid);
  const begin = () => {
    if (mode === 'ticket') { const qs = drawTicket(subject, tid); setDraft(`ticket:${subject}`, qs.map((q) => q.id).join(',')); setRun({ k: 'ticket', qs }); }
    else if (mode === 'terms') setRun({ k: 'terms', list: shuffle(all.flatMap((id) => topic(id).terms)).slice(0, 20) });
    else if (mode === 'fill') setRun({ k: 'fill', list: shuffle(all.flatMap((id) => topic(id).written.filter((w) => w.kind !== 'essay'))) });
    else setRun({ k: 'case', list: shuffle(all.flatMap((id) => topic(id).cases)) });
  };
  const count = mode === 'fill' ? all.reduce((n, id) => n + topic(id).written.filter((w) => w.kind !== 'essay').length, 0) : mode === 'case' ? all.reduce((n, id) => n + topic(id).cases.length, 0) : 1;
  return (
    <main>
      <Head title="Жазбаша" /><Tabs label="Түрі" value="written" onChange={(v) => go(v)} options={[['oral', 'Ауызша'], ['written', 'Жазбаша']]} /><SubjectPicker />
      <Tabs label="Түрі" value={mode} onChange={setMode} options={[['ticket', 'Билет'], ['terms', 'Термин'], ['fill', 'Кесте'], ['case', 'Есеп']]} />
      <TopicSelect subject={subject} value={tid} onChange={setT} />
      {mode === 'ticket' && <label className="field"><span>Уақыты (шартты)</span><select value={mins} onChange={(e) => setMins(e.target.value)}>{['15', '30', '45', '60'].map((m) => <option key={m} value={m}>{m} минут</option>)}</select></label>}
      <p className="note">{{ ticket: 'Үш сұраққа толық жауап жазасыз. Мәтін өзі сақталып тұрады.', terms: 'Анықтаманы оқып, терминді тересіз. Бір-екі әріп қатесі кешіріледі.', fill: 'Кестедегі немесе тізбектегі бос орынды толтырасыз.', case: 'Жағдайды оқып, сұрақтарға жауап жазасыз, сосын үлгі жауаппен салыстырасыз.' }[mode]}</p>
      {mode === 'ticket' && saved.length > 0 && <button className="ghost wide" onClick={() => setRun({ k: 'ticket', qs: saved })}>Басталған билетті жалғастыру</button>}
      {count ? <button className="primary huge" onClick={begin}>{mode === 'ticket' ? 'Билет тарту' : 'Бастау'}</button> : <p className="panel">Бұл тақырыпта мұндай тапсырма жоқ. Басқа тақырыпты таңдаңыз.</p>}
    </main>
  );
}
function Runner({ run, onEnd }: { run: { k: 'terms'; list: TermT[] } | { k: 'fill'; list: WrittenT[] } | { k: 'case'; list: CaseT[] }; onEnd: () => void }) {
  const [i, setI] = useState(0), next = () => { setI(i + 1); window.scrollTo(0, 0); };
  if (i >= run.list.length) return <div className="panel"><p className="big">Бітті</p><p>Өтілгені: {run.list.length}.</p><button className="primary wide" onClick={onEnd}>Жазбашаға қайту</button></div>;
  return <><div className="bar"><button className="ghost" onClick={onEnd}>Шығу</button><progress value={i} max={run.list.length} aria-label="Барысы" /><span>{i + 1}/{run.list.length}</span></div>
    {run.k === 'terms' ? <Dictation key={i} t={run.list[i]} onNext={next} /> : run.k === 'fill' ? <Fill key={i} w={run.list[i]} onNext={next} /> : <CaseTask key={i} c={run.list[i]} onNext={next} />}</>;
}
function Dictation({ t, onNext }: { t: TermT; onNext: () => void }) {
  const [v, set] = useState(''), [r, setR] = useState<ReturnType<typeof checkTerm> | null>(null);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (r) return onNext(); const x = checkTerm(v, [t.term, ...t.alt, ...(t.latin ? [t.latin] : [])]); setR(x); grade(t.id, x.ok ? 'knew' : 'forgot'); }}>
      <p className="meta">Терминді жазыңыз</p><h2 className="q">{t.def}</h2>
      <input className="line-in" aria-label="Термин" autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} value={v} readOnly={!!r} onChange={(e) => set(e.target.value)} />
      {r && <p className={r.ok ? 'good' : 'bad'} role="status">{r.ok ? (r.typo ? `Дұрыс, бірақ әріп қатесі бар. Дұрыс жазылуы: ${r.match}` : 'Дұрыс.') : `Дұрыс жауап: ${t.term}`}{t.latin && <i lang="la"> ({t.latin})</i>}</p>}
      <button className="primary wide">{r ? 'Келесі' : 'Тексеру'}</button>
    </form>
  );
}
const GAP = /^\{\{(.+)\}\}$/;
function Fill({ w, onNext }: { w: WrittenT; onNext: () => void }) {
  const cells = w.kind === 'chain' ? w.chain : w.rows.flat(), gaps = cells.filter((c) => GAP.test(c)).length;
  const [v, set] = useState<string[]>(() => Array(gaps).fill('')), [shown, show] = useState(false);
  const firsts = useMemo(() => cells.reduce<number[]>((a, c) => [...a, (a.at(-1) ?? 0) + (GAP.test(c) ? 1 : 0)], []), [cells]);
  const cell = (c: string, idx: number) => {
    const m = GAP.exec(c); if (!m) return c;
    const n = firsts[idx] - 1, alts = m[1].split('/').map((x) => x.trim());
    // Ұяшық жауабы сөз реті не жалғауы өзгерсе де қабылданады.
    const ok = checkTerm(v[n], alts).ok || autoCheck([{ t: '', kw: [alts] }], v[n])[0] === 'said';
    return <span className={`gap${shown ? (ok ? ' ok' : ' no') : ''}`}><input aria-label={`${n + 1}-бос орын`} value={v[n]} readOnly={shown} onChange={(e) => set(v.map((x, j) => (j === n ? e.target.value : x)))} />{shown && !ok && <small>{alts[0]}</small>}</span>;
  };
  const cols = w.rows[0]?.length ?? 1;
  return (
    <article><h2 className="q">{w.q}</h2>
      {w.kind === 'chain' ? <ol className="chain">{w.chain.map((c, i) => <li key={i}>{cell(c, i)}</li>)}</ol>
        : <div className="table"><table><thead><tr>{w.rows[0].map((c, j) => <th key={j}>{cell(c, j)}</th>)}</tr></thead><tbody>{w.rows.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{cell(c, (i + 1) * cols + j)}</td>)}</tr>)}</tbody></table></div>}
      {shown && w.model && <p className="pre">{w.model}</p>}{shown && <Sources ids={w.sources} verified={w.verified} />}
      <button className="primary wide" onClick={() => (shown ? onNext() : show(true))}>{shown ? 'Келесі' : 'Тексеру'}</button></article>
  );
}
function CaseTask({ c, onNext }: { c: CaseT; onNext: () => void }) {
  const [text, setText] = useState(() => c.qs.map((_, i) => getState().drafts[`${c.id}:${i}`] ?? '')), [ver, setVer] = useState<Verdict[] | null>(null);
  const keys: KeyT[] = c.qs.map((q) => ({ t: q.a, kw: q.kw }));
  return (
    <article><p className="meta">Жағдаяттық есеп</p><p className="scenario">{c.text}</p>
      {c.qs.map((q, i) => <section key={i} className="tq"><h3>{i + 1}. {q.q}</h3>
        {ver ? <>{text[i] && <p className="pre mine">{text[i]}</p>}<Keys keys={[keys[i]]} value={[ver[i]]} auto={false} onChange={(v) => setVer(ver.map((x, j) => (j === i ? v[0] : x)))} /></> : <AnswerBox label={`${i + 1}-сұраққа жауап`} rows={3} value={text[i]} onChange={(t) => { setText(text.map((x, j) => (j === i ? t : x))); setDraft(`${c.id}:${i}`, t); }} />}
      </section>)}
      {ver && <><p className="note">Автотексеру түйін сөзге қарап шамалайды. Келіспесеңіз, үлгі жауапты басып бағаны түзетіңіз.</p><Sources ids={c.sources} verified={c.verified} /></>}
      <button className="primary wide" onClick={() => { if (ver) { onNext(); return; } setVer(keys.map((k, i) => autoCheck([k], text[i])[0])); c.qs.forEach((_, i) => setDraft(`${c.id}:${i}`, '')); window.scrollTo(0, 0); }}>{ver ? 'Келесі' : 'Тексеру'}</button></article>
  );
}
