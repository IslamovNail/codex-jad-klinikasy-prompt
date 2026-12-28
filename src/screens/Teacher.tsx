/** Мұғалім: сұрақ қойылады, Claude сахна сценарийін жазады, ұстаз 3D модельмен көрсетіп айтып береді. */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { calm, canWebGL } from '../lib/device.ts';
import { knock, sound, unlock } from '../lib/tutor.ts';
import { ask, FAIL, getStatus, login, type Bill, type Status } from '../talk/api.ts';
import { Director, type View } from '../talk/director.ts';
import { findPart } from '../talk/find.ts';
import { addHistory, clearHistory, newId, readHistory, student, turnsOf, type Item } from '../talk/history.ts';
import { place, type Spot } from '../talk/place.ts';
import { Mic, micWays } from '../talk/mic.ts';
import { FILLERS, library, LINES, partAnswer, sampleFor, samples } from '../talk/ready.ts';
import { canRecord, Film, save } from '../talk/record.ts';
import type { Answer, Shot } from '../talk/script.ts';
import { Voice } from '../talk/voice.ts';
import type { Quality, Theatre } from '../three/theatre.ts';

const RATES = [.75, 1, 1.25], QKEY = 'jad-3d-quality', IDLE: View = { phase: 'idle', i: -1, n: 0, text: '', board: [], whole: false };
const I = { mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V5ZM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21', play: 'M7 4.500v15l12-7.500z', pause: 'M8 5v14M16 5v14', prev: 'M18 5.500v13L8.500 12zM6 5.500v13', next: 'M6 5.500v13l9.500-6.500zM18 5.500v13', again: 'M5 12a7 7 0 1 0 2.300-5.200M5 4v4.500h4.500', send: 'M4 12h15m-6-6 6 6-6 6', save: 'M4 7h10v10H4zM14 11l6-3.500v9L14 13' };
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
interface Now { id: string; q: string; from: 'claude' | 'ready'; deep: boolean; title: string; sure: Answer['sure']; check?: Answer['check']; sources?: { title: string; url: string }[]; bill?: Bill }
const secs = (ms: number) => (ms / 1000).toFixed(1).replace('.', ','), money = (v: number) => `${(v * 100).toFixed(2).replace('.', ',')} цент`;

export function Teacher() {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), cueRef = useRef<HTMLDivElement>(null), th = useRef<Theatre | null>(null), [flat] = useState(() => !canWebGL()), [pct, setPct] = useState(0), [ready, setReady] = useState(false), [broken, setBroken] = useState(false);
  const voice = useMemo(() => new Voice(), []), dir = useMemo(() => new Director(voice), [voice]), [view, setView] = useState<View>(IDLE), [now, setNow] = useState<Now | null>(null), nowRef = useRef<Now | null>(null), [tags, setTags] = useState<Spot[]>([]), tagRef = useRef<Spot[]>([]), viewRef = useRef(view);
  const [status, setStatus] = useState<Status | null>(null), stRef = useRef<Status | null>(null), [code, setCode] = useState(''), [codeErr, setCodeErr] = useState(''), [text, setText] = useState(''), [deep, setDeep] = useState(false), [err, setErr] = useState<{ text: string; again: boolean } | null>(null), [part, setPart] = useState<{ model: string; id: string } | null>(null), [rate, setRate] = useState(1), [open, setOpen] = useState(false), [hist, setHist] = useState<Item[]>(readHistory), [snd, setSnd] = useState(sound.on);
  const [mic, setMic] = useState(false), [micOk, setMicOk] = useState(false), [level, setLevel] = useState(0), [hearing, setHearing] = useState(false), micRef = useRef<Mic | null>(null), press = useRef(0), abort = useRef<AbortController | null>(null), convo = useRef<{ q: string; answer: Answer }[]>([]), [film, setFilm] = useState(false), filmRef = useRef<Film | null>(null), usedFill = useRef<string[]>([]), [quality, setQuality] = useState<Quality | null>(() => { try { const q = localStorage.getItem(QKEY); return q === 'high' || q === 'low' ? q : null; } catch { return null; } }), lastAsk = useRef<{ q: string; deep: boolean; seeing?: { model: string; part?: string } } | null>(null), [firstMs, setFirstMs] = useState(0), way = micWays(!!status?.stt);
  const info = (n: Now | null) => { nowRef.current = n; setNow(n); };

  useEffect(() => { dir.onView = (v) => { viewRef.current = v; setView(v); }; return () => { abort.current?.abort(); micRef.current?.close(); dir.dispose(); voice.dispose(); }; }, [dir, voice]);
  const refresh = useCallback(async () => { const s = await getStatus(); stRef.current = s; setStatus(s); voice.server = !!s?.tts; }, [voice]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (flat || !cv.current) return; let live = true; const t = setTimeout(async () => {
      try {
        const { Theatre: T } = await import('../three/theatre.ts'); if (!live || !cv.current) return; const s = new T(cv.current, quality ?? undefined); th.current = s; (window as unknown as { __theatre?: Theatre; __director?: Director }).__theatre = s; (window as unknown as { __director?: Director }).__director = dir; dir.attach(s); s.onTags = (l) => { const c = cueRef.current, busy = c && c.offsetHeight ? { x: 0, y: 0, w: c.offsetLeft + c.offsetWidth, h: c.offsetTop + c.offsetHeight } : { x: 0, y: 0, w: 0, h: 0 }; s.busy = busy; const k = place(l, s.w, s.h - s.pad, [busy, s.zone], s.w > 900 ? 9.4 : 8.3); tagRef.current = k; setTags(k); }; s.onTouch = () => dir.pause();
        s.onTap = (p) => { if (p === 'teacher') { s.pose('hi'); return; } setPart(p && s.model ? { model: s.model, id: p } : null); if (p) { dir.pause(); s.mark([{ part: p, label: library.models.find((m) => m.id === s.model)?.parts.find((x) => x.id === p)?.name ?? '' }]); } }; s.onImpact = (k) => { if (sound.on) knock(k); if (k === 'glass' && !calm()) { const b = box.current; b?.classList.remove('hit'); void b?.offsetWidth; b?.classList.add('hit'); } };
        const part_ = [0, 0], up = (i: number) => (p: number) => { part_[i] = p; if (live) setPct(Math.round((part_[0] + part_[1]) * 50)); }; const teacher = s.start(up(0)).catch(() => { s.teacher = false; }); await s.preload('tooth_section', up(1)); if (!live) return; if (!s.model) await s.stageShot({ say: '', scene: { model: 'tooth_section' }, camera: { target: 'whole', view: 'front', move: 'cut' }, teacher: { pose: 'talk', face: 'calm' } }); setReady(true); await teacher; if (live && dir.phase === 'idle') s.pose('hi', 'listen');
      } catch (e) { if (live) { console.error(e); setBroken(true); } }
    }, 0); return () => { live = false; clearTimeout(t); th.current?.dispose(); th.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const wake = () => { unlock(); voice.unlock(); const b = box.current?.getBoundingClientRect(); if (b && b.top < -40) box.current!.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); };
  const finish = useCallback((a: Answer, n: Now, bill?: Bill) => { convo.current = [...convo.current, { q: n.q, answer: a }].slice(-10); setHist(addHistory({ id: n.id, q: n.q, at: Date.now(), deep: n.deep, from: n.from, answer: a, ...(bill ? { usd: bill.usd, ms: bill.ms, first: bill.firstShotMs } : {}) })); }, []);
  const show = useCallback((q: string, a: Answer, from: 'claude' | 'ready', extra: Partial<Now> = {}, keep = true) => { abort.current?.abort(); setErr(null); setPart(null); const n: Now = { id: newId(), q, from, deep: false, title: a.title, sure: a.sure, check: a.check, ...extra }; info(n); setFirstMs(0); dir.load(a.shots); if (keep) finish(a, n); }, [dir, finish]);

  const submit = useCallback(async (raw: string, opt: { deep: boolean; seeing?: { model: string; part?: string } }) => {
    const q = raw.trim().slice(0, 600); if (!q) return; abort.current?.abort(); setErr(null); setPart(null); setText(''); lastAsk.current = { q, ...opt }; const s = stRef.current;
    if (!s?.brain || !s.open) { // Claude қосылмаған: тек алдын ала жазылған жауап, солай деп жазылады
      const m = sampleFor(q), p = opt.seeing?.part ? library.models.filter((x) => x.id === opt.seeing!.model).flatMap((x) => x.parts.filter((y) => y.id === opt.seeing!.part).map((y) => ({ model: x, part: y })))[0] : findPart(q, library, th.current?.model); if (m) { show(q, m.answer, 'ready', { sources: m.sources }); return; } if (p) { show(q, partAnswer(p.model, p.part), 'ready'); return; }
      dir.stop(); info(null); setText(q); setErr({ text: s && !s.open ? FAIL.code : 'Бұл сұраққа дайын жауап жоқ, ал Claude әзірге қосылмаған. Төмендегі дайын жауаптарды көріңіз немесе модельдің бөлігін түртіңіз.', again: false }); const t = await voice.prepare(LINES.offline); if (dir.phase === 'idle') { voice.onEnd = () => th.current?.azu.hush(); voice.play(t, 1); th.current?.azu.voice({ text: t.text, seconds: t.ms / 1000, level: t.level, time: () => voice.time() }); th.current?.pose('meh', 'listen'); } return;
    }
    const ac = abort.current = new AbortController(), t0 = performance.now(), n: Now = { id: newId(), q, from: 'claude', deep: opt.deep, title: q, sure: 'high' }, shots: Shot[] = []; let head: Now = n; info(n); setFirstMs(0); dir.begin(); th.current?.pose('think', 'think');
    const free = FILLERS.filter((f) => !usedFill.current.includes(f)), fill = free[Math.floor(Math.random() * free.length)] ?? FILLERS[0]; usedFill.current = [...usedFill.current, fill].slice(-5); let said = 0; const track = await voice.prepare(fill); if (ac.signal.aborted) return; if (!shots.length) { dir.hold = new Promise((ok) => { const done = () => { th.current?.azu.hush(); ok(); }; voice.onEnd = done; setTimeout(done, track.ms + 400); }); voice.play(track, 1); said = performance.now() - t0; th.current?.azu.voice({ text: track.text, seconds: track.ms / 1000, level: track.level, time: () => voice.time() }); }
    dir.onFirst = () => setFirstMs(performance.now() - t0); void said;
    const put = (p: Partial<Now>) => { if (ac.signal.aborted) return; head = { ...head, ...p }; info(head); };
    const end = await ask({ question: q, deep: opt.deep, turns: turnsOf(convo.current), student: student(), seeing: opt.seeing ?? (th.current?.model ? { model: th.current.model } : undefined) }, { title: (t) => put({ title: t }), sure: (v) => put({ sure: v }), shot: (x) => { if (ac.signal.aborted) return; shots.push(x); dir.push(x); }, check: (c) => put({ check: c }) }, ac.signal);
    if (ac.signal.aborted) return; if (end.ok) { put({ bill: end.bill }); dir.end(); finish({ title: head.title.slice(0, 120), shots, sure: head.sure, ...(head.check ? { check: head.check } : {}) }, head, end.bill); const st = stRef.current; if (st) { const x = { ...st, usage: end.bill.day }; stRef.current = x; setStatus(x); } return; }
    if (end.error === 'stopped') return; if (end.error === 'code') void refresh(); if (shots.length) dir.end(); else { dir.stop(); info(null); th.current?.pose('meh', 'listen'); } setText(q); setErr({ text: FAIL[end.error] ?? FAIL.network, again: end.error !== 'day' && end.error !== 'key' && end.error !== 'code' });
    if (end.error === 'day') { const t = await voice.prepare(LINES.day); voice.onEnd = () => th.current?.azu.hush(); voice.play(t, 1); }
  }, [dir, voice, show, finish, refresh]);
  const submitRef = useRef(submit), deepRef = useRef(deep); useEffect(() => { submitRef.current = submit; deepRef.current = deep; });

  const makeMic = () => { if (micRef.current?.on) return micRef.current; if (!way) return null; return micRef.current = new Mic(way, { ready: () => setMicOk(true), state: (on) => { setMic(on); setMicOk(false); if (on) setErr(null); if (!on) { setLevel(0); setHearing(false); } }, level: setLevel, teacher: () => (voice.speaking ? voice.current : ''), start: () => { setHearing(true); dir.pause(); if (voice.speaking) voice.pause(); th.current?.pose('listen', 'listen'); }, partial: setText, final: (t) => { setHearing(false); setText(t); void submitRef.current(t, { deep: deepRef.current }); }, echo: () => { setHearing(false); setText(''); if (viewRef.current.phase === 'pause') dir.resume(); }, error: (t) => setErr({ text: t, again: false }) }); };
  const down = () => { wake(); if (micRef.current?.on) return; press.current = window.setTimeout(() => { press.current = 0; void makeMic()?.open(true); }, 320); };
  const up = () => { if (press.current) { clearTimeout(press.current); press.current = 0; void makeMic()?.open(false); return; } const m = micRef.current; if (m?.on) { if (m.held) m.release(); else m.close(); } };

  const record = async () => {
    const t = th.current; if (!t || !now) return; if (filmRef.current) { const f = filmRef.current; filmRef.current = null; setFilm(false); dir.onDone = () => { }; dir.pause(); save(await f.stop(), `${now.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}.${f.ext}`); return; }
    micRef.current?.close(); wake(); const f = new Film(t, voice.tap(), () => ({ text: viewRef.current.text, tags: tagRef.current, title: nowRef.current?.title ?? '', mark: nowRef.current?.from === 'claude' ? 'Claude жауабы' : 'Алдын ала жазылған жауап' })); filmRef.current = f; setFilm(true); dir.onDone = () => { dir.onDone = () => { }; if (filmRef.current !== f) return; filmRef.current = null; setFilm(false); setTimeout(() => void f.stop().then((b) => save(b, `${(nowRef.current?.title ?? 'jauap').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}.${f.ext}`)), 500); }; void dir.go(0);
  };
  const enter = async (e: FormEvent) => { e.preventDefault(); const r = await login(code).catch(() => 'net' as const); if (r === 'ok') { setCode(''); setCodeErr(''); void refresh(); } else setCodeErr(r === 'code' ? 'Код дұрыс емес.' : r === 'wait' ? 'Тым көп қате. Он минуттан кейін қайталаңыз.' : 'Сервер жауап бермеді.'); };
  const picked = part && library.models.find((m) => m.id === part.model)?.parts.find((p) => p.id === part.id), playing = view.phase === 'play', u = status?.usage, busy = view.phase === 'wait', heard = mic ? (!micOk ? 'Қосылып жатыр…' : hearing ? 'Естіп тұрмын…' : micRef.current?.held ? 'Айта беріңіз, болған соң жіберіңіз.' : 'Сұрағыңызды айтыңыз.') : '';
  const q = (id: Quality | null) => { setQuality(id); try { if (id) localStorage.setItem(QKEY, id); else localStorage.removeItem(QKEY); } catch { /* жеке терезе */ } if (id) th.current?.setQuality(id); };

  return (
    <section className="talk" aria-label="Мұғаліммен әңгіме">
      <div className="theatre" ref={box}>
        {flat || broken ? <img src={`${import.meta.env.BASE_URL}models/azu.webp`} alt="Азу ұстаз. Бұл құрылғыда 3D ашылмады, жауап дауыс пен мәтінмен беріледі." /> : <canvas ref={cv} tabIndex={0} aria-label="3D сахна. Саусақпен айналдырыңыз, екі саусақпен үлкейтіңіз, бөлікті түртсеңіз, аты шығады." />}
        {!ready && !flat && !broken && <div className="v3-load" role="status"><b>{pct}%</b><progress max={100} value={pct} /><span>Ұстаз сахнаны дайындап жатыр</span></div>}
        <div className="cue" ref={cueRef}>{now && <><b>{now.title}</b><small className={now.from}>{now.from === 'claude' ? 'Claude жауабы' : 'Дайын жауап, Claude айтқан жоқ'}</small>{now.sure === 'low' && <small className="low">Сенімі төмен: оқулықтан тексеріңіз</small>}</>}{view.board.length > 0 && <ul key={view.i}>{view.board.map((b) => <li key={b}>{b}</li>)}</ul>}</div>
        {tags.length > 0 && <svg className="lead" aria-hidden="true">{tags.map((t) => <g key={t.part}><line x1={t.lx} y1={t.ly} x2={t.x} y2={t.y} /><circle className="halo" cx={t.x} cy={t.y} r="9" /><circle cx={t.x} cy={t.y} r="4.5" /></g>)}</svg>}{tags.map((t) => <span key={t.part} className="tag3" style={{ left: t.lx, top: t.ly }}>{t.label}</span>)}
        {picked && <div className="picked"><b>{picked.name}</b>{picked.latin && <i>{picked.latin}</i>}<button className="primary" onClick={() => { wake(); void submit(`${picked.name} деген не? Осыны түсіндір.`, { deep, seeing: { model: part.model, part: part.id } }); }}>Осыны түсіндір</button></div>}
        <p className="sub" aria-live="polite">{busy ? 'Ойланып жатыр…' : view.text || (now ? '' : LINES.hello)}</p>
      </div>
      <div className="deck">
        <button aria-label="Алдыңғы кадр" disabled={view.i < 1} onClick={() => void dir.go(view.i - 1)}><Icon d={I.prev} /></button>
        <button className="big" aria-label={playing ? 'Тоқтату' : view.phase === 'done' ? 'Қайта көру' : 'Жалғастыр'} disabled={view.phase === 'idle' || busy} onClick={() => { wake(); setPart(null); dir.toggle(); }}><Icon d={playing ? I.pause : view.phase === 'done' ? I.again : I.play} />{view.phase === 'pause' && 'Жалғастыр'}</button>
        <button aria-label="Келесі кадр" disabled={view.i < 0 || view.i >= view.n - 1} onClick={() => void dir.go(view.i + 1)}><Icon d={I.next} /></button>
        <span className="dots" aria-label={view.n ? `${view.i + 1}-кадр, барлығы ${view.n}` : undefined}>{Array.from({ length: view.n }, (_, i) => <i key={i} className={i === view.i ? 'on' : i < view.i ? 'was' : ''} />)}</span>
        <button aria-label={`Жылдамдық ${rate}`} onClick={() => { const r = RATES[(RATES.indexOf(rate) + 1) % 3]; setRate(r); dir.setRate(r); }}>{String(rate).replace('.', ',')}×</button>
        {canRecord() && <button aria-label={film ? 'Жазуды тоқтату' : 'Видео қылып сақта'} className={film ? 'rec' : ''} disabled={!now || busy} onClick={() => void record()}><Icon d={I.save} /></button>}
      </div>
      <form className="askbar" onSubmit={(e) => { e.preventDefault(); wake(); void submit(text, { deep }); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} placeholder={mic && micOk ? 'Тыңдап тұрмын…' : 'Сұрағыңызды жазыңыз'} aria-label="Сұрақ" enterKeyHint="send" />
        {text.trim() && !hearing ? <button className="mic send" aria-label="Сұрау"><Icon d={I.send} /></button> : way ? <button type="button" className={mic ? 'mic on' : 'mic'} aria-pressed={mic} aria-label={mic ? 'Микрофонды өшіру' : 'Микрофон: бір басса – әңгіме, басып тұрса – сол кезде ғана тыңдайды'} style={mic ? { boxShadow: `0 0 0 ${4 + Math.min(18, level * 160)}px var(--no-bg)` } : undefined} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wake(); const m = micRef.current; if (m?.on) m.close(); else void makeMic()?.open(false); } }}><Icon d={I.mic} /></button> : null}
      </form>
      {mic && <p className="live" role="status"><i />{micOk && 'Микрофон қосулы. '}{heard}{way === 'browser' ? ' Дауысты браузердің өз қызметі таниды.' : ' Дауыс жазбасы сақталмайды.'}</p>}
      {err && <div className="oops" role="alert"><p>{err.text}</p>{err.again && lastAsk.current && <button className="primary" onClick={() => { const l = lastAsk.current!; wake(); void submit(l.q, l); }}>Қайталау</button>}</div>}
      {status && !status.open && <form className="gate" onSubmit={(e) => void enter(e)}><label>Кіру коды<input type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} /></label><button className="primary">Кіру</button>{codeErr && <p role="alert">{codeErr}</p>}</form>}
      {now && <p className="asked"><span>Сұрағыңыз: {now.q}</span> <button className="link" onClick={() => setText(now.q)}>Түзету</button></p>}
      {now?.check && view.phase === 'done' && <Check key={now.id} c={now.check} onShow={() => { const p = now.check?.part; if (p) { th.current?.look(p); th.current?.mark([{ part: p, label: library.models.find((m) => m.id === th.current?.model)?.parts.find((x) => x.id === p)?.name ?? '' }]); } }} say={(t) => void voice.prepare(t).then((k) => { voice.onEnd = () => th.current?.azu.hush(); voice.play(k, rate); th.current?.azu.voice({ text: k.text, seconds: k.ms / 1000, level: k.level, time: () => voice.time() }); })} />}
      {now?.bill && <p className="note">Бұл жауап: шамамен {money(now.bill.usd)}, бірінші сөзі {firstMs ? `${secs(firstMs)} секундта` : '…'}, толық жауабы {secs(now.bill.ms)} секундта келді.</p>}
      {now?.sources && <details className="srcs"><summary>Дереккөздер</summary><ul>{now.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></details>}
      <div className="asks"><h2>{status?.brain ? 'Мынаны сұрап көріңіз' : 'Дайын жауаптар'}</h2><div className="chips">{samples.map((s) => <button key={s.id} onClick={() => { wake(); show(s.question, s.answer, 'ready', { sources: s.sources }); }}>{s.question}<small>дайын жауап</small></button>)}{['Эмаль деген не?', 'Дентин түтікшелері не үшін керек?', 'Үшкіл жүйке қайда?'].map((x) => <button key={x} onClick={() => { wake(); void submit(x, { deep }); }}>{x}{!status?.brain && <small>дайын жауап</small>}</button>)}</div>
        {!status?.brain && <p className="note">{status ? 'Claude кілті қойылмаған: .env файлын толтырып, серверді қайта қосыңыз.' : 'Бұл бетте Claude сервері жоқ. Кез келген сұраққа жауап алу үшін қолданбаны серверімен іске қосу керек.'}</p>}</div>
      {hist.length > 0 && <details className="hist"><summary>Соңғы сұрақтар ({hist.length}). Қайта көру тегін</summary><ul>{hist.map((h) => <li key={h.id}><button onClick={() => { wake(); show(h.q, h.answer, h.from, { deep: h.deep, sources: h.from === 'ready' ? sampleFor(h.q)?.sources : undefined }, false); }}>{h.q}<small>{h.from === 'claude' ? `Claude${h.usd ? `, ${money(h.usd)}` : ''}` : 'дайын жауап'}</small></button></li>)}</ul><button className="ghost" onClick={() => setHist(clearHistory())}>Тізімді тазалау</button></details>}
      <details className="tune" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}><summary>Баптау және шығын</summary>
        <label className="switch"><input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} />Терең түсіндір: ұзағырақ жауап, қымбатырақ модель</label>
        <label className="switch"><input type="checkbox" checked={snd} onChange={(e) => { sound.set(e.target.checked); setSnd(e.target.checked); }} />Ұстаздың даусы</label>
        <div className="seg" role="group" aria-label="3D сапасы">{([[null, 'Өзі таңдасын'], ['low', 'Жеңіл'], ['high', 'Жоғары']] as const).map(([k, t]) => <button key={t} aria-pressed={quality === k} onClick={() => q(k)}>{t}</button>)}</div>
        {u ? <dl className="cost"><dt>Бүгінгі сұрақ</dt><dd>{u.questions} / {u.perDay}</dd><dt>Токен: кіріс, кэш, шығыс</dt><dd>{(u.input + u.cacheWrite).toLocaleString('ru')}, {u.cacheRead.toLocaleString('ru')}, {u.output.toLocaleString('ru')}</dd><dt>Claude шығыны</dt><dd>шамамен {u.usd.toFixed(3).replace('.', ',')} $ / {u.usdPerDay} $</dd><dt>Дауысқа айналған әріп</dt><dd>{u.chars.toLocaleString('ru')}</dd></dl> : <p className="note">Шығын есебі Claude сервері қосылғанда шығады.</p>}
      </details>
    </section>
  );
}
function Check({ c, onShow, say }: { c: NonNullable<Answer['check']>; onShow: () => void; say: (t: string) => void }) {
  const [on, setOn] = useState(false); const once = useRef(false); useEffect(() => { if (!once.current) { once.current = true; say(c.question); } }, [c, say]);
  return <div className="checkq"><b>{c.question}</b>{on ? <p>{c.answer}</p> : <button className="primary" onClick={() => { setOn(true); onShow(); say(c.answer); }}>Жауабын көрсет</button>}</div>;
}
