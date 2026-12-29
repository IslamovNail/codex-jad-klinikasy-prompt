import { useEffect, useRef, useState } from 'react';
import { packed } from './voice.ts';
import { ear, hasEar } from '../talk/ear.ts';
import { Mic, micWays, type Way } from '../talk/mic.ts';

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

/** Дауыспен жауап: Chrome-да браузердің өз тануы, Safari-де қолданбаның ішіндегі қазақ құлағы. */
export const speechWay = () => micWays(false);
export function useSpeech(onText: (t: string) => void, words?: () => Promise<string[]>) {
  const [on, setOn] = useState(false), [ready, setReady] = useState(false), [part, setPart] = useState(''), [percent, setPercent] = useState(ear.percent), [error, setError] = useState(''), [own, setOwn] = useState(false), way: Way | null = own ? 'device' : speechWay();
  const mic = useRef<Mic | null>(null), last = useRef(''), cb = useRef(onText); useEffect(() => { cb.current = onText; }); useEffect(() => () => mic.current?.close(), []);
  const toggle = () => {
    if (mic.current?.on) { const t = last.current; last.current = ''; setPart(''); mic.current.close(); if (t) cb.current(t); return; } if (!way) return; setError(''); if (way === 'device') { ear.exam = false; ear.onPercent = () => setPercent(ear.percent); if (words) void words().then((w) => ear.focus(w), () => { }); else ear.focus([]); }
    const say = (t: string) => { last.current = t; setPart(t); }; mic.current = new Mic(way, { state: (v) => { setOn(v); if (!v) setReady(false); }, ready: () => setReady(true), start: () => { }, level: () => { }, teacher: () => '', echo: () => say(''), partial: say, final: (t) => { say(''); cb.current(t); }, error: (t) => { const s = t.split('.')[0]; if (way === 'browser' && hasEar() && !/рұқсат/.test(t)) { setOwn(true); ear.start(); setError(`${s}. Енді қолданбаның өз құлағын қостым, «Дауыспен айту» дегенді қайта басыңыз.`); } else setError(packed ? t : /рұқсат/.test(t) ? `${s}. Мекенжай жолының жанындағы белгіден микрофонға рұқсат беріңіз.` : `${s}. Жауапты жазып қойыңыз.`); } }); void mic.current.open();
  };
  return { on, ready, part, percent, error, toggle, way };
}
