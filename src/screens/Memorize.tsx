import { useEffect, useState } from 'react';
import { AtlasView } from '../components/AtlasView.tsx';
import { Grades, LocusCard, roomNo } from '../components/Locus.tsx';
import { PEGS, Room } from '../components/Room.tsx';
import { Head, Table, Tabs, Sources } from '../components/ui.tsx';
import { atlasFor, hasTopic, topic } from '../lib/content.ts';
import { drop, take, useKeep } from '../lib/resume.ts';
import { go } from '../lib/router.ts';
import { grade, useStore } from '../lib/store.ts';

export function Memorize({ path }: { path: string[] }) {
  const [id, tab = 'room'] = path; useEffect(() => { if (!id || !hasTopic(id)) go('atlas/palace'); }, [id]);
  return id && hasTopic(id) ? <TopicPage key={id} id={id} tab={tab} /> : null;
}
function TopicPage({ id, tab }: { id: string; tab: string }) {
  const t = topic(id), at = atlasFor(id);
  const options: [string, string][] = [['room', 'Бөлме'], ['notes', 'Конспект']];
  if (at.length) options.push(['atlas', 'Атлас']);
  return (
    <main>
      <Head title={t.title} back="atlas/palace" />
      <Tabs label="Бөлім" value={tab} options={options} onChange={(v) => go(`memo/${id}/${v}`)} />
      {tab === 'notes' ? <Notes id={id} /> : tab === 'atlas' && at.length ? at.map((s) => <AtlasView key={s.id} s={s} />) : <Palace id={id} />}
    </main>
  );
}
interface At { mode: 'walk' | 'hide'; i: number }
function Palace({ id }: { id: string }) {
  const t = topic(id), { recs } = useStore();
  const slot = `memo:${id}`, [was] = useState(() => take<At>(slot) ?? null), [mode, setMode] = useState<'walk' | 'hide'>(was?.mode ?? 'walk'), [i, setI] = useState<number | null>(was?.i ?? null), [open, setOpen] = useState(false);
  useKeep(slot, () => (i === null ? null : { title: t.title, note: `Жад бөлмесі, ${i + 1}/10 орын`, path: `memo/${id}/room`, data: { mode, i } satisfies At }), [mode, i]);
  const move = (n: number | null) => { if (n === null) drop(slot); setI(n); setOpen(false); };
  const next = () => move(i === null || i === 9 ? null : i + 1);
  return (
    <>
      <Tabs label="Режим" value={mode} onChange={(m) => { setMode(m); move(null); }} options={[['walk', 'Аралау'], ['hide', 'Жасыру']]} />
      {i === null ? <>
        <Room n={roomNo(id)} pins onPin={move} done={(k) => !!recs[t.loci[k].id]?.ok} label={t.room} />
        <p className="center"><b>{t.room}</b>. {mode === 'walk' ? 'Есіктен бастап сағат тілімен аралаңыз.' : 'Орынды басып, фактіні еске түсіріңіз.'}</p>
        <button className="primary wide" onClick={() => move(0)}>{mode === 'walk' ? 'Есіктен кіру' : 'Бірінші орыннан бастау'}</button>
        {t.summary.mnemonics.map(([p, list]) => <div className="mnemo" key={p}><b>{p}</b><span>{list}</span></div>)}
      </> : mode === 'walk' ? <>
        <LocusCard topicId={id} l={t.loci[i]} i={i} />
        <div className="row"><button className="ghost" onClick={() => move(i ? i - 1 : null)}>Артқа</button><button className="primary" onClick={next}>{i === 9 ? 'Бөлмеге қайту' : `Келесі: ${PEGS[i + 1].toLowerCase()}`}</button></div>
      </> : <>
        {open ? <LocusCard topicId={id} l={t.loci[i]} i={i} /> : <Room n={roomNo(id)} focus={i} label={`${i + 1}-орын: ${PEGS[i]}`} />}
        {open ? <Grades onGrade={(g) => { grade(t.loci[i].id, g); next(); }} /> : <><p className="peg big">{i + 1}</p><button className="primary wide" onClick={() => setOpen(true)}>Ашу</button><details className="hint"><summary>Сұрағын көрсету</summary><p>{t.loci[i].q}</p></details></>}
      </>}
    </>
  );
}
function Notes({ id }: { id: string }) {
  const { summary: s, sources, terms } = topic(id);
  return (
    <article className="notes">
      <ol className="keys">{s.points.map((p) => <li key={p}>{p}</li>)}</ol>
      <Table rows={s.table} />
      {s.numbers.length > 0 && <><h2>Жатталатын сандар</h2><dl className="nums">{s.numbers.map(([v, m]) => <div key={v + m}><dt>{v}</dt><dd>{m}</dd></div>)}</dl></>}
      {s.confuse.length > 0 && <><h2>Жиі шатасады</h2>{s.confuse.map(([a, b, d]) => <div className="pair" key={a + b}><b>{a}</b> мен <b>{b}</b><p>{d}</p></div>)}</>}
      {s.mnemonics.map(([p, list]) => <div className="mnemo" key={p}><b>{p}</b><span>{list}</span></div>)}
      <details><summary>Терминдер ({terms.length})</summary><dl className="terms">{terms.map((t) => <div key={t.id}><dt>{t.term}{t.latin && <i lang="la"> ({t.latin})</i>}</dt><dd>{t.def}</dd></div>)}</dl></details>
      <Sources ids={sources} verified={sources.length > 0} />
    </article>
  );
}
