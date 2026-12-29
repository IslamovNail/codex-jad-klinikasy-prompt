/** Ауызша билет: студент айтады, ұстаз тыңдап жазады, қатесін тауып айтады, қатесімен жұмыс істетеді. */
import { useEffect, useRef, useState } from 'react';
import { PackArt, ToothArt } from '../components/BiletArt.tsx';
import { Head } from '../components/ui.tsx';
import { MARKS, mark5 } from '../lib/sheet.ts';
import { QAS } from '../lib/extra.ts';
import { SHORT } from '../lib/easy.ts';
import type { Verdict } from '../lib/check.ts';
import { best, claudePrompt, COMMON, enough, joinHeard, judge, klassLine, missing, pointKey, setName, QA, SHEET, ticketOf, readClaude, stepOf, stepsOf, TELL, type Result, type Task } from '../lib/say.ts';
import { safari } from '../lib/device.ts';
import { useKeep } from '../lib/resume.ts';
import { getState, grade } from '../lib/store.ts';
import { chime, hush, sound, talk, unlock } from '../lib/tutor.ts';
import { sampler } from '../talk/live.ts';
import { ear, hasEar } from '../talk/ear.ts';
import { Mic, micWays } from '../talk/mic.ts';
import { AskTeacher } from '../components/AskTeacher.tsx';
import { packed } from '../lib/voice.ts';
import { useAzu } from './useAzu.ts';

export const VSLOT = 'viva:biomat';
export interface VivaRun { title: string; tasks: Task[]; i: number; /** Ой бірінші айтқанда-ақ шықты ма. */ first: Record<string, boolean>; /** Алдымен түсіндіріп, сосын сұрайды. */ learn?: boolean }
type Phase = 'intro' | 'teach' | 'ask' | 'hear' | 'check' | 'tell';
interface Checked extends Result { said: string; by: 'claude' | 'local'; /** Негізгісі айтылды. */ pass?: boolean }
const WORD: Record<Verdict, [string, string]> = { said: ['✓', 'айтылды'], partial: ['~', 'жартылай'], missing: ['✗', 'айтылмады'] }, MAX = 3;
const STOPWORD = /(^|\s)(айтып болдым|болдым|бітті|болды)[.!]?$/i;

export function Viva({ from, onEnd, onBook }: { from: VivaRun; onEnd: (keep: boolean) => void; onBook: (t: Task[]) => void }) {
  const [r, setR] = useState(from), [phase, setPhase] = useState<Phase>('intro'), [text, setText] = useState(''), [part, setPart] = useState(''), [res, setRes] = useState<Checked | null>(null), [tries, setTries] = useState(0), [mic, setMic] = useState(false), [live, setLive] = useState(false), [err, setErr] = useState(''), [pct, setPct] = useState(ear.percent), [snd, setSnd] = useState(sound.on);
  const azu = useAzu(), micRef = useRef<Mic | null>(null), lines = useRef<string[]>([]), partRef = useRef(''), job = useRef(0), [dev, setDev] = useState(false), way = dev ? 'device' : micWays(false), box = useRef<HTMLTextAreaElement>(null), blocked = useRef(false), checkRef = useRef<() => void>(() => {});
  const task = r.tasks[r.i] as Task | undefined, step = task && stepOf(task), b = task && ticketOf(task.n);
  useKeep(VSLOT, () => (phase !== 'intro' && r.i < r.tasks.length ? { title: `Ауызша: ${r.title}`, note: `${r.i + 1}/${r.tasks.length} сұрақ`, path: 'bilet', data: r } : null), [r, phase]);
  useEffect(() => { ear.exam = true; ear.focus([]); return () => { ear.exam = false; }; }, []);
  useEffect(() => () => { job.current++; micRef.current?.close(); }, []);

  const heard = (t: string) => { lines.current = joinHeard(lines.current, t); const all = lines.current.join(' '), end = STOPWORD.exec(all); partRef.current = ''; setPart(''); if (end && t.trim().split(/\s+/).length <= 3) { lines.current = [all.slice(0, end.index).trim()].filter(Boolean); setText(lines.current.join(' ')); checkRef.current(); return; } setText(all); };
  const listen = () => {
    if (!way || micRef.current?.on) return; setErr(''); ear.exam = true; ear.onPercent = () => setPct(ear.percent);
    const m = micRef.current = new Mic(way, { ready: () => setLive(true), state: (on) => { setMic(on); if (!on) setLive(false); }, start: () => { }, level: () => { }, echo: () => { partRef.current = ''; setPart(''); }, teacher: azu.speaking, partial: (t) => { partRef.current = t; setPart(t); }, final: heard,
      error: (t) => { blocked.current = true; if (way === 'browser' && hasEar() && !/рұқсат/.test(t)) { setDev(true); ear.start(); setErr(`${t.split('.')[0]}. Енді телефонның өз құлағын қостым, микрофонды қайта басыңыз`); return; } setErr(packed ? t : t.split('.')[0]); } }); void m.open();
  };
  const clear = () => { lines.current = []; partRef.current = ''; setText(''); setPart(''); };
  const ready = () => { setPhase('hear'); azu.act('listen', 'listen'); if (!blocked.current && (way === 'device' || !safari())) listen(); };
  const ask = (t: Task) => { job.current++; clear(); setRes(null); setTries(0); setPhase('ask'); window.scrollTo(0, 0); azu.say([stepOf(t).ask], { act: 'explain1', then: 'listen', done: ready }); };
  const explain = (t: Task, then?: () => void) => { const e = stepOf(t).easy; if (e) azu.say([e[0], SHORT, e[1]], { act: 'explain2', then: 'explain3', shown: e[0], done: then }); };
  const begin = (t: Task, learn = r.learn) => { if (!learn || !stepOf(t).easy) { ask(t); return; } job.current++; clear(); setRes(null); setTries(0); setPhase('teach'); window.scrollTo(0, 0); explain(t); };
  const toggle = () => { unlock(); if (mic) { micRef.current?.close(); if (partRef.current) heard(partRef.current); return; } azu.stop(); blocked.current = false; setPhase('hear'); azu.act('listen', 'listen'); listen(); };

  const check = async () => {
    if (!task || !step || phase === 'check' || phase === 'tell') return; micRef.current?.close(); azu.stop(); if (partRef.current) lines.current = joinHeard(lines.current, partRef.current); partRef.current = ''; setPart('');
    const said = lines.current.join(' ').trim(), n = ++job.current; setText(said); if (!said) { azu.say([TELL.none], { act: 'wake', then: 'listen', done: ready }); return; }
    setPhase('check'); azu.act('think', 'think'); let out: Checked = { ...judge(task, said), said, by: 'local' };
    const sample = await Promise.race([sampler(), new Promise<null>((ok) => setTimeout(() => ok(null), 2500))]); if (n !== job.current) return;
    if (sample) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 14_000); try { const a = await sample([{ role: 'user', content: claudePrompt(step, said) }], { signal: stop.signal, cache: false, modelTier: 'default' }), c = readClaude(step, a.text); if (c) out = { ...c, said, by: 'claude' }; } catch { /* желі не рұқсат жоқ: құрылғыдағы салыстыру қалады */ } clearTimeout(t); if (n !== job.current) return; }
    if (res) out = { ...out, marks: best(res.marks, out.marks) };
    out.pass = enough(step, said, out);
    // Қате дәптері: бірінші реттен шықпаған ой жазылады, келесі жолы бірден айтылса, өшеді.
    if (!tries) { const first = { ...r.first }; for (const p of step.points) { const k = pointKey(task.n, p.id), ok = (out.pass || out.marks[p.id] === 'said') && !out.wrong.some((w) => w.id === p.id); first[k] = ok; if (!ok) grade(k, 'forgot'); else if (getState().recs[k]) grade(k, 'knew'); } setR({ ...r, first }); }
    setRes(out); setTries(tries + 1); setPhase('tell'); tell(out);
  };
  checkRef.current = () => void check();
  const tell = (o: Checked) => {
    if (!step || !task) return; const miss = missing(step, o), bad = o.wrong, parts: string[] = [];
    if (!miss.length && !bad.length) { chime(); azu.say([TELL.all], { act: 'praise', then: 'idle' }); return; }
    if (o.pass) { chime(); azu.say([TELL.pass], { act: 'clap', then: 'idle' }); return; }
    if (miss.length < step.points.length) parts.push(TELL.half);
    if (bad.length) { parts.push(/\d/.test(bad[0].said) && !/класс/.test(bad[0].said) ? TELL.number : TELL.wrong); for (const w of bad.slice(0, 2)) { if (w.id === 'klass-0' && b) parts.push(klassLine(b.klass)); const p = step.points.find((x) => x.id === w.id); if (p) parts.push(p.t); } }
    const rest = miss.filter((p) => !parts.includes(p.t)); if (rest.length) { parts.push(TELL.miss, ...rest.slice(0, 3).map((p) => p.t)); if (rest.length > 3) parts.push(TELL.more); }
    azu.say(parts, { act: bad.length ? 'wag' : 'explain2', then: 'explain3', shown: bad.length ? `${TELL.wrong} ${bad.map((w) => `«${w.said}» емес. ${w.right}`).join(' ')}` : `${TELL.miss} ${rest.map((p) => p.t).join(' ')}` });
  };
  const again = () => { clear(); setPhase('ask'); azu.say([TELL.again], { act: 'soften', then: 'listen', done: ready }); };
  const next = () => { azu.stop(); job.current++; const i = r.i + 1; setR({ ...r, i }); if (i < r.tasks.length) { begin(r.tasks[i]); return; } finish(); };
  const finish = () => {
    // Бүтін билет сұралса, тізімдегі белгісі де жаңарады
    for (const n of new Set(r.tasks.map((t) => t.n))) { const all = n === COMMON || n > 99 ? [] : stepsOf(n).flatMap((s) => s.points.map((p) => pointKey(n, p.id))); if (all.length && all.every((k) => k in r.first)) grade(`biomat-bilet-${n}`, all.filter((k) => r.first[k]).length / all.length >= .7 ? 'knew' : 'forgot'); }
    setRes(null); azu.say([TELL.end], { act: 'bye', then: 'idle' });
  };
  const own = (id: string) => { if (!res || !task) return; const k = pointKey(task.n, id); setRes({ ...res, marks: { ...res.marks, [id]: 'said' }, wrong: res.wrong.filter((w) => w.id !== id) }); if (tries === 1) { grade(k, 'knew'); setR({ ...r, first: { ...r.first, [k]: true } }); } };

  const leave = (keep: boolean) => { micRef.current?.close(); azu.stop(); onEnd(keep); };
  const total = Object.keys(r.first).length, good = Object.values(r.first).filter(Boolean).length, over = !task, left = r.tasks.flatMap((t) => { const only = stepOf(t).points.filter((p) => r.first[pointKey(t.n, p.id)] === false).map((p) => p.id); return only.length ? [{ n: t.n, step: t.step, only }] : []; });
  // емтихан парағы: 19 критерий сұралады, 20-сы (еркін меңгеру) – солардың орташасы
  const sheetN = r.tasks.length > 10 && r.tasks[0].n > SHEET ? r.tasks[0].n : 0, marks = over && sheetN ? r.tasks.map((t) => { const s = stepOf(t), k = s.points.map((p) => r.first[pointKey(t.n, p.id)]); return { crit: s.crit ?? s.title, m: mark5(k.filter(Boolean).length / k.length) }; }) : null, paper = marks && [...marks, { crit: 'Материалды еркін меңгерген, сенімді', m: Math.round(marks.reduce((a, x) => a + x.m, 0) / marks.length) }].map((x) => ({ ...x, m: x.m === 1 ? 2 : x.m })), sum = paper?.reduce((a, x) => a + x.m, 0) ?? 0;
  const miss = step && res ? missing(step, res) : [];
  return (
    <main className="tutor oral">
      <Head title={r.title}><button className="ghost snd" aria-pressed={snd} onClick={() => { sound.set(!snd); setSnd(!snd); }}>{snd ? 'Дыбыс қосулы' : 'Дыбысты қосу'}</button><button className="ghost snd" onClick={() => leave(!over && phase !== 'intro')}>Шығу</button></Head>
      <section className="board" aria-label="Тақта">{over ? <><small>Нәтиже</small><h2>{paper ? `${sum} / 100 балл` : `${good} / ${total} ой бірінші реттен айтылды`}</h2><p>{left.length ? `Қате дәптеріне ${total - good} ой жазылды.` : 'Қате жоқ.'}</p></> : <><small>{r.i + 1}/{r.tasks.length}{r.title === 'Қателермен жұмыс' ? `, ${setName(task.n)}` : ''}, {step!.title}</small><h2>{phase === 'teach' ? step!.title : step!.ask}</h2>{step!.crit && <p>Критерий: {step!.crit}. 5 балл</p>}{task.only && <p>Осы жолы тек {step!.points.length} ой керек.</p>}</>}</section>
      <div className="stage">
        {azu.ready === 'flat' ? <img src={`${import.meta.env.BASE_URL}models/azu.webp`} alt="Азу ұстаз" style={{ objectPosition: 'right' }} /> : <canvas ref={azu.cv} aria-label="Азу ұстаз" />}
        {azu.ready === 'load' && <div className="v3-load" role="status"><b>{azu.pct}%</b><progress max={100} value={azu.pct} /><span>Ұстаз келе жатыр</span></div>}
        {b && step?.pic && azu.ready !== 'load' && <div className="screen">{step.pic === 'tooth' ? <ToothArt n={b.n} /> : <PackArt id={b.mat} />}</div>}
      </div>
      <div className={step && azu.bubble === step.ask ? 'bubble sr' : 'bubble'} aria-live="polite">{azu.bubble || 'Мен сұраймын, сен дауыстап айтасың. Айтқаныңды жазып отырамын, соңында қатеңді айтамын.'}</div>
      <div>
        {phase === 'intro' && !over && <><button className="primary wide" onClick={() => { unlock(); if (way === 'device') ear.start(); sound.set(true); setSnd(true); begin(r.tasks[r.i]); }}>{r.i ? 'Жалғастыру' : r.learn ? 'Дайынмын, түсіндір' : 'Дайынмын, сұра'}</button><p className="note">{way ? `Браузер микрофонға рұқсат сұрайды, рұқсат беріңіз. ${way === 'device' ? 'Дауысыңыз телефонның өз ішінде танылады, ешқайда жіберілмейді. Бірінші рет қазақша модель жүктеледі, шамамен 60 МБ.' : 'Дауысты мәтінге браузердің өз қызметі айналдырады, қолданба дауысты сақтамайды.'}` : 'Бұл жерде микрофон жоқ. Chrome браузерінде ашсаңыз, дауыспен айтасыз. Мұнда жауапты жазып не пернетақтаның микрофонымен айтып беруге болады.'}</p></>}
        {phase === 'teach' && step?.easy && <><div className="mnemo"><b>Қысқа жауап</b><span>{step.easy[1]}</span></div><button className="primary wide" onClick={() => ask(task!)}>Түсіндім, енді сұра</button><div className="row"><button className="ghost" onClick={() => explain(task!)}>Қайта түсіндір</button><button className="ghost" onClick={next}>Өткізіп жібер</button></div></>}
        {!over && (phase === 'ask' || phase === 'hear') && <>
          <div className="talkrow">{way && <button className={mic ? 'mic on' : 'mic'} aria-pressed={mic} aria-label={mic ? 'Микрофонды өшіру' : 'Микрофонды қосу'} onClick={toggle}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>}<p role="status">{mic ? (live ? 'Тыңдап тұрмын, айта бер. Біткенде «болдым» де.' : way === 'device' && ear.state === 'load' ? `Құлағым жүктеліп жатыр: ${pct}%. Бірінші рет қана, шамамен 60 МБ, Wi-Fi болса, жақсы. Күте тұр не жауабыңды жазып бер.` : 'Микрофон қосылып жатыр') : phase === 'ask' ? 'Сұрақты тыңда' : way ? 'Микрофонды басып айт' : 'Жауабыңды жаз'}</p></div>
          {res && miss.length > 0 && <p className="note">Қалған ой: {miss.length}. Қалғанын ғана айтсаң болады.</p>}
          {err && packed && <p className="warn">{err}</p>}
          {err && !packed && <p className="warn">{err}. Жауапты төменге жазыңыз не пернетақтаның микрофонымен айтыңыз. iPhone-да мекенжай жолының сол жағындағы белгіні басып, «Микрофон» → «Рұқсат ету» дегенді таңдаңыз. Claude қосымшасында микрофон ашылмаса, <a href="https://islamovnail.github.io/codex-jad-klinikasy-prompt/#/bilet" target="_blank" rel="noreferrer">сайтты Chrome-да ашыңыз</a>.</p>}
          <textarea ref={box} aria-label="Айтқаныңыз" placeholder="Айтқаныңыз осында жазылып отырады. Қате танылса, түзете аласыз." value={`${text}${part ? `${text ? ' ' : ''}${part}` : ''}`} onChange={(e) => { lines.current = [e.target.value]; partRef.current = ''; setPart(''); setText(e.target.value); if (phase === 'ask') { azu.stop(); setPhase('hear'); } }} />
          <button className="primary wide" onClick={() => void check()}>Айтып болдым, тексер</button><div className="row"><button className="ghost" onClick={() => { micRef.current?.close(); lines.current = ['Білмеймін']; void check(); }}>Білмеймін</button><button className="ghost" onClick={() => { micRef.current?.close(); azu.say([step!.ask], { act: 'explain1', then: 'listen', done: ready }); }}>Сұрақты қайтала</button></div>
        </>}
        {phase === 'check' && !over && <p role="status">Жауабыңды тексеріп жатырмын…</p>}
        {phase === 'tell' && res && step && <>
          {res.wrong.length > 0 && <><h2>Қатең</h2>{res.wrong.map((w, i) => <p className="bad" key={i}>Сен айттың: <s>{w.said}</s><b>Дұрысы: {w.right}</b></p>)}</>}
          <h2>{!miss.length ? 'Бәрі айтылды' : res.pass ? 'Негізгісі айтылды' : `Айтылмағаны: ${miss.length}`}</h2>
          {res.pass && miss.length > 0 && <p className="note">Осының өзі жетеді. Толық балл алғыңыз келсе, белгісі жоғын да қосыңыз.</p>}
          <ul className="marks">{step.points.map((p) => { const v = res.marks[p.id]; return <li key={p.id} className={v}><i aria-hidden="true">{WORD[v][0]}</i><span>{p.t}<span className="sr"> – {WORD[v][1]}</span></span>{v !== 'said' && <button className="ghost" onClick={() => own(p.id)}>Айттым</button>}</li>; })}</ul>
          {task.n === QA && QAS[Number(step.id.slice(2))].note && <p className="warn">{QAS[Number(step.id.slice(2))].note}</p>}
          {step.easy && (miss.length > 0 || res.wrong.length > 0) && <><button className="ghost wide" onClick={() => explain(task!)}>Түсінбедім, оңай түсіндір</button><div className="mnemo"><b>Қысқа жауап</b><span>{step.easy[1]}</span></div></>}
          {!res.pass && (miss.length > 0 || res.wrong.length > 0) && tries < MAX && <button className="primary wide" onClick={again}>Қатемді түзетіп, қайта айтамын</button>}<button className={!res.pass && (miss.length || res.wrong.length) && tries < MAX ? 'ghost wide' : 'primary wide'} onClick={next}>{r.i + 1 < r.tasks.length ? 'Келесі сұрақ' : 'Аяқтау'}</button>
          <blockquote className="heard"><small>Айтқаның:</small><br />{res.said}</blockquote><p className="note">{res.by === 'claude' ? 'Жауабыңды Claude тексерді.' : 'Жауап түйін сөздер мен сандар бойынша салыстырылды. Дұрыс айтсаң да танылмаса, «Айттым» дегенді бас.'}</p>
        </>}
        {!over && phase !== 'intro' && phase !== 'check' && <AskTeacher key={`${task.n}${task.step}`} context={`${setName(task.n)}, ${step!.title}. Сұрақ: ${step!.ask}\nДұрыс жауабы: ${step!.points.map((p) => p.t).join(' ')}${step!.easy ? `\nОңай түсіндірмесі: ${step!.easy.join(' ')}` : ''}${res ? `\nОқушының жауабы: ${res.said.slice(0, 600)}` : ''}`} onOpen={() => { job.current++; micRef.current?.close(); azu.stop(); if (phase === 'ask') setPhase('hear'); azu.act('listen', 'listen'); }} onThink={() => azu.act('think', 'think')} onVoice={azu.live} />}
        {over && paper && <div className="table"><table><thead><tr><th>Критерий</th><th>Балл</th></tr></thead><tbody>{paper.map((x, i) => <tr key={i}><td>{x.crit}</td><td><b>{x.m}</b> {MARKS[x.m]}</td></tr>)}</tbody></table></div>}
        {over && <>{left.length > 0 && <button className="primary wide" onClick={() => { azu.stop(); onBook(left); }}>Қателеріммен қазір жұмыс істеймін</button>}<button className={left.length ? 'ghost wide' : 'primary wide'} onClick={() => leave(false)}>Билеттерге қайту</button>{left.length > 0 && <ul className="marks">{left.flatMap((t) => stepOf(t).points.map((p) => <li key={`${t.n}${p.id}`} className="missing"><i aria-hidden="true">✗</i><span>{p.t}</span></li>))}</ul>}</>}
      </div>
    </main>
  );
}

/** Билеттің толық жауабын ұстаз дауыстап оқиды, айтылып жатқан жолы боялады. */
export function Listen({ n, onEnd, onSay }: { n: number; onEnd: () => void; onSay: () => void }) {
  const steps = stepsOf(n), flat = steps.flatMap((s) => [s.ask, ...s.points.map((p) => p.t)]), b = ticketOf(n), [at, setAt] = useState(0), [on, setOn] = useState(false), [fail, setFail] = useState(false), refs = useRef<(HTMLElement | null)[]>([]), run = useRef(0);
  const play = (from: number) => { const k = ++run.current; let i = from; hush(); setOn(true); setFail(false); setAt(from); const bad = () => { if (k !== run.current) return; setOn(false); setFail(true); }; if (!talk(flat.slice(from), () => { if (k !== run.current) return; setAt(i); refs.current[i]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); i++; }, () => { if (k === run.current) { setOn(false); setAt(0); } }, bad)) bad(); };
  const stop = () => { run.current++; hush(); setOn(false); };
  useEffect(() => { play(0); return () => { run.current++; hush(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  let i = -1; const row = (t: string, big?: boolean) => { const k = ++i; return <li key={k}><button ref={(e) => { refs.current[k] = e; }} className={at === k && on ? 'now' : ''} aria-current={at === k && on ? 'true' : undefined} onClick={() => play(k)}>{big ? <b>{t}</b> : t}</button></li>; };
  return <main><Head title={`${setName(n)}: тыңдап жаттау`} /><div className="listenbar row"><button className="primary" onClick={() => (on ? stop() : play(at))}>{on ? 'Тоқтату' : 'Оқы'}</button><button className="ghost" onClick={() => { stop(); onEnd(); }}>Артқа</button></div>{fail && <p className="warn">Дыбыс ойналмады. Дыбыс қосулы екенін тексеріп, «Оқы» батырмасын басыңыз.</p>}<p className="note">Бірге ілесіп айтыңыз. Жолды басса, сол жерден оқиды.</p>{steps.map((s) => <section key={s.id}>{b && (s.id === 'klass' ? <ToothArt n={b.n} /> : s.id === 'group' ? <PackArt id={b.mat} /> : null)}<ul className="readout">{row(s.ask, true)}{s.points.map((p) => row(p.t))}</ul></section>)}<button className="primary wide" onClick={() => { stop(); onSay(); }}>Енді өзім айтып беремін</button></main>;
}
