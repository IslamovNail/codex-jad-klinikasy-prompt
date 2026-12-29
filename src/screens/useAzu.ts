import { useEffect, useRef, useState } from 'react';
import { calm, canWebGL } from '../lib/device.ts';
import { hush, knock, talk } from '../lib/tutor.ts';
import { clipOf } from '../lib/voice.ts';
import type { Action } from '../three/azu.ts';
import type { Track, Voice } from '../talk/voice.ts';
import type { Stage } from '../three/stage.ts';

/** Азу ұстаз бір өзі, модельсіз: сахнасы мен сөйлеуі. */
export function useAzu() {
  const cv = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), timer = useRef(0), turn = useRef(0), now = useRef(''), stopRef = useRef(() => {}); const [pct, setPct] = useState(0), [ready, setReady] = useState<'load' | 'ok' | 'flat'>(() => (canWebGL() ? 'load' : 'flat')), [bubble, setBubble] = useState('');
  useEffect(() => {
    let live = true; const t = ready !== 'load' ? 0 : window.setTimeout(async () => {
      try { const { Stage } = await import('../three/stage.ts'); if (!live || !cv.current) return; const s = new Stage(cv.current); stage.current = s; s.tooth.root.visible = false; s.azu.turn.root.scale.setScalar(.8); s.azu.turn.root.position.set(2.05, 3.2, 0); s.onImpact = (k) => { if (!calm()) knock(k); }; await s.load((p) => live && setPct(Math.round(p * 100)), true); if (!live) return; await s.v.environment().catch(() => { }); if (!live) return; if (s.black()) { setReady('flat'); s.dispose(); stage.current = null; return; } setReady('ok'); s.azu.play('hi', 'idle'); } catch (e) { console.error(e); if (live) setReady('flat'); }
    }, 0);
    return () => { live = false; clearTimeout(t); clearTimeout(timer.current); stopRef.current(); stage.current?.dispose(); stage.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const act = (a: Action, then: Action = 'idle') => stage.current?.azu.play(a, then);
  /** Дауысы бар сөйлемдерді айтады. shown – бұлтта тұратын мәтін. Дыбыс болмаса, ерні қимылдап, мәтін тұра тұрады. */
  const say = (parts: string[], o: { shown?: string; act?: Action; then?: Action; done?: () => void } = {}) => {
    const n = ++turn.current, list = parts.filter((p) => clipOf(p)), text = o.shown ?? parts.join(' '); setBubble(text); now.current = parts.join(' '); clearTimeout(timer.current); if (o.act) act(o.act, o.then);
    const end = () => { if (n !== turn.current) return; now.current = ''; stage.current?.azu.hush(); o.done?.(); }, mute = () => { if (n !== turn.current) return; const ms = Math.min(9000, Math.max(1500, text.length * 50)); stage.current?.azu.speak(text, ms / 1000 - .3); timer.current = window.setTimeout(end, ms); };
    hush(); if (!list.length || !talk(list, (p) => { if (n === turn.current) stage.current?.azu.voice(p); }, end, mute)) mute();
  };
  const stop = () => { turn.current++; now.current = ''; clearTimeout(timer.current); hush(); stage.current?.azu.hush(); };
  stopRef.current = stop;
  /** Дайын сөйлемді емес, Claude жауабын айтқанда: ерні мен бұлты. */
  const live = (t: Track | null, v: Voice) => { if (!t) { stage.current?.azu.hush(); stage.current?.azu.play('listen', 'listen'); return; } setBubble(t.text); stage.current?.azu.voice({ text: t.text, seconds: t.ms / 1000, level: t.level, time: () => v.time() }); };
  return { cv, live, pct, ready, bubble, say, stop, act, speaking: () => now.current };
}
