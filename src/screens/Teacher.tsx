/** Мұғалім: сұрақ қойылады, Claude сахна сценарийін жазады, ұстаз 3D модельмен көрсетіп айтып береді. */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Again } from '../components/ui.tsx';
import { index } from '../lib/content.ts';
import { claude, keepQuestion, LIVE, liveAsk, saveFile } from '../lib/host.ts';
import { go } from '../lib/router.ts';
import { drop, peek, put as keep, take } from '../lib/resume.ts';
import { getState, setState, useStore, type SubjectId } from '../lib/store.ts';
import { calm, canWebGL } from '../lib/device.ts';
import { knock, sound, unlock } from '../lib/tutor.ts';
import { ask, FAIL, getStatus, login, type AskBody, type AskHooks, type Bill, type Status } from '../talk/api.ts';
import { Director, type View } from '../talk/director.ts';
import { books } from '../talk/books.ts';
import { findModels } from '../talk/find.ts';
import { addHistory, clearHistory, newId, readHistory, student, turnsOf, type Item } from '../talk/history.ts';
import { kazakh } from '../talk/kazakh.ts';
import { addMade, adopt } from '../talk/library.ts';
import { askLive, sampler } from '../talk/live.ts';
import { rank } from '../talk/materials.ts';
import { intent, similarTopics, SURE, TOPICS, topicFor, type TopicRef } from '../talk/lecture.ts';
import { fromNotes, fromTopic, tour } from '../talk/notes.ts';
import { place, type Spot } from '../talk/place.ts';
import { Mic, micWays } from '../talk/mic.ts';
import { FILLERS, library, LINES, sampleFor, samples } from '../talk/ready.ts';
import { canRecord, Film } from '../talk/record.ts';
import type { Answer, Make, ModelInfo, Shot } from '../talk/script.ts';
import { Voice } from '../talk/voice.ts';
import type { Quality, Theatre } from '../three/theatre.ts';
import { Shelf } from './Shelf.tsx';

const RATES = [.75, 1, 1.25], QKEY = 'jad-3d-quality', IDLE: View = { phase: 'idle', i: -1, n: 0, text: '', board: [], whole: false };
const I = { mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V5ZM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21', play: 'M7 4.500v15l12-7.500z', pause: 'M8 5v14M16 5v14', prev: 'M18 5.500v13L8.500 12zM6 5.500v13', next: 'M6 5.500v13l9.500-6.500zM18 5.500v13', again: 'M5 12a7 7 0 1 0 2.300-5.200M5 4v4.500h4.500', send: 'M4 12h15m-6-6 6 6-6 6', save: 'M4 7h10v10H4zM14 11l6-3.500v9L14 13' };
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
interface Now { id: string; q: string; from: Item['from']; deep: boolean; title: string; topicId?: string; sure: Answer['sure']; check?: Answer['check']; sources?: { title: string; url: string }[]; bill?: Bill; /** Айтылатын мәтін. */ lines?: string[]; /** Силлабус тақырыбы толық. */ whole?: boolean; near?: boolean }
const MARK: Record<Item['from'], string> = { claude: 'Claude жауабы', ready: 'Дайын жауап, Claude айтқан жоқ', notes: 'Конспектіден, Claude айтқан жоқ' }, SHORT: Record<Item['from'], string> = { claude: 'Claude', ready: 'дайын жауап', notes: 'конспектіден' };
const fileName = (t: string, ext: string) => `${t.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'jauap'}.${ext}`;
/** Ұялы желіде 43 МБ дауысты сұрамай жүктемейміз. */
const slowNet = () => { const c = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !!c && (c.saveData === true || /2g|3g/.test(c.effectiveType ?? '')); };
const topicName = (id: string) => index.flatMap((x) => x.topics).find((t) => t.id === id)?.title ?? '';
const TALK = 'talk'; interface Left { id: string; i: number }
const secs = (ms: number) => (ms / 1000).toFixed(1).replace('.', ','), money = (v: number) => `${(v * 100).toFixed(2).replace('.', ',')} цент`;

export function Teacher({ question }: { question?: string } = {}) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), cueRef = useRef<HTMLDivElement>(null), th = useRef<Theatre | null>(null), [flat] = useState(() => !canWebGL()), [pct, setPct] = useState(0), [ready, setReady] = useState(false), [broken, setBroken] = useState(false);
  const voice = useMemo(() => new Voice(), []), dir = useMemo(() => new Director(voice), [voice]), [view, setView] = useState<View>(IDLE), [now, setNow] = useState<Now | null>(null), nowRef = useRef<Now | null>(null), [tags, setTags] = useState<Spot[]>([]), tagRef = useRef<Spot[]>([]), viewRef = useRef(view);
  const [status, setStatus] = useState<Status | null>(null), stRef = useRef<Status | null>(null), [code, setCode] = useState(''), [codeErr, setCodeErr] = useState(''), [text, setText] = useState(''), [deep, setDeep] = useState(false), [err, setErr] = useState<{ text: string; again: boolean; /** Claude мұғалімге жіберілетін сұрақ. */ ask?: string; near?: TopicRef[] } | null>(null), [part, setPart] = useState<{ model: string; id: string } | null>(null), [rate, setRate] = useState(1), [open, setOpen] = useState(false), [hist, setHist] = useState<Item[]>(readHistory), [snd, setSnd] = useState(sound.on);
  const [live, setLive] = useState<'load' | 'yes' | 'no'>(() => (claude() ? 'load' : 'no')), liveRef = useRef(live), [tts, setTts] = useState({ state: kazakh.state, p: kazakh.progress }), [wait, setWait] = useState(0);
  const [mic, setMic] = useState(false), [micOk, setMicOk] = useState(false), [level, setLevel] = useState(0), [hearing, setHearing] = useState(false), micRef = useRef<Mic | null>(null), press = useRef(0), abort = useRef<AbortController | null>(null), convo = useRef<{ q: string; answer: Answer }[]>([]), fed = useRef(false), [film, setFilm] = useState(false), filmRef = useRef<Film | null>(null), usedFill = useRef<string[]>([]), [quality, setQuality] = useState<Quality | null>(() => { try { const q = localStorage.getItem(QKEY); return q === 'high' || q === 'low' ? q : null; } catch { return null; } }), lastAsk = useRef<{ q: string; deep: boolean; seeing?: { model: string; part?: string } } | null>(null), [firstMs, setFirstMs] = useState(0), way = micWays(!!status?.stt);
  const info = (n: Now | null) => { nowRef.current = n; setNow(n); };

  useEffect(() => { dir.onView = (v) => { viewRef.current = v; setView(v); }; return () => { abort.current?.abort(); micRef.current?.close(); dir.dispose(); voice.dispose(); }; }, [dir, voice]);
  const refresh = useCallback(async () => { const s = await getStatus(); stRef.current = s; setStatus(s); voice.server = !!s?.tts; }, [voice]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { let on = true; void sampler().then((s) => { if (!on) return; liveRef.current = s ? 'yes' : 'no'; setLive(liveRef.current); }); return () => { on = false; }; }, []);
  // Ұстаздың даусы: 3D дайын болған соң жүктеледі, бір рет
  useEffect(() => { const f = () => setTts({ state: kazakh.state, p: kazakh.progress }); kazakh.onState = f; f(); if (ready && snd && !slowNet() && !status?.tts) kazakh.start(); return () => { kazakh.onState = () => { }; }; }, [ready, snd, status]);
  useEffect(() => { if (view.phase !== 'wait') return; const t0 = Date.now(), t = setInterval(() => setWait(Math.round((Date.now() - t0) / 1000)), 1000); return () => { clearInterval(t); setWait(0); }; }, [view.phase]);
  // Тоқтаған кадр сақталып тұрады
  useEffect(() => { if (!now || view.i < 0) return; if (view.phase === 'done') drop(TALK); else if (view.phase === 'play' && view.whole) keep(TALK, { live: false, title: now.title, note: `Мұғалім, ${view.i + 1}/${view.n} кадр`, path: 'tutor', data: { id: now.id, i: view.i } satisfies Left }); }, [now, view.i, view.phase, view.whole, view.n]);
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
  const finish = useCallback((a: Answer, n: Now, bill?: Bill) => { fed.current = true; convo.current = [...convo.current, { q: n.q, answer: a }].slice(-10); setHist(addHistory({ id: n.id, q: n.q, at: Date.now(), deep: n.deep, from: n.from, answer: a, ...(n.topicId ? { topicId: n.topicId } : {}), ...(bill ? { usd: bill.usd, ms: bill.ms, first: bill.firstShotMs } : {}) })); }, []);
  const show = useCallback((q: string, raw: Answer, from: Item['from'], extra: Partial<Now> = {}, save = true, at = 0) => { const a = adopt(raw); abort.current?.abort(); voice.own = from !== 'ready' && !extra.whole; setErr(null); setPart(null); const n: Now = { id: newId(), q, from, deep: false, title: a.title, sure: a.sure, check: a.check, lines: a.shots.map((s) => s.say).filter(Boolean), ...extra }; info(n); setFirstMs(0); dir.load(a.shots); if (at) void dir.go(at); if (save) finish(a, n); }, [dir, finish, voice]);
  const replay = useCallback((h: Item, at = 0) => { show(h.q, h.answer, h.from, { id: h.id, deep: h.deep, topicId: h.topicId, sources: h.from === 'ready' ? sampleFor(h.q)?.sources : undefined }, false, at); }, [show]);
  const left = now ? null : peek<Left>(TALK), leftItem = left && hist.find((h) => h.id === left.id);
  // «Бүгін» бетінен «Жалғастыру» басылса, бірден сол кадрдан
  useEffect(() => { if (!ready) return; const l = take<Left>(TALK), h = l && readHistory().find((x) => x.id === l.id); if (h) { drop(TALK); replay(h, l.i); } }, [ready, replay]);
  /** Claude жоқ не жауап бермеді: конспектіден жауап құралады. */
  const fromBook = useCallback(async (q: string, seeing: { model: string; part?: string } | undefined, why: string | null, again = false): Promise<void> => {
    const ac = abort.current = new AbortController(), all = await books().catch(() => []); if (ac.signal.aborted) return; const f = fromNotes(q, all, seeing ?? (th.current?.model ? { model: th.current.model } : undefined)); if (f) { show(q, f.answer, f.from, { topicId: f.topicId, sources: f.sources, near: f.near }); if (why) setErr({ text: why, again }); return; }
    dir.stop(); info(null); setText(q); setErr({ text: why ?? (claude() ? 'Бұл сұрақ конспектіде жоқ. Сұрақты басқаша қойып көріңіз.' : 'Бұл сұрақ конспектіде жоқ, оған Claude мұғалім өзі ойланып жауап береді. Төмендегі түймені бассаңыз, сол сұрақпен бірден ашылады.'), again, ask: claude() ? undefined : q, near: similarTopics(q, all) }); th.current?.pose('meh', 'listen');
  }, [dir, show]);

  const teachTopic = useCallback(async (t: TopicRef, q: string, easy = false) => { abort.current?.abort(); const ac = abort.current = new AbortController(), all = await books().catch(() => []); if (ac.signal.aborted) return; const f = fromTopic(t, all, easy); if (f) { setText(''); show(q, f.answer, f.from, { topicId: f.topicId, whole: true }); } }, [show]);
  const submit = useCallback(async (raw: string, opt: { deep: boolean; /** Сайттан Claude-тың өзіне жіберілген сұрақ: дайын сабақ емес, өз жауабы керек. */ own?: boolean; seeing?: { model: string; part?: string } }) => {
    const q = raw.trim().slice(0, 600); if (!q) return; abort.current?.abort(); setErr(null); setPart(null); setText(''); lastAsk.current = { q, ...opt }; const s = stRef.current;
    if (s && !s.open) { setText(q); setErr({ text: FAIL.code, again: false }); return; }
    // «түсінбедім», «бәрін түсіндір», сәлемдесу: Claude-сыз да орындалады
    const want = opt.deep || opt.seeing || (opt.own && claude()) ? null : intent(q), cur = nowRef.current?.topicId ?? readHistory().find((h) => h.topicId && Date.now() - h.at < 6 * 3600e3)?.topicId, same = cur ? TOPICS.find((t) => t.id === cur) : undefined, live_ = liveRef.current === 'yes'; if (want === 'all') { const list = TOPICS.filter((t) => t.subject === getState().subject); await teachTopic(list[0], list[0].official); return; } if (want === 'again' && same && !live_) { await teachTopic(same, q, true); return; } if (want && !live_) { setErr({ text: want === 'hi' ? 'Сәлем! Не үйренеміз? Төмендегі тізімнен сұрақ таңда не өзің жаз.' : 'Қай жері түсініксіз? Төмендегі тізімнен тақырыпты таңда, басынан оңай тілмен түсіндіремін.', again: false, near: TOPICS.filter((t) => t.subject === getState().subject).slice(0, 8) }); return; }
    // силлабус сұрағына дайын толық сабақ бірден шығады, Claude тереңдету үшін қалады
    const whole = opt.deep || opt.seeing || (opt.own && claude()) ? null : topicFor(q); if (whole && whole.score >= SURE) { await teachTopic(whole.t, q); return; }
    const sample = s?.brain ? null : await Promise.race([sampler(), new Promise<null>((ok) => setTimeout(() => ok(null), 8000))]); if (!s?.brain && !sample) { await fromBook(q, opt.seeing, null); return; }
    // алдыңғы әңгіменің соңы Claude-қа қайта беріледі: бетті жауып ашса да, сөз үзілмейді
    if (!fed.current) { fed.current = true; convo.current = readHistory().filter((h) => Date.now() - h.at < 12 * 3600e3).slice(0, 3).reverse().map((h) => ({ q: h.q, answer: h.answer })); } voice.own = true;
    const ac = abort.current = new AbortController(), t0 = performance.now(), n: Now = { id: newId(), q, from: 'claude', deep: opt.deep, title: q, sure: 'high' }, shots: Shot[] = []; let make: Make[] = [], head: Now = n; info(n); setFirstMs(0); dir.begin(); th.current?.pose('think', 'think'); const seen = opt.seeing?.model, near = seen ? null : findModels(q, library, 1)[0]; if (near && near.score >= 3) void th.current?.stageShot({ say: '', scene: { model: near.model.id, enter: 'fade' }, camera: { target: 'whole', view: 'front', move: 'fly' }, teacher: { pose: 'think', face: 'calm' } }).catch(() => { });
    const free = FILLERS.filter((f) => !usedFill.current.includes(f)), fill = free[Math.floor(Math.random() * free.length)] ?? FILLERS[0]; usedFill.current = [...usedFill.current, fill].slice(-5); let said = 0; const track = await voice.prepare(fill); if (ac.signal.aborted) return; if (!shots.length) { dir.hold = new Promise((ok) => { const done = () => { th.current?.azu.hush(); ok(); }; voice.onEnd = done; setTimeout(done, track.ms + 400); }); voice.play(track, 1); said = performance.now() - t0; th.current?.azu.voice({ text: track.text, seconds: track.ms / 1000, level: track.level, time: () => voice.time() }); }
    dir.onFirst = () => setFirstMs(performance.now() - t0); void said;
    const put = (p: Partial<Now>) => { if (ac.signal.aborted) return; head = { ...head, ...p }; info(head); };
    const all = await books().catch(() => []); if (ac.signal.aborted) return; const body: AskBody = { question: q, deep: opt.deep, turns: turnsOf(convo.current), student: student(), seeing: opt.seeing ?? (th.current?.model ? { model: th.current.model } : undefined) }, on: AskHooks = { title: (t) => put({ title: t }), sure: (v) => put({ sure: v }), make: (m) => { make = addMade(m).make; }, shot: (x) => { if (ac.signal.aborted) return; shots.push(x); dir.push(x); }, check: (c) => put({ check: c }) }, end = sample ? await askLive(sample, body, all, on, ac.signal) : await ask(body, on, ac.signal);
    if (ac.signal.aborted) return; if (end.ok) { const top = rank(q, all, 1)[0]; put({ bill: end.bill, lines: shots.map((s) => s.say), ...(top && top.exact && top.cover >= .5 ? { topicId: top.p.topicId } : {}) }); dir.end(); if (end.cut) setErr({ text: 'Жауап соңына дейін келмеді. Келген бөлігін көрсетіп тұрмын.', again: true }); finish({ title: head.title.slice(0, 120), shots, sure: head.sure, ...(make.length ? { make } : {}), ...(head.check ? { check: head.check } : {}) }, head, end.bill); const st = stRef.current; if (st && end.bill) { const x = { ...st, usage: end.bill.day }; stRef.current = x; setStatus(x); } return; }
    if (end.error === 'stopped') return; if (end.error === 'code') void refresh(); if (!shots.length && sample) { await fromBook(q, opt.seeing, FAIL[end.error] ?? FAIL.busy, true); return; } if (shots.length) dir.end(); else { dir.stop(); info(null); th.current?.pose('meh', 'listen'); } setText(q); setErr({ text: FAIL[end.error] ?? FAIL.network, again: end.error !== 'day' && end.error !== 'key' && end.error !== 'code' });
    if (end.error === 'day') { const t = await voice.prepare(LINES.day); voice.onEnd = () => th.current?.azu.hush(); voice.play(t, 1); }
  }, [dir, voice, fromBook, finish, refresh, teachTopic]);
  const submitRef = useRef(submit), deepRef = useRef(deep); useEffect(() => { submitRef.current = submit; deepRef.current = deep; });
  // сайттан сұрақпен келсе, бірден жауап береді
  const came = useRef(false); useEffect(() => { if (!question || came.current || !(ready || flat || broken)) return; came.current = true; go('tutor'); setText(question); void submitRef.current(question, { deep: false, own: true }); }, [question, ready, flat, broken]);

  const makeMic = () => { if (micRef.current?.on) return micRef.current; if (!way) return null; return micRef.current = new Mic(way, { ready: () => setMicOk(true), state: (on) => { setMic(on); setMicOk(false); if (on) setErr(null); if (!on) { setLevel(0); setHearing(false); } }, level: setLevel, teacher: () => (voice.speaking ? voice.current : ''), start: () => { setHearing(true); dir.pause(); if (voice.speaking) voice.pause(); th.current?.pose('listen', 'listen'); }, partial: setText, final: (t) => { setHearing(false); setText(t); void submitRef.current(t, { deep: deepRef.current }); }, echo: () => { setHearing(false); setText(''); if (viewRef.current.phase === 'pause') dir.resume(); }, error: (t) => setErr({ text: t, again: false }) }); };
  const down = () => { wake(); if (micRef.current?.on) return; press.current = window.setTimeout(() => { press.current = 0; void makeMic()?.open(true); }, 320); };
  const up = () => { if (press.current) { clearTimeout(press.current); press.current = 0; void makeMic()?.open(false); return; } const m = micRef.current; if (m?.on) { if (m.held) m.release(); else m.close(); } };

  const record = async () => {
    const t = th.current; if (!t || !now) return; if (filmRef.current) { const f = filmRef.current; filmRef.current = null; setFilm(false); dir.onDone = () => { }; dir.pause(); void saveFile(await f.stop(), fileName(now.title, f.ext)); return; }
    micRef.current?.close(); wake(); const f = new Film(t, voice.tap(), () => ({ text: viewRef.current.text, tags: tagRef.current, title: nowRef.current?.title ?? '', mark: MARK[nowRef.current?.from ?? 'ready'] })); filmRef.current = f; setFilm(true); dir.onDone = () => { dir.onDone = () => { }; if (filmRef.current !== f) return; filmRef.current = null; setFilm(false); setTimeout(() => void f.stop().then((b) => saveFile(b, fileName(nowRef.current?.title ?? '', f.ext))), 500); }; void dir.go(0);
  };
  const enter = async (e: FormEvent) => { e.preventDefault(); const r = await login(code).catch(() => 'net' as const); if (r === 'ok') { setCode(''); setCodeErr(''); void refresh(); } else setCodeErr(r === 'code' ? 'Код дұрыс емес.' : r === 'wait' ? 'Тым көп қате. Он минуттан кейін қайталаңыз.' : 'Сервер жауап бермеді.'); };
  const picked = part && library.models.find((m) => m.id === part.model)?.parts.find((p) => p.id === part.id), playing = view.phase === 'play', u = status?.usage, brainy = !!status?.brain || live === 'yes', busy = view.phase === 'wait', heard = mic ? (!micOk ? 'Қосылып жатыр…' : hearing ? 'Естіп тұрмын…' : micRef.current?.held ? 'Айта беріңіз, болған соң жіберіңіз.' : 'Сұрағыңызды айтыңыз.') : '';
  const q = (id: Quality | null) => { setQuality(id); try { if (id) localStorage.setItem(QKEY, id); else localStorage.removeItem(QKEY); } catch { /* жеке терезе */ } if (id) th.current?.setQuality(id); };

  return (
    <section className="talk" aria-label="Мұғаліммен әңгіме">
      <div className="theatre" ref={box}>
        {flat || broken ? <img src={`${import.meta.env.BASE_URL}models/azu.webp`} alt="Азу ұстаз. Бұл құрылғыда 3D ашылмады, жауап дауыс пен мәтінмен беріледі." /> : <canvas ref={cv} tabIndex={0} aria-label="3D сахна. Саусақпен айналдырыңыз, екі саусақпен үлкейтіңіз, бөлікті түртсеңіз, аты шығады." />}
        {!ready && !flat && !broken && <div className="v3-load" role="status"><b>{pct}%</b><progress max={100} value={pct} /><span>Ұстаз сахнаны дайындап жатыр</span></div>}
        <div className="cue" ref={cueRef}>{now && <><b>{now.title}</b><small className={now.from}>{MARK[now.from]}</small>{now.sure === 'low' && <small className="low">Сенімі төмен: оқулықтан тексеріңіз</small>}</>}{view.board.length > 0 && <ul key={view.i}>{view.board.map((b) => <li key={b}>{b}</li>)}</ul>}</div>
        {tags.length > 0 && <svg className="lead" aria-hidden="true">{tags.map((t) => <g key={t.part}><line x1={t.lx} y1={t.ly} x2={t.x} y2={t.y} /><circle className="halo" cx={t.x} cy={t.y} r="9" /><circle cx={t.x} cy={t.y} r="4.5" /></g>)}</svg>}{tags.map((t) => <span key={t.part} className="tag3" style={{ left: t.lx, top: t.ly }}>{t.label}</span>)}
        {picked && <div className="picked"><b>{picked.name}</b>{picked.latin && <i>{picked.latin}</i>}<button className="primary" onClick={() => { wake(); void submit(`${picked.name} деген не? Осыны түсіндір.`, { deep, seeing: { model: part.model, part: part.id } }); }}>Осыны түсіндір</button></div>}
        <p className="sub" aria-live="polite">{busy ? (wait > 3 ? `Claude жауап пен сахнаны жазып жатыр… ${wait} с` : 'Ойланып жатыр…') : view.text || (now ? '' : LINES.hello)}</p>
      </div>
      <div className="deck">
        <button aria-label="Алдыңғы кадр" disabled={view.i < 1} onClick={() => void dir.go(view.i - 1)}><Icon d={I.prev} /></button>
        <button className="big" aria-label={playing ? 'Тоқтату' : view.phase === 'done' ? 'Қайта көру' : 'Жалғастыр'} disabled={view.phase === 'idle' || busy} onClick={() => { wake(); setPart(null); dir.toggle(); }}><Icon d={playing ? I.pause : view.phase === 'done' ? I.again : I.play} />{view.phase === 'pause' && 'Жалғастыр'}</button>
        <button aria-label="Келесі кадр" disabled={view.i < 0 || view.i >= view.n - 1} onClick={() => void dir.go(view.i + 1)}><Icon d={I.next} /></button>
        <span className="dots" aria-label={view.n ? `${view.i + 1}-кадр, барлығы ${view.n}` : undefined}>{Array.from({ length: view.n }, (_, i) => <i key={i} className={i === view.i ? 'on' : i < view.i ? 'was' : ''} />)}</span>
        <button aria-label={`Жылдамдық ${rate}`} onClick={() => { const r = RATES[(RATES.indexOf(rate) + 1) % 3]; setRate(r); dir.setRate(r); }}>{String(rate).replace('.', ',')}×</button>
        {canRecord() && <button aria-label={film ? 'Жазуды тоқтату' : 'Видео қылып сақта'} className={film ? 'rec' : ''} disabled={!now || busy} onClick={() => void record()}><Icon d={I.save} /></button>}
      </div>
      {leftItem && <Again title={leftItem.answer.title} note={`${left.i + 1}/${leftItem.answer.shots.length} кадрда тоқтадыңыз`} onGo={() => { wake(); replay(leftItem, left.i); }} />}
      <form className="askbar" onSubmit={(e) => { e.preventDefault(); wake(); void submit(text, { deep }); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} placeholder={mic && micOk ? 'Тыңдап тұрмын…' : 'Сұрағыңызды жазыңыз'} aria-label="Сұрақ" enterKeyHint="send" />
        {text.trim() && !hearing ? <button className="mic send" aria-label="Сұрау"><Icon d={I.send} /></button> : way ? <button type="button" className={mic ? 'mic on' : 'mic'} aria-pressed={mic} aria-label={mic ? 'Микрофонды өшіру' : 'Микрофон: бір басса – әңгіме, басып тұрса – сол кезде ғана тыңдайды'} style={mic ? { boxShadow: `0 0 0 ${4 + Math.min(18, level * 160)}px var(--no-bg)` } : undefined} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wake(); const m = micRef.current; if (m?.on) m.close(); else void makeMic()?.open(false); } }}><Icon d={I.mic} /></button> : null}
      </form>
      {mic && <p className="live" role="status"><i />{micOk && 'Микрофон қосулы. '}{heard}{way === 'device' && !micOk ? 'Қазақша тану моделі жүктеліп жатыр, бірінші рет қана, шамамен 60 МБ. ' : ''}{way === 'browser' ? ' Дауысты браузердің өз қызметі таниды.' : ' Дауыс жазбасы сақталмайды.'}</p>}
      {err && <div className="oops" role="alert"><p>{err.text}</p>{err.again && lastAsk.current && <button className="primary" onClick={() => { const l = lastAsk.current!; wake(); void submit(l.q, l); }}>Қайталау</button>}{err.ask && <a className="primary wide cta" href={liveAsk(err.ask)} target="_blank" rel="noreferrer" onClick={() => keepQuestion(err.ask!)}>Claude мұғалім жауап берсін</a>}{err.near && err.near.length > 0 && <div className="nearby"><p>Мүмкін, мынаны сұрап тұрсыз:</p><div className="chips">{err.near.map((t) => <button key={t.id} onClick={() => { wake(); void teachTopic(t, t.official); }}>{t.title}</button>)}</div></div>}</div>}
      {status && !status.open && <form className="gate" onSubmit={(e) => void enter(e)}><label>Кіру коды<input type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} /></label><button className="primary">Кіру</button>{codeErr && <p role="alert">{codeErr}</p>}</form>}
      {now && <p className="asked"><span>Сұрағыңыз: {now.q}</span> <button className="link" onClick={() => setText(now.q)}>Түзету</button></p>}
      {now?.topicId && topicName(now.topicId) && <div className="tie"><span>{topicName(now.topicId)}</span><button className="ghost" onClick={() => toTopic(now.topicId!, 'memo')}>Конспект</button><button className="ghost" onClick={() => toTopic(now.topicId!, 'test')}>Тест</button></div>}
      {snd && tts.state === 'load' && <p className="note" role="status">Ұстаздың қазақ даусы жүктеліп жатыр: {tts.p}%. Бұл бір рет қана.</p>}{snd && tts.state === 'off' && ready && !status?.tts && <button className="ghost wide" onClick={() => kazakh.start()}>Ұстаздың даусын жүктеу (43 МБ, бір рет)</button>}{snd && tts.state === 'fail' && <p className="note">Бұл құрылғыда ұстаздың даусы қосылмады, жауап мәтінмен шығады.</p>}
      {now?.lines && now.lines.length > 0 && <section className="told"><h2>{now.title}</h2>{now.near && <p className="note">Дәл осы сұрақтың жауабы конспектіде жоқ, ең жақын тақырыпты түсіндіріп тұрмын.</p>}<ol>{now.lines.map((x, i) => <li key={i} className={i === view.i ? 'now' : ''}><button onClick={() => { wake(); void dir.go(i); }}>{x}</button></li>)}</ol></section>}
      {now && (now.whole || now.near) && (brainy ? <button className="primary wide" onClick={() => { wake(); void submit(`${now.q}. Толық, бірақ оңай тілмен, өмірден мысалмен түсіндір.`, { deep: true }); }}>Claude-дан тереңірек сұрау</button> : <a className="ghost wide cta" href={liveAsk(`Оңай түсіндірші: ${now.title}`)} target="_blank" rel="noreferrer" onClick={() => keepQuestion(now.q)}>Claude мұғалім өзі түсіндірсін</a>)}
      {now?.whole && now.topicId && (() => { const t = TOPICS.find((x) => x.id === now.topicId)!, list = TOPICS.filter((x) => x.subject === t.subject), next = list[list.indexOf(t) + 1]; return <div className="row pad"><button className="ghost" onClick={() => { wake(); void teachTopic(t, now.q, true); }}>Түсінбедім, басқаша айт</button>{next && <button className="primary" onClick={() => { wake(); void teachTopic(next, next.official); }}>Келесі тақырып</button>}</div>; })()}
      {now?.check && view.phase === 'done' && <Check key={now.id} c={now.check} onShow={() => { const p = now.check?.part; if (p) { th.current?.look(p); th.current?.mark([{ part: p, label: library.models.find((m) => m.id === th.current?.model)?.parts.find((x) => x.id === p)?.name ?? '' }]); } }} say={(t) => void voice.prepare(t).then((k) => { voice.onEnd = () => th.current?.azu.hush(); voice.play(k, rate); th.current?.azu.voice({ text: k.text, seconds: k.ms / 1000, level: k.level, time: () => voice.time() }); })} />}
      {now?.bill && <p className="note">Бұл жауап: шамамен {money(now.bill.usd)}, бірінші сөзі {firstMs ? `${secs(firstMs)} секундта` : '…'}, толық жауабы {secs(now.bill.ms)} секундта келді.</p>}
      {now?.sources && <details className="srcs"><summary>Дереккөздер</summary><ul>{now.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></details>}
      <Syllabus onPick={(t) => { wake(); void teachTopic(t, t.official); }} />
      <div className="asks"><h2>Мынаны сұрап көріңіз</h2><div className="chips">{samples.map((x) => <button key={x.id} onClick={() => { wake(); show(x.question, x.answer, 'ready', { sources: x.sources }); }}>{x.question}<small>дайын жауап</small></button>)}{TRY.map((x) => <button key={x} onClick={() => { wake(); void submit(x, { deep }); }}>{x}</button>)}</div>
        <p className="note">{brainy ? (live === 'yes' ? 'Кез келген сұрақты қойыңыз: Claude жауап жазып, керек модельді өзі таңдайды не жаңасын құрады. Бірінші сұрақта рұқсат сұралады, жауап сіздің Claude аккаунтыңыздың лимитінен алынады.' : 'Кез келген сұрақты қойыңыз: Claude жауап жазып, 3D модельмен көрсетеді.') : live === 'load' ? 'Claude қосылып жатыр…' : <>Бұл бетте ұстаз конспект пен 3D кітапханадан жауап береді.{LIVE && <> Кез келген сұраққа жауап алу үшін <a href={LIVE} target="_blank" rel="noreferrer">Claude нұсқасын ашыңыз</a>.</>}</>}</p></div>
      <Shelf onPick={(m: ModelInfo) => { wake(); show(m.names.kk, { title: m.names.kk.slice(0, 120), sure: 'high', shots: tour(m) }, 'ready', {}, false); }} />
      {hist.length > 0 && <details className="hist"><summary>Соңғы сұрақтар ({hist.length}). Қайта көру тегін</summary><ul>{hist.map((h) => <li key={h.id}><button onClick={() => { wake(); replay(h); }}>{h.q}<small>{SHORT[h.from]}{h.usd ? `, ${money(h.usd)}` : ''}</small></button></li>)}</ul><button className="ghost" onClick={() => setHist(clearHistory())}>Тізімді тазалау</button></details>}
      <details className="tune" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}><summary>Баптау</summary>
        <label className="switch"><input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} />Терең түсіндір: ұзағырақ жауап, күштірек модель</label>
        <label className="switch"><input type="checkbox" checked={snd} onChange={(e) => { sound.set(e.target.checked); setSnd(e.target.checked); }} />Ұстаздың даусы</label>
        <div className="seg" role="group" aria-label="3D сапасы">{([[null, 'Өзі таңдасын'], ['low', 'Жеңіл'], ['high', 'Жоғары']] as const).map(([k, t]) => <button key={t} aria-pressed={quality === k} onClick={() => q(k)}>{t}</button>)}</div>
        {u ? <dl className="cost"><dt>Бүгінгі сұрақ</dt><dd>{u.questions} / {u.perDay}</dd><dt>Токен: кіріс, кэш, шығыс</dt><dd>{(u.input + u.cacheWrite).toLocaleString('ru')}, {u.cacheRead.toLocaleString('ru')}, {u.output.toLocaleString('ru')}</dd><dt>Claude шығыны</dt><dd>шамамен {u.usd.toFixed(3).replace('.', ',')} $ / {u.usdPerDay} $</dd><dt>Дауысқа айналған әріп</dt><dd>{u.chars.toLocaleString('ru')}</dd></dl> : null}
      </details>
    </section>
  );
}
/** Силлабустың барлық сұрағы, пән бойынша. */
function Syllabus({ onPick }: { onPick: (t: TopicRef) => void }) {
  const { subject } = useStore(), [all, setAll] = useState(false), list = TOPICS.filter((t) => t.subject === subject);
  return <section className="syl"><h2>Барлық сұрақ: {TOPICS.length}</h2><p className="note">Сұрақты бассаңыз, мұғалім толық, оңай тілмен түсіндіреді.</p><div className="chips" role="group" aria-label="Пән">{index.map((s) => <button key={s.id} aria-pressed={s.id === subject} onClick={() => { setState({ subject: s.id }); setAll(false); }}>{s.name}</button>)}</div><ol>{(all ? list : list.slice(0, 10)).map((t) => <li key={t.id}><button onClick={() => onPick(t)}>{t.official}</button></li>)}</ol>{!all && list.length > 10 && <button className="ghost wide" onClick={() => setAll(true)}>Қалған {list.length - 10} сұрақты көрсету</button>}</section>;
}
const TRY = ['Жүрек қалай соғады?', 'Кариес қалай пайда болады?', 'ДНҚ қалай көшіріледі?', 'Инсулин қалай әсер етеді?', 'Үшкіл жүйке қайда?', 'Иммундық жасуша вирусты қалай таниды?'];
const toTopic = (id: string, tab: 'memo' | 'test') => { const s = index.find((x) => x.topics.some((t) => t.id === id)); if (!s) return; setState({ subject: s.id as SubjectId }); go(tab === 'memo' ? `memo/${id}/notes` : `test/${id}`); };
function Check({ c, onShow, say }: { c: NonNullable<Answer['check']>; onShow: () => void; say: (t: string) => void }) {
  const [on, setOn] = useState(false); const once = useRef(false); useEffect(() => { if (!once.current) { once.current = true; say(c.question); } }, [c, say]);
  return <div className="checkq"><b>{c.question}</b>{on ? <p>{c.answer}</p> : <button className="primary" onClick={() => { setOn(true); onShow(); say(c.answer); }}>Жауабын көрсет</button>}</div>;
}
