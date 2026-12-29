import { useCallback, useEffect, useRef, useState } from 'react';
import { Head, Sources } from '../components/ui.tsx';
import { Rack, RingTable } from '../components/Rack.tsx';
import { rings } from '../lib/burs.ts';
import { freshFirst, markSeen } from '../lib/fresh.ts';
import { lessons, type Ask, type Lesson, type Scene, type Ticket } from '../lib/lesson.ts';
import { shuffle } from '../lib/srs.ts';
import { TICKET, voiceKey } from '../lib/voice.ts';
import { drop, peek, useKeep } from '../lib/resume.ts';
import { go } from '../lib/router.ts';
import { chime, hush, knock, newRun, phrase, react, SILENCE, sound, talk, unlock, type Run } from '../lib/tutor.ts';
import type { Action } from '../three/azu.ts';
import type { Stage } from '../three/stage.ts';
import { Teacher } from './Teacher.tsx';
import { calm, canWebGL } from '../lib/device.ts';

export function Tutor({ path }: { path: string[] }) {
  const l = lessons.find((x) => x.id === path[0]); if (l) return <LessonView key={l.id} l={l} />;
  return (
    <main className="teacher"><h1 className="sr-only">Мұғалім</h1><Teacher question={path[0] === 'ask' ? path.slice(1).join('/') : undefined} />
      <h2>Дайын сабақтар</h2>
      <div className="lessons">{lessons.map((l) => <button key={l.id} className="tutor-card" onClick={() => { unlock(); go(`tutor/${l.id}`); }}><b>{l.title}</b><small>{l.steps.length} қадам, соңында ауызша билет. Шамамен 10 минут. Сұрақтар әр жолы басқа.</small><span className="primary">Сабақты бастау</span></button>)}</div>
      <p className="note">Әзірге екі толық сабақ дайын. Қалған тақырыптарды тест пен ауызша бөлімнен қайталаңыз.</p>
    </main>
  );
}
type Phase = 'intro' | 'teach' | 'ask' | 'after' | 'ticket' | 'score';
const EXPLAIN: Action[] = ['explain1', 'explain2', 'explain3', 'explain4'];
/** Бір сессияның сұрақтары: әр қадамнан ең бұрын сұралғаны (не сұралмағаны), нұсқалары араласқан. */
interface Dealt { a: Ask; order: number[] }
const askId = (x: { q: string }) => `t-${voiceKey(x.q)}`;
const dealAsk = (list: Ask[]): Dealt => { const a = freshFirst(list, askId)[0]; return { a, order: a.kind === 'choice' ? shuffle(a.options.map((_, i) => i)) : a.kind === 'tap' ? [] : shuffle(rings.map((_, i) => i)) }; };
const deal = (l: Lesson): { asks: Dealt[]; ticket: Ticket } => ({ asks: l.steps.map((s) => dealAsk(s.asks)), ticket: freshFirst(l.tickets, askId)[0] });
interface Kept { i: number; run: Run; missed: number[]; round: ReturnType<typeof deal>; ticket: boolean }
function LessonView({ l }: { l: Lesson }) {
  const slot = `lesson:${l.id}`, [kept] = useState(() => { const k = peek<Kept>(slot); return k && k.i < l.steps.length && k.round?.asks?.length === l.steps.length ? k : null; });
  const [round, setRound] = useState(() => kept?.round ?? deal(l)), ticket = round.ticket;
  const cv = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), box = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0), [ready, setReady] = useState<'load' | 'ok' | 'flat'>(() => (canWebGL() ? 'load' : 'flat')), [phase, setPhase] = useState<Phase>('intro'), [i, setI] = useState(0), [line, setLine] = useState(0), [bubble, setBubble] = useState(''), [stuck, setStuck] = useState(0), [run, setRun] = useState<Run>(newRun), [pick, setPick] = useState<number | null>(null), [okd, setOkd] = useState<boolean | null>(null), [easy, setEasy] = useState(false), [snd, setSnd] = useState(sound.on), [marks, setMarks] = useState<boolean[]>(() => ticket.keys.map(() => false)), [openKeys, setOpenKeys] = useState(false), [missed, setMissed] = useState<number[]>([]), [seq6, setSeq6] = useState<string[]>([]), [info, setInfo] = useState('');
  const step = l.steps[i], { a, order } = round.asks[i], t0 = useRef(0), timer = useRef(0), idle = useRef(0), woke = useRef(false), seq = useRef(0), last = useRef<{ list: string[]; done?: () => void }>({ list: [] }), phaseRef = useRef(phase); phaseRef.current = phase;

  useKeep(slot, () => (phase === 'intro' || phase === 'score' ? null : { title: l.title, note: phase === 'ticket' ? 'Сабақ, ауызша билет' : `Сабақ, ${i + 1}/${l.steps.length} қадам`, path: `tutor/${l.id}`, data: { i, run, missed, round, ticket: phase === 'ticket' } satisfies Kept }), [phase, i, run, missed, round]);
  useEffect(() => { if (phase === 'score') drop(slot); }, [phase, slot]);

  /** Сөйлеу: дауыс болса дауыспен, болмаса мәтін мен ерін қимылы. */
  const say = useCallback((parts: string | string[], act?: Action, then: Action = 'idle', done?: () => void) => {
    const n = ++seq.current, list = typeof parts === 'string' ? [parts] : parts, text = list.join(' '); setBubble(text); last.current = { list, done }; clearTimeout(timer.current); const s = stage.current, fin = () => { if (n !== seq.current) return; s?.azu.hush(); last.current.done = undefined; done?.(); };
    const mute = () => { if (n !== seq.current) return; const ms = Math.max(1700, text.length * 62); s?.azu.speak(text, ms / 1000 - .35); timer.current = window.setTimeout(fin, ms); };
    if (act) s?.azu.play(act, then); hush(); if (!talk(list, (p) => { if (n === seq.current) s?.azu.voice(p); }, fin, mute)) mute();
  }, []);
  const show = useCallback((s: Scene, p?: string) => stage.current?.show(s, p), []);

  useEffect(() => {
    if (ready !== 'load' || !cv.current) return; let live = true; const t = setTimeout(async () => {
      const { Stage } = await import('../three/stage.ts'); if (!live || !cv.current) return; let s: Stage; try { s = new Stage(cv.current); } catch { setReady('flat'); return; } stage.current = s; (window as unknown as { __stage?: Stage }).__stage = s;
      s.onImpact = (k) => { knock(k); if (k === 'table' || k === 'glass') { try { navigator.vibrate?.(k === 'glass' ? [40, 30, 40] : 60); } catch { /* діріл жоқ */ } if (k === 'glass' && !calm()) { const b = box.current; b?.classList.remove('hit'); void b?.offsetWidth; b?.classList.add('hit'); } } };
      try { await s.load((p) => live && setPct(Math.round(p * 100))); if (live && s.black()) { setReady('flat'); s.dispose(); stage.current = null; } else if (live) { s.show({ cam: [.35, .6, -1], state: 'sau' }); setReady('ok'); say(phrase('hi'), 'hi'); } } catch (e) { console.error(e); if (live) setReady('flat'); }
    }, 0);
    return () => { live = false; clearTimeout(t); clearTimeout(timer.current); clearTimeout(idle.current); hush(); stage.current?.dispose(); stage.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Қадамды түсіндіру: сөйлем сайын қимыл ауысады. */
  const teach = useCallback((k: number) => {
    const s = l.steps[k]; setI(k); setPhase('teach'); setLine(0); setStuck(0); setPick(null); setOkd(null); setEasy(false); setInfo(''); woke.current = false; show(s.scene, s.point);
    const go_ = (n: number) => { setLine(n + 1); const act: Action = n === 0 ? 'board' : s.point && n === 2 ? 'model' : EXPLAIN[(k + n) % 4]; say(s.say[n], act, 'idle', () => { if (phaseRef.current !== 'teach') return; if (n + 1 < s.say.length) go_(n + 1); else stage.current?.azu.play('listen'); }); }; go_(0);
  }, [l, say, show]);
  const ask = () => { setPhase('ask'); phaseRef.current = 'ask'; t0.current = Date.now(); setPick(null); setOkd(null); setSeq6([]); setInfo(''); markSeen([askId(a)]); show({ ...step.scene, highlight: undefined, cut: a.kind === 'tap' ? undefined : step.scene.cut, drill: a.kind === 'tap' ? false : step.scene.drill }); say(a.q, 'think', 'listen', () => stage.current?.azu.play('listen')); };
  const confused = () => { const n = stuck + 1; setStuck(n); setPhase('teach'); phaseRef.current = 'after'; if (n % 2) { say([phrase('again'), step.example], 'soften', 'idle', () => stage.current?.azu.play('listen')); } else { show(step.apart, step.apart.highlight ?? step.point); say([phrase('apart'), step.apartSay], 'turn', step.point || step.apart.highlight ? 'model' : 'explain1', () => stage.current?.azu.play('listen')); } };
  const judge = useCallback((ok: boolean, why: string) => {
    clearTimeout(idle.current); const [m, r] = react(run, ok, (Date.now() - t0.current) / 1000); setRun(r); setOkd(ok); setEasy(false); const A = stage.current?.azu;
    if (ok) { chime(); phaseRef.current = 'after'; setPhase('after'); say([phrase(m), why], m === 'streak' ? 'surprise' : m === 'slow' ? 'meh' : r.right % 2 ? 'praise' : 'clap'); return; }
    setMissed((x) => (x.includes(i) ? x : [...x, i]));
    if (m === 'err1') say([phrase(m), why], 'table', 'wag'); else if (m === 'err2') { setEasy(true); say([phrase(m), a.easy], 'glass', 'explain2'); }
    else say(phrase(m), 'table', 'scold', () => { phaseRef.current = 'after'; show(step.apart, step.apart.highlight ?? step.point); say([phrase('soften'), step.apartSay], 'soften', 'model', () => { setPhase('teach'); setPick(null); setOkd(null); setRound((r) => ({ ...r, asks: r.asks.map((x, n) => (n === i ? dealAsk(step.asks) : x)) })); A?.play('listen'); }); });
  }, [run, i, step, a, say, show]);
  // модельдегі нүктені түрту
  useEffect(() => { const s = stage.current; if (!s || ready !== 'ok') return; s.v.onTap = (hit, turn) => { if (turn?.name === 'azu' || phaseRef.current !== 'ask' || a.kind !== 'tap' || !hit) return; const ok = s.hits(hit, a.label); judge(ok, ok ? a.ok : a.no); }; }, [judge, a, ready]);
  // 45 секунд үнсіздік: бір рет қана оятады
  useEffect(() => { clearTimeout(idle.current); if (ready !== 'ok' || woke.current || (phase !== 'ask' && phase !== 'teach')) return; idle.current = window.setTimeout(() => { woke.current = true; say(phrase('idle'), 'wake', 'listen'); }, SILENCE * 1000); return () => clearTimeout(idle.current); }, [phase, bubble, ready, pick, say]);

  /** Тақтадағы борды түрту: сұрақта – жауап, басқа кезде – сол бор туралы айтып береді. */
  const tapRing = (id: string) => {
    unlock(); const r = rings.find((x) => x.id === id)!;
    if (phase !== 'ask') { const rest = last.current.done; setInfo(id); say(r.about, undefined, 'idle', rest && (() => { setInfo(''); rest(); })); return; }
    if (a.kind === 'ring') { judge(id === a.label, id === a.label ? a.ok : a.no); return; }
    if (a.kind !== 'order' || seq6.includes(id)) return; const want = a.label === 'down' ? rings : [...rings].reverse(), n = seq6.length;
    if (want[n].id !== id) { setSeq6([]); judge(false, a.no); return; } setSeq6([...seq6, id]); if (n + 1 === rings.length) judge(true, a.ok);
  };
  const exam = () => { setPhase('ticket'); phaseRef.current = 'ticket'; show({ cam: [.35, .8, -.8], state: 'prep' }); markSeen([askId(ticket)]); say([TICKET, ticket.q], 'explain2', 'listen'); }, next = () => { if (i + 1 < l.steps.length) teach(i + 1); else exam(); };
  const goOn = () => { if (!kept) return; unlock(); setRun(kept.run); setMissed(kept.missed); setI(kept.i); if (kept.ticket) exam(); else teach(kept.i); };
  const finish = () => { setPhase('score'); phaseRef.current = 'score'; const k = marks.filter(Boolean).length / marks.length; say(phrase('end'), k > .6 ? 'praise' : 'bye', 'bye'); };
  const shown = rings.find((r) => r.id === info);
  const kk = marks.filter(Boolean).length, score = Math.round((run.total ? run.right / run.total : 0) * 60 + (kk / marks.length) * 40);
  return (
    <main className={l.steps[0].rack ? 'tutor has-rack' : 'tutor'}>
      <Head title={l.title} back="tutor"><button className="ghost snd" aria-pressed={snd} onClick={() => { sound.set(!snd); setSnd(!snd); }}>{snd ? 'Дыбыс қосулы' : 'Дыбысты қосу'}</button></Head>
      <section className="board" aria-label="Тақта">
        {phase === 'intro' ? <><h2>{l.title}</h2><ol>{l.steps.map((s) => <li key={s.title}>{s.title}</li>)}</ol></> : phase === 'ask' || (phase === 'after' && okd === false) ? <><small>{i + 1}-сұрақ</small><h2>{a.q}</h2>{(a.kind === 'ring' || a.kind === 'order') && <Rack ids={order.map((n) => rings[n].id)} done={seq6} plain onTap={tapRing} />}</> : phase === 'ticket' ? <><small>Ауызша билет</small><h2>{ticket.q}</h2></> : phase === 'score' ? <><small>Нәтиже</small><h2>{score} балл</h2><p>Сұрақ: {run.right}/{run.total}. Билет: {kk}/{marks.length}.</p></> : <><small>{i + 1}/{l.steps.length}</small><h2>{step.title}</h2><ul>{step.board.map((b, n) => <li key={b} className={n < line || phase === 'after' ? 'in' : ''}>{b}</li>)}</ul>{step.rack && <><Rack ids={rings.map((r) => r.id)} lit={info ? [info] : phase === 'after' ? undefined : step.rack[Math.max(0, line - 1)]} onTap={tapRing} />{shown && <p className="cap">{shown.name}: {shown.grit.toLowerCase()}, ISO {shown.iso}, {shown.um} мкм. {shown.use}.</p>}</>}</>}
      </section>
      <div className="stage" ref={box}>
        {ready === 'flat' ? <img src={`${import.meta.env.BASE_URL}models/azu.webp`} alt="Азу ұстаз. Бұл құрылғыда 3D ашылмады." /> : <canvas ref={cv} aria-label="Азу ұстаз бен азу тістің 3D моделі. Тісті саусақпен айналдырыңыз." />}
        {ready === 'load' && <div className="v3-load" role="status"><b>{pct}%</b><progress max={100} value={pct} /><span>Ұстаз кабинетке келе жатыр</span></div>}
      </div>
      <div className={phase === 'ask' && bubble === a.q ? 'bubble sr' : 'bubble'} aria-live="polite">{bubble || 'Дайын болсаңыз, бастаймыз.'}</div>
      {phase === 'intro' && kept && <button className="primary wide" disabled={ready === 'load'} onClick={goOn}>{kept.ticket ? 'Жалғастыру: ауызша билет' : `Жалғастыру: ${kept.i + 1}-қадам, ${l.steps[kept.i].title}`}</button>}
      {phase === 'intro' && <button className={kept ? 'ghost wide' : 'primary wide'} disabled={ready === 'load'} onClick={() => { unlock(); if (kept) setRound(deal(l)); teach(0); }}>{kept ? 'Басынан бастау' : 'Бастау'}</button>}
      {l.steps[0].rack && (phase === 'intro' || phase === 'score') && <RingTable />}
      {phase === 'teach' && <div className="row"><button className="ghost" onClick={confused}>Түсінбедім</button><button className="primary" onClick={ask}>Түсіндім, сұра</button></div>}
      {phase === 'ask' && <>
        {easy && <p className="hint-box">{a.easy}</p>}
        {a.kind === 'tap' ? <p className="note">Тісті айналдырып, керек жерін түртіңіз. Екі саусақпен үлкейтуге болады.</p> : a.kind !== 'choice' ? <p className="note">{a.kind === 'order' ? `Тақтадағы борларды ретімен түртіңіз: ${seq6.length}/6.` : 'Тақтадағы борды түртіңіз.'}</p> : <div className="options">{a.options.map((_, j) => order[j]).map((n) => <button key={n} disabled={pick === n && okd === false} className={pick === n && okd === false ? 'no' : ''} onClick={() => { unlock(); setPick(n); judge(n === a.answer, a.why[n]); }}>{a.options[n]}</button>)}</div>}
        {ready === 'flat' && a.kind === 'tap' && <button className="ghost wide" onClick={() => judge(true, a.ok)}>3D жоқ, жауабын көрсету</button>}
      </>}
      {phase === 'after' && <><div className="row"><button className="ghost" onClick={confused}>Түсінбедім</button><button className="primary" onClick={next}>{i + 1 < l.steps.length ? 'Келесі қадам' : 'Ауызша билет'}</button></div><Sources ids={[...new Set([...a.src, ...step.src])]} verified /></>}
      {phase === 'ticket' && <>{!openKeys ? <><p className="note">Дауыстап айтыңыз. Болған соң кілт сөздерін ашып, айтқаныңызды белгілеңіз.</p><button className="primary wide" onClick={() => { setOpenKeys(true); stage.current?.azu.play('listen'); }}>Айтып болдым</button></> : <><ul className="verdicts">{ticket.keys.map((k, n) => <li key={k}><button aria-pressed={marks[n]} className={marks[n] ? 'v-said' : ''} onClick={() => setMarks(marks.map((x, j) => (j === n ? !x : x)))}><span>{k}</span><small>{marks[n] ? 'Айттым' : 'Белгілеу'}</small></button></li>)}</ul><Sources ids={ticket.src} verified /><button className="primary wide" onClick={finish}>Балды көру</button></>}</>}
      {phase === 'score' && <><p>{missed.length ? `Қайталау керек: ${missed.map((n) => l.steps[n].title).join(', ')}.` : 'Барлық сұраққа бірінші реттен дұрыс жауап бердіңіз.'}</p><div className="row"><button className="ghost" onClick={() => { setRun(newRun()); setMissed([]); const r = deal(l); setRound(r); setMarks(r.ticket.keys.map(() => false)); setOpenKeys(false); teach(0); }}>Қайта өту</button><button className="primary" onClick={() => go('test')}>Тестке көшу</button></div></>}
      {snd && phase !== 'intro' && bubble && <button className="again" onClick={() => { unlock(); say(last.current.list, undefined, 'idle', last.current.done); }}>Қайта тыңдау</button>}
    </main>
  );
}
