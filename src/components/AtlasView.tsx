import { useState } from 'react';
import type { FlowScheme, PinScheme, Scheme, StepScheme } from '../atlas/types.ts';
import { images } from '../lib/content.ts';
import { shuffle } from '../lib/srs.ts';
import { Sources, Tabs, useShuffled } from './ui.tsx';

const Art = ({ s }: { s: PinScheme }) => <>{s.image && <image href={images[s.image]} width={s.w} height={s.h} />}{s.art}</>;
/** Тізімдегі шағын көрініс: сол суреттің өзі, белгісіз. */
export function Thumb({ s }: { s: Scheme }) {
  return <span className="thumb" aria-hidden>{s.kind === 'steps' ? <img src={images[s.frames[0].image]} alt="" loading="lazy" /> : s.kind === 'flow' ? <FlowCanvas s={s} /> : <svg viewBox={`0 0 ${s.w} ${s.h}`}><Art s={s} /></svg>}</span>;
}
/** Суретті басқанда ең жақын белгіні табады: ұсақ нысанаға дәл тигізудің қажеті жоқ. */
export function PinCanvas({ s, hide, picked, answer, onPick, active, asking }: { s: PinScheme; hide: boolean; picked?: string; answer?: string; onPick: (id: string) => void; active?: string; asking?: boolean }) {
  const k = s.w / 360;
  return (
    <svg className="atlas" viewBox={`0 0 ${s.w} ${s.h}`} role="group" aria-label={s.title} data-hide={hide || undefined}
      onClick={(e) => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
        let best = '', d = (30 * k) ** 2;
        for (const l of s.labels) { const q = Math.min((l.x - p.x) ** 2 + (l.y - p.y) ** 2, (l.x + (l.dx ?? 0) - p.x) ** 2 + (l.y + (l.dy ?? 0) - p.y) ** 2); if (q < d) { d = q; best = l.id; } }
        if (best) onPick(best);
      }}>
      <Art s={s} />
      {hide && s.covers?.map(([x, y, w, h, a], i) => <rect key={i} x={x - w / 2} y={y - h / 2} width={w} height={h} transform={`rotate(${a} ${x} ${y})`} className="a-cover" />)}
      {s.labels.map((l, i) => {
        const st = answer ? (l.id === answer ? ' ok' : l.id === picked ? ' bad' : '') : active === l.id ? ' on' : '';
        const x = l.x + (l.dx ?? 0), y = l.y + (l.dy ?? 0);
        return (
          <g key={l.id} className={`apin${st}`} role="button" tabIndex={0} aria-label={asking ? `${i + 1}-белгі` : l.kz} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(l.id); } }}>
            {(l.dx || l.dy) && <><line x1={l.x} y1={l.y} x2={x} y2={y} strokeWidth={1.4 * k} /><circle cx={l.x} cy={l.y} r={2 * k} /></>}<circle cx={x} cy={y} r={9.5 * k} /><text x={x} y={y + 4 * k} fontSize={11 * k} textAnchor="middle">{i + 1}</text>
          </g>);
      })}
    </svg>
  );
}

const LINE = 15;
const wrap = (t: string, w: number) => { const max = Math.max(6, Math.floor((w - 10) / 6.7)); const out: string[] = []; for (const x of t.split(' ')) { const l = out.at(-1); if (l !== undefined && (l + ' ' + x).length <= max) out[out.length - 1] = `${l} ${x}`; else out.push(x); } return out; };
export function FlowCanvas({ s, mask, onPick }: { s: FlowScheme; mask?: string; onPick?: (id: string) => void }) {
  const at = Object.fromEntries(s.nodes.map((n) => [n.id, n]));
  const size = (id: string) => { const n = at[id], w = n.w ?? 110; return { w, h: wrap(n.t, w).length * LINE + 11 }; };
  const edgePoint = (from: string, to: string) => { const a = at[from], b = at[to], { w, h } = size(from); const dx = b.x - a.x, dy = b.y - a.y; const r = Math.min(dx ? (w / 2 + 3) / Math.abs(dx) : 9, dy ? (h / 2 + 3) / Math.abs(dy) : 9); return [a.x + dx * r, a.y + dy * r]; };
  return (
    <svg className="atlas flow" viewBox={`0 0 ${s.w} ${s.h}`} role="img" aria-label={s.title}>
      <defs><marker id={`ar-${s.id}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8Z" className="f-head" /></marker></defs>
      {s.edges.map((e, i) => { const [x1, y1] = edgePoint(e.from, e.to), [x2, y2] = edgePoint(e.to, e.from); const b = e.bend ?? 0, l = Math.hypot(x2 - x1, y2 - y1) || 1, mx = (x1 + x2) / 2 + ((y2 - y1) / l) * b, my = (y1 + y2) / 2 - ((x2 - x1) / l) * b; return <path key={i} d={`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`} className={`f-edge${e.dash ? ' f-dash' : ''}`} markerEnd={`url(#ar-${s.id})`} />; })}
      {s.nodes.map((n) => { const { w, h } = size(n.id), ls = wrap(n.t, w); return <g key={n.id}><rect x={n.x - w / 2} y={n.y - h / 2} width={w} height={h} rx="9" className={`f-node f-t${n.tone ?? 0}`} />{ls.map((l, i) => <text key={i} x={n.x} y={n.y - ((ls.length - 1) * LINE) / 2 + i * LINE + 4.5} textAnchor="middle" className="f-text">{l}</text>)}</g>; })}
      {s.edges.filter((e) => e.t).map((e, i) => {
        const a = at[e.from], b = at[e.to], hid = mask !== undefined && mask === e.id, t = hid ? '?' : e.t!;
        const ls = wrap(t, 152), w = hid ? 40 : Math.max(...ls.map((l) => l.length)) * 6.4 + 8, h = ls.length * 13 + 4, x = e.lx ?? (a.x + b.x) / 2, y = e.ly ?? (a.y + b.y) / 2;
        return <g key={i} className={hid ? 'f-mask' : 'f-enz'} onClick={() => e.id && onPick?.(e.id)}><rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="6" />{ls.map((l, j) => <text key={j} x={x} y={y - ((ls.length - 1) * 13) / 2 + j * 13 + 4} textAnchor="middle">{l}</text>)}</g>;
      })}
    </svg>
  );
}
export const flowOptions = (s: FlowScheme, id: string) => { const all = s.edges.filter((e) => e.id); return shuffle([id, ...shuffle(all.map((e) => e.id!).filter((x) => x !== id)).slice(0, 3)]); };

function Steps({ s }: { s: StepScheme }) {
  const [i, set] = useState(0), f = s.frames[i];
  return (
    <div>
      <img key={i} className="atlas step-in" src={images[f.image]} width={s.w} height={s.h} alt={f.t} />{s.frames[i + 1] && <img hidden src={images[s.frames[i + 1].image]} alt="" />}
      <div className="step-cap" aria-live="polite"><b>{i + 1}. {f.t}</b><p>{f.d}</p></div>
      <input type="range" min={0} max={s.frames.length - 1} value={i} onChange={(e) => set(+e.target.value)} aria-label="Қадам" />
      <div className="row"><button className="ghost" disabled={!i} onClick={() => set(i - 1)}>Алдыңғы</button><button className="primary" disabled={i === s.frames.length - 1} onClick={() => set(i + 1)}>Келесі қадам</button></div>
    </div>
  );
}
function PinStudy({ s }: { s: PinScheme }) {
  const [on, set] = useState('');
  return <><PinCanvas s={s} hide={false} active={on} onPick={set} /><ol className="legend">{s.labels.map((l) => <li key={l.id}><button aria-pressed={on === l.id} onClick={() => set(l.id)}><b>{l.kz}</b>{l.la && <i lang="la"> {l.la}</i>}{l.info && <small>{l.info}</small>}</button></li>)}</ol></>;
}
function PinQuiz({ s, again }: { s: PinScheme; again: () => void }) {
  const order = useShuffled(s.id, s.labels);
  const [i, setI] = useState(0), [picked, pick] = useState(''), [good, setGood] = useState(0);
  if (i >= order.length) return <Result good={good} all={order.length} again={again} />;
  const q = order[i];
  return <>
    <p className="ask" aria-live="polite">Табыңыз: <b>{q.kz}</b>{q.la && <i lang="la"> {q.la}</i>} <small>{i + 1}/{order.length}</small></p>
    <PinCanvas s={s} hide asking picked={picked} answer={picked ? q.id : undefined} onPick={(id) => { if (picked) return; pick(id); if (id === q.id) setGood(good + 1); }} />
    {picked && <><p className={picked === q.id ? 'good' : 'bad'}>{picked === q.id ? 'Дұрыс.' : `Қате: сіз «${s.labels.find((l) => l.id === picked)!.kz}» белгісін бастыңыз.`} {q.info}</p><button className="primary wide" onClick={() => { pick(''); setI(i + 1); }}>Келесі</button></>}
  </>;
}
function FlowQuiz({ s, again }: { s: FlowScheme; again: () => void }) {
  const order = useShuffled(s.id, s.edges.filter((e) => e.id));
  const [i, setI] = useState(0), [picked, pick] = useState(''), [good, setGood] = useState(0);
  const opts = useShuffled(`${s.id}${i}`, i < order.length ? flowOptions(s, order[i].id!) : []);
  if (i >= order.length) return <Result good={good} all={order.length} again={again} />;
  const q = order[i];
  return <>
    <p className="ask">Жасырылған буын қайсы? <small>{i + 1}/{order.length}</small></p>
    <FlowCanvas s={s} mask={picked ? undefined : q.id} />
    <div className="options">{opts.map((id) => <button key={id} disabled={!!picked} className={picked ? (id === q.id ? 'ok' : id === picked ? 'no' : '') : ''} onClick={() => { pick(id); if (id === q.id) setGood(good + 1); }}>{s.edges.find((e) => e.id === id)!.t}</button>)}</div>
    {picked && <button className="primary wide" onClick={() => { pick(''); setI(i + 1); }}>Келесі</button>}
  </>;
}
const Result = ({ good, all, again }: { good: number; all: number; again: () => void }) => <div className="panel"><p className="big">{good} / {all}</p><p>{good === all ? 'Бәрі дұрыс.' : 'Қателескен жерлерді «Көру» режимінде қайта қараңыз.'}</p><button className="primary wide" onClick={again}>Қайта өту</button></div>;

export function AtlasView({ s }: { s: Scheme }) {
  const [mode, setMode] = useState<'see' | 'find'>('see'), [run, setRun] = useState(0);
  const again = () => setRun(run + 1);
  return (
    <section className="atlas-box">
      <h2>{s.title}</h2>
      {s.kind !== 'steps' && (s.kind === 'pins' || s.edges.some((e) => e.id)) && <Tabs label="Режим" value={mode} onChange={setMode} options={[['see', 'Көру'], ['find', 'Атын тап']]} />}
      {s.kind === 'steps' ? <Steps s={s} /> : mode === 'see' ? (s.kind === 'pins' ? <PinStudy s={s} /> : <FlowCanvas s={s} />) : s.kind === 'pins' ? <PinQuiz key={run} s={s} again={again} /> : <FlowQuiz key={run} s={s} again={again} />}
      {s.note && mode === 'see' && <p className="note">{s.note}</p>}
      <Sources ids={s.sources} verified={s.sources.length > 0} />
    </section>
  );
}
