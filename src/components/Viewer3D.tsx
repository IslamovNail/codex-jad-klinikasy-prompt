import { useEffect, useRef, useState } from 'react';
import { layout } from '../lib/labels.ts';
import { modelDef, modelSources, type LabelDef } from '../three/models.ts';
import { canWebGL } from '../lib/device.ts';
import { Turnable, Viewer, type LabelPos, type Mode, type Model } from '../three/viewer.ts';

const NEXT: Record<Mode, Mode> = { show: 'ghost', ghost: 'hide', hide: 'show' }, MODE: Record<Mode, string> = { show: 'көрінеді', ghost: 'мөлдір', hide: 'жасырын' };
type Panel = 'view' | 'parts' | 'cut' | 'tap' | null;

export function Viewer3D({ id }: { id: string }) {
  const def = modelDef(id)!, cv = useRef<HTMLCanvasElement>(null), wrap = useRef<HTMLDivElement>(null), ref = useRef<{ v: Viewer; m: Model; t: Turnable } | null>(null);
  const [pct, setPct] = useState(0), [state, setState] = useState<'load' | 'ok' | 'fail'>(() => (canWebGL() ? 'load' : 'fail')), [panel, setPanel] = useState<Panel>(null), [names, setNames] = useState(true), [pos, setPos] = useState<LabelPos[]>([]), [sel, setSel] = useState<LabelDef | null>(null), [modes, setModes] = useState<Record<string, Mode>>(() => Object.fromEntries(def.parts.map((p) => [p.id, p.off ? 'hide' : 'show']))), [cut, setCut] = useState<{ id: string; pos: number } | null>(null), [ex, setEx] = useState(0), [st, setSt] = useState(def.states?.[0].id ?? ''), [low, setLow] = useState(false), [ask, setAsk] = useState<{ l: LabelDef; res: '' | 'ok' | 'no' } | null>(null), [size, setSize] = useState({ w: 360, h: 420 });
  const askRef = useRef(ask); askRef.current = ask;

  useEffect(() => {
    if (state === 'fail' || !cv.current) return; const v = new Viewer(cv.current), t = new Turnable('model'); v.turn = [t]; v.scene.add(t.root); setLow(v.quality === 'low');
    const d = 40, fit = () => { const vis = 2 * d * Math.tan((12 * Math.PI) / 180), k = def.radius * 2.12; v.fit = (vis * Math.min(1, v.w / v.h)) / k; setSize({ w: v.w, h: v.h }); };
    v.camera.position.set(0, 0, d); v.camera.near = d - def.radius * 3; v.camera.far = d + def.radius * 4; const r = def.radius; v.key.position.set(-r * 2.2, r * 3.4, r * 3.2); Object.assign(v.key.shadow.camera, { left: -r * 1.4, right: r * 1.4, top: r * 1.4, bottom: -r * 1.4, near: r, far: r * 9 }); v.key.shadow.camera.updateProjectionMatrix(); v.key.shadow.normalBias = .006 * r;
    v.onResize = fit; fit(); v.onLabels = setPos; const home = () => { v.look(t, def.start, def.startUp); v.reset(); }; v.onHome = home; v.look(t, def.start, def.startUp ?? [0, 1, 0], true); void v.environment(def.dark ? 'steel' : 'studio').catch(() => { }); let live = true;
    v.load(def, t, (p) => live && setPct(Math.round(p * 100))).then((m) => {
      if (!live) return; ref.current = { v, m, t }; setState('ok'); (window as unknown as { __v3d?: unknown }).__v3d = ref.current;
      v.onTap = (hit) => {
        if (!hit) { setSel(null); return; } const part = hit.object.userData.part as string, p = m.group.worldToLocal(hit.point.clone()).sub(m.parts.get(part)!.mesh.position), base = (q: string) => q.replace(/_(prep|caries)$/, ''), a = askRef.current;
        let best: LabelDef | null = null, bd = 1e9; for (const l of def.labels) { const an = m.anchors.get(l.id); if (!an || base(l.part) !== base(part)) continue; const dd = an.distanceTo(p) / (l.tapR ?? 1e3); if (dd < bd && (!l.tapR || dd < 1)) { bd = dd; best = l; } }
        if (a) { const an = m.anchors.get(a.l.id), ok = !!an && base(a.l.part) === base(part) && an.distanceTo(p) < (a.l.tapR ?? 1e9) * 1.15; setAsk({ l: a.l, res: ok ? 'ok' : 'no' }); return; } setSel(best);
      };
    }).catch(() => live && setState('fail'));
    return () => { live = false; ref.current = null; v.dispose(); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = ref.current, mode = (pid: string, x: Mode) => { r?.v.setMode(r.m, pid, x); setModes((o) => ({ ...o, [pid]: x })); };
  useEffect(() => { const k = ref.current; if (!k) return; const core = (q: string) => q.replace(/_(prep|caries)$/, ''); k.v.labels = names && !ask ? def.labels.flatMap((l) => { const p = def.parts.find((q) => core(q.id) === core(l.part) && modes[q.id] === 'show'); return p && k.m.anchors.has(l.id) ? [{ model: k.m, def: { ...l, part: p.id } }] : []; }) : []; if (!k.v.labels.length) setPos([]); k.v.invalidate(); }, [names, ask, modes, state, def]);
  useEffect(() => { const k = ref.current; if (!k) return; const c = cut && def.cuts.find((x) => x.id === cut.id); k.v.setClip(k.m, c ? c.n : null, cut?.pos ?? 1); }, [cut, modes, state, def]);
  useEffect(() => { const k = ref.current; if (k) k.v.explode(k.m, ex); }, [ex, state]);
  useEffect(() => { const k = ref.current; if (k) k.v.highlight(k.m, sel?.part ?? null); }, [sel]);
  const only = (list: string[]) => def.parts.forEach((p) => mode(p.id, list.includes(p.id) ? 'show' : 'hide')), nextAsk = () => { const l = def.tap.filter((x) => x !== ask?.l.id && modes[def.labels.find((q) => q.id === x)!.part] !== 'hide'), n = l[Math.floor(Math.random() * l.length)]; setSel(null); if (n) setAsk({ l: def.labels.find((q) => q.id === n)!, res: '' }); };
  const open = (p: Panel) => { setPanel(panel === p ? null : p); if (p === 'tap' && panel !== 'tap') nextAsk(); else setAsk(null); };
  const boxes = layout(pos, def.labels, size.w, size.h), src = sel?.src ? modelSources[sel.src] : null, shown = def.parts.filter((p) => !def.states || def.states.find((s) => s.id === st)!.show.includes(p.id));

  return (
    <div className="v3">
      <div className={def.dark ? 'v3-stage steel' : 'v3-stage'} ref={wrap}>
        {state === 'fail' ? <figure className="v3-flat"><img src={`${import.meta.env.BASE_URL}models/${id}.webp`} alt={`${def.title}: дайын сурет`} /><figcaption>Бұл құрылғыда 3D ашылмады. Төменде белгілердің тізімі бар.</figcaption></figure> : <canvas ref={cv} aria-label={`${def.title}, 3D модель. Саусақпен не жебе пернелермен айналдырыңыз.`} />}
        {state === 'load' && <div className="v3-load" role="status"><b>{pct}%</b><progress max={100} value={pct} /><span>{def.title}</span></div>}
        {state === 'ok' && <>
          <svg className="v3-lines" aria-hidden="true">{boxes.map((b) => <g key={b.id}><path d={`M${b.ax} ${b.ay}L${b.px} ${b.py}`} /><circle cx={b.ax} cy={b.ay} r="3" /></g>)}</svg>
          {boxes.map((b) => <button key={b.id} className={`v3-label ${sel?.id === b.id ? 'on' : ''}`} style={{ top: b.top, [b.side]: 6 }} onClick={() => setSel(def.labels.find((l) => l.id === b.id)!)}>{b.name}</button>)}
          <button className="v3-reset" onClick={() => { r!.v.onHome!(); setEx(0); setCut(null); }}>Бастапқы қалып</button>
        </>}
      </div>
      {state === 'ok' && <>
        <div className="v3-bar" role="group" aria-label="Модельді басқару">{([['view', 'Көрініс'], ['parts', 'Қабаттар'], ['cut', 'Кесу'], ['tap', 'Атын тап']] as [Panel, string][]).map(([p, t]) => <button key={p} aria-pressed={panel === p} onClick={() => open(p)}>{t}</button>)}</div>
        {panel === 'view' && <div className="v3-panel"><div className="chips">{def.views.map((w) => <button key={w.id} onClick={() => r!.v.look(r!.t, w.dir, w.up)}>{w.name}</button>)}</div><label className="v3-check"><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} /> Атауларын көрсету</label><label className="v3-check"><input type="checkbox" checked={low} onChange={(e) => { setLow(e.target.checked); r!.v.setQuality(e.target.checked ? 'low' : 'high'); }} /> Жеңіл режим (баяу телефонға)</label></div>}
        {panel === 'parts' && <div className="v3-panel">
          {def.states && <div className="chips">{def.states.map((s) => <button key={s.id} aria-pressed={st === s.id} onClick={() => { setSt(s.id); setSel(null); only(s.show); }}>{s.name}</button>)}</div>}
          <ul className="v3-parts">{shown.map((p) => <li key={p.id}><button onClick={() => mode(p.id, NEXT[modes[p.id]])} className={`m-${modes[p.id]}`}><span>{p.name}</span><small>{MODE[modes[p.id]]}</small></button><button className="v3-only" onClick={() => only([p.id])} aria-label={`Тек ${p.name}`}>Жалғыз</button></li>)}</ul>
          <button className="ghost" onClick={() => only(shown.map((p) => p.id))}>Бәрін көрсету</button>
          <label className="v3-range"><span>Бөлшектеу</span><input type="range" min={0} max={1} step={.01} value={ex} onChange={(e) => { setEx(+e.target.value); if (+e.target.value > .02 && r!.v.zoomTo > .78) r!.v.setZoom(.74); }} /></label>
        </div>}
        {panel === 'cut' && <div className="v3-panel"><div className="chips">{def.cuts.map((c) => <button key={c.id} aria-pressed={cut?.id === c.id} onClick={() => setCut({ id: c.id, pos: cut?.pos ?? .52 })}>{c.name}</button>)}<button aria-pressed={!cut} onClick={() => setCut(null)}>Бүтін</button></div>{cut && <label className="v3-range"><span>Қима орны</span><input type="range" min={0.02} max={1} step={.004} value={cut.pos} onChange={(e) => setCut({ ...cut, pos: +e.target.value })} /></label>}</div>}
        {panel === 'tap' && ask && <div className="v3-panel" role="status"><p className="q">{ask.l.name} – осыны модельден түртіңіз.</p>{ask.res === 'ok' && <p className="good"><b>Дұрыс.</b> {ask.l.note}</p>}{ask.res === 'no' && <p className="bad"><b>Бұл емес.</b> Айналдырып, қайта іздеңіз.</p>}<button className="primary" onClick={nextAsk}>{ask.res === 'ok' ? 'Келесі' : 'Басқасын сұра'}</button></div>}
        {sel && <div className="v3-note" role="status"><b>{sel.name}</b>{sel.latin && <i lang="la"> {sel.latin}</i>}<p>{sel.note}</p>{src ? <small>Дереккөз: <a href={src.url} target="_blank" rel="noreferrer">{src.title}</a></small> : <b className="unv">Тексерілмеген</b>}</div>}
      </>}
      {state === 'fail' && <dl className="terms">{def.labels.map((l) => <div key={l.id}><dt>{l.name}{l.latin && <i lang="la"> ({l.latin})</i>}</dt><dd>{l.note}</dd></div>)}</dl>}
      <details className="v3-about"><summary>Модель туралы</summary><ul>{def.notes.map((n) => <li key={n}>{n}</li>)}</ul></details>
    </div>
  );
}
