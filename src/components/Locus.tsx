import { useState } from 'react';
import type { LocusT } from '../../scripts/schema.ts';
import { index, topic } from '../lib/content.ts';
import type { Grade } from '../lib/srs.ts';
import { subjectOf } from '../lib/store.ts';
import { PEGS, Room } from './Room.tsx';
import { Sources, topicTitle } from './ui.tsx';

export const roomNo = (topicId: string) => index.find((s) => s.id === subjectOf(topicId))!.topics.findIndex((t) => t.id === topicId);
export function Grades({ onGrade }: { onGrade: (g: Grade) => void }) {
  return <div className="grades"><button className="g0" onClick={() => onGrade('forgot')}>Ұмыттым</button><button className="g1" onClick={() => onGrade('hard')}>Қиналдым</button><button className="g2" onClick={() => onGrade('knew')}>Білдім</button></div>;
}
export function LocusCard({ topicId, l, i }: { topicId: string; l: LocusT; i: number }) {
  return (
    <article className="locus">
      <Room n={roomNo(topicId)} focus={i} glyphs={l.glyphs} label={`${PEGS[i]}: ${l.image}`} />
      <p className="peg"><b>{i + 1}. {PEGS[i]}</b> {l.image}</p>
      <p className="story">{l.story}</p>
      <div className="fact"><small>{l.q}</small><b>{l.fact}</b></div>
      <Sources ids={l.sources} verified={l.verified} />
    </article>
  );
}
/** Жасыру режимі: орын мен сұрақ көрінеді, жауапты еске түсіріп ашады. Бірінші көргенде оқиға бірден ашық. */
export function LocusReview({ topicId, id, fresh, onGrade }: { topicId: string; id: string; fresh: boolean; onGrade: (g: Grade) => void }) {
  const list = topic(topicId).loci, i = list.findIndex((l) => l.id === id), l = list[i];
  const [stage, setStage] = useState<'learn' | 'ask' | 'open'>(fresh ? 'learn' : 'ask');
  return (
    <div>
      <p className="meta">{topicTitle(topicId)}</p>
      {stage === 'ask'
        ? <><Room n={roomNo(topicId)} focus={i} label={`${i + 1}-орын: ${PEGS[i]}`} /><h2 className="q">{i + 1}. {l.q}</h2><button className="primary wide" onClick={() => setStage('open')}>Ашу</button></>
        : <LocusCard topicId={topicId} l={l} i={i} />}
      {stage === 'learn' && <button className="primary wide" onClick={() => setStage('ask')}>Жасырып, тексеру</button>}
      {stage === 'open' && <Grades onGrade={onGrade} />}
    </div>
  );
}
