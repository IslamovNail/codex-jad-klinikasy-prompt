import { useEffect, useRef, useState } from 'react';

/** Нақты уақытқа сүйенген кері санақ: қойынды ұйықтап қалса да дұрыс көрсетеді. */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void): number {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    if (!running) return;
    const until = Date.now() + seconds * 1000;
    const tick = () => { const l = Math.max(0, Math.ceil((until - Date.now()) / 1000)); setLeft(l); if (l === 0) { clearInterval(id); end.current(); } };
    const id = setInterval(tick, 250); tick();
    return () => clearInterval(id);
  }, [seconds, running]);
  return left;
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

interface Rec { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null }
const Ctor = (): (new () => Rec) | undefined => { const w = window as unknown as Record<string, new () => Rec>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
export const speechAvailable = () => !!Ctor();
export function useSpeech(onText: (t: string) => void) {
  const [on, setOn] = useState(false), [error, setError] = useState('');
  const rec = useRef<Rec | null>(null), cb = useRef(onText);
  useEffect(() => { cb.current = onText; });
  useEffect(() => () => rec.current?.abort(), []);
  const toggle = () => {
    if (on) { rec.current?.stop(); return; }
    const C = Ctor(); if (!C) return;
    const r = new C(); r.lang = 'kk-KZ'; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) cb.current(e.results[i][0].transcript); };
    r.onend = () => setOn(false);
    r.onerror = (e) => { setOn(false); setError(e.error === 'not-allowed' ? 'Микрофонға рұқсат берілмеді.' : 'Дауыс танылмады. Пернетақтадағы диктовканы қолданыңыз.'); };
    setError(''); rec.current = r;
    try { r.start(); setOn(true); } catch { setError('Микрофон қосылмады.'); }
  };
  return { on, error, toggle };
}
