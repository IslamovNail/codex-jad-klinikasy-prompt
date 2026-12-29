/** «Сұрағым бар»: сабақты тоқтатпай, ұстаздан кез келген нәрсені дауыспен не жазып сұрау. */
import { useEffect, useRef, useState } from 'react';
import { claude, keepQuestion, LIVE, liveAsk } from '../lib/host.ts';
import { useSpeech } from '../lib/hooks.ts';
import { sound, unlock } from '../lib/tutor.ts';
import { FAIL } from '../talk/api.ts';
import { chat, sentences, type Reply, type Turn } from '../talk/chat.ts';
import { ear } from '../talk/ear.ts';
import { kazakh } from '../talk/kazakh.ts';
import { Voice, type Track } from '../talk/voice.ts';

export interface AskAt { context: string; /** Ұстаз ауызын қимылдатсын: дыбыс басталғанда шақырылады, null – тынды. */ onVoice?: (t: Track | null, v: Voice) => void; onOpen?: () => void; onThink?: () => void }
export function AskTeacher({ context, onVoice, onOpen, onThink }: AskAt) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [turns, setTurns] = useState<(Turn & { reply: Reply })[]>([]), [live, setLive] = useState(''), [asked, setAsked] = useState(''), [busy, setBusy] = useState(false), [tts, setTts] = useState(kazakh.state);
  const [voice] = useState(() => { const v = new Voice(); v.own = true; return v; }), queue = useRef<string[]>([]), talking = useRef(false), stop = useRef<AbortController | null>(null), wait = useRef(0), cb = useRef({ onVoice, onThink }); useEffect(() => { cb.current = { onVoice, onThink }; });
  useEffect(() => () => { stop.current?.abort(); clearTimeout(wait.current); queue.current = []; voice.dispose(); }, [voice]);
  const quiet = () => { queue.current = []; talking.current = false; voice.stop(); cb.current.onVoice?.(null, voice); };
  const pump = async () => { if (talking.current) return; const s = queue.current.shift(); if (!s) { cb.current.onVoice?.(null, voice); return; } talking.current = true; const my = stop.current, t = await voice.prepare(s); if (my !== stop.current || !talking.current) return; void (queue.current[0] && voice.prepare(queue.current[0])); voice.onEnd = () => { talking.current = false; void pump(); }; voice.play(t, 1); cb.current.onVoice?.(t, voice); };
  const send = async (raw: string) => {
    const x = raw.trim().slice(0, 600); clearTimeout(wait.current); if (!x || busy) return; unlock(); voice.unlock(); if (mic.on) mic.toggle(); stop.current?.abort(); quiet(); const ac = stop.current = new AbortController(); setQ(''); setAsked(x); setLive(''); setBusy(true); cb.current.onThink?.(); let read = 0;
    const eat = (t: string, end = false) => { const [done] = sentences(t, end); for (const s of done.slice(read)) queue.current.push(s); read = Math.max(read, done.length); if (sound.on) void pump(); };
    const r = await chat(x, context, turns, (t) => { setLive(t); eat(t); }, ac.signal); if (ac.signal.aborted) return; setBusy(false); setLive(''); setTurns((l) => [...l, { q: x, a: r.text || '…', reply: r }]); if (r.text) eat(r.text, true);
  };
  const sendRef = useRef(send); useEffect(() => { sendRef.current = send; });
  // дауыспен айтқанда сөйлем біткен соң өзі жібереді
  const now = useRef(''); useEffect(() => { now.current = q; }); const mic = useSpeech((t) => { const v = now.current ? `${now.current} ${t}` : t; now.current = v; setQ(v); clearTimeout(wait.current); wait.current = window.setTimeout(() => void sendRef.current(now.current), 1600); });
  useEffect(() => { if (mic.part) clearTimeout(wait.current); }, [mic.part]);
  const begin = () => { unlock(); voice.unlock(); onOpen?.(); setOpen(true); if (sound.on) { kazakh.onState = () => setTts(kazakh.state); kazakh.start(); setTts(kazakh.state); } if (mic.way === 'device') ear.start(); };
  const close = () => { stop.current?.abort(); setBusy(false); quiet(); if (mic.on) mic.toggle(); clearTimeout(wait.current); setOpen(false); };
  if (!open) return <button className="ghost wide ask-open" onClick={begin}>Сұрағым бар: мұғалімнен сұрау</button>;
  return (
    <section className="askbox" aria-label="Мұғалімге сұрақ">
      <div className="row"><h2>Не сұрағың бар?</h2><button className="ghost" onClick={close}>Сабаққа қайту</button></div>
      {turns.map((t, i) => <div key={i} className="qa"><p className="me">{t.q}</p>{t.reply.text ? <p>{t.reply.text}</p> : <p className="warn">{t.reply.error ? FAIL[t.reply.error] ?? FAIL.busy : 'Бұл сұрақтың жауабы конспектіде жоқ.'}</p>}<small>{t.reply.from === 'claude' ? 'Claude жауабы' : t.reply.from === 'book' ? `Конспектіден алынды.${t.reply.error ? ` ${FAIL[t.reply.error] ?? FAIL.busy}` : ''}` : ''}</small></div>)}
      {busy && <div className="qa"><p className="me">{asked}</p><p aria-live="polite">{live || 'Ойланып жатырмын…'}</p></div>}
      <form className="askbar" onSubmit={(e) => { e.preventDefault(); void send(q); }}>
        <input value={mic.part ? `${q}${q ? ' ' : ''}${mic.part}` : q} onChange={(e) => { clearTimeout(wait.current); setQ(e.target.value); }} maxLength={600} placeholder={mic.on && mic.ready ? 'Тыңдап тұрмын…' : 'Кез келген сұрақ'} aria-label="Мұғалімге сұрақ" enterKeyHint="send" />
        {q.trim() && !mic.part ? <button className="mic send" aria-label="Сұрау" disabled={busy}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 12l7-7 7 7" /></svg></button> : mic.way ? <button type="button" className={mic.on ? 'mic on' : 'mic'} aria-pressed={mic.on} aria-label={mic.on ? 'Микрофонды өшіру' : 'Сұрақты дауыспен айту'} onClick={() => { quiet(); ear.exam = false; mic.toggle(); }}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button> : null}
      </form>
      {mic.on && <p className="note" role="status">{mic.ready ? 'Тыңдап тұрмын. Айтып болған соң өзім жауап беремін.' : mic.way === 'device' ? `Құлағым жүктеліп жатыр: ${mic.percent}%. Бірінші рет қана.` : 'Микрофон қосылып жатыр'}</p>}
      {mic.error && <p className="warn" role="alert">{mic.error}</p>}
      {sound.on && tts === 'load' && <p className="note" role="status">Даусым жүктеліп жатыр, бірінші рет қана. Жауабым әзірге мәтінмен шығады.</p>}
      <div className="chips">{['Түсінбедім, оңайырақ айт', 'Мысал келтір', 'Мұны қалай есте сақтаймын?', 'Емтиханда не сұрауы мүмкін?'].map((t) => <button key={t} disabled={busy} onClick={() => void send(t)}>{t}</button>)}</div>
      {!claude() && <p className="note">Бұл сайтта жауап конспектіден алынады. Claude-тың өзі ойланып, кез келген сұраққа жауап беруі үшін <a href={asked || q ? liveAsk(asked || q) : LIVE} target="_blank" rel="noreferrer" onClick={() => keepQuestion(asked || q)}>Claude мұғалімді ашыңыз</a>, сұрағыңыз бірге жіберіледі.</p>}
    </section>
  );
}
