import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { index, items, source, topicMeta, topicWords } from '../lib/content.ts';
import { go } from '../lib/router.ts';
import { mastered, shuffle } from '../lib/srs.ts';
import { setState, useStore, type SubjectId } from '../lib/store.ts';
import { useSpeech } from '../lib/hooks.ts';

export function SubjectPicker() {
  const { subject } = useStore();
  return (
    <label className="subject-pick"><span className="sr">Пән</span>
      <select value={subject} onChange={(e) => setState({ subject: e.target.value as SubjectId })}>
        {index.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </label>
  );
}
export function Head({ title, back, children }: { title: string; back?: string; children?: ReactNode }) {
  return <header className="head">{back && <button className="back" onClick={() => go(back)} aria-label="Артқа">←</button>}<h1>{title}</h1>{children}</header>;
}
export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return <div className="tabs" role="group" aria-label={label}>{options.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>;
}
export function Sources({ ids, verified }: { ids: string[]; verified: boolean }) {
  const list = ids.map(source).filter((s) => !!s);
  return (
    <div className="sources">
      {!verified && <b className="unv">Тексерілмеген</b>}
      {list.length > 0 && <details><summary>Дереккөз: {list.length}</summary><ul>{list.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a><small>Қаралған күні: {s.opened}{s.note ? `. ${s.note}` : ''}</small></li>)}</ul></details>}
    </div>
  );
}

const TOOTH_UP = 'M7 40C4 28 9 8 12 8s3 12 6 12S21 8 24 8s8 20 5 32c-2 9-20 9-22 0Z';
const TOOTH_LOW = 'M7 12c2-9 20-9 22 0 3 12-2 32-5 32s-3-12-6-12-3 12-6 12S4 24 7 12Z';
/** Тіс формуласы: әр тіс – бір тақырып, бекіген үлесіне қарай толады. */
export function Odontogram({ subject, base }: { subject: SubjectId; base: string }) {
  const { recs } = useStore();
  const share = useMemo(() => {
    const m: Record<string, [number, number]> = {};
    for (const i of items(subject)) { const c = (m[i.topicId] ??= [0, 0]); c[1]++; if (mastered(recs[i.id])) c[0]++; else if (recs[i.id]?.ok) c[0] += 0.4; }
    return m;
  }, [subject, recs]);
  const topics = index.find((s) => s.id === subject)!.topics;
  const half = topics.length > 16 ? 16 : 8;
  return (
    <div className="odonto">{topics.map((t, i) => {
      const up = i < half, [a, b] = share[t.id] ?? [0, 1], p = a / b, id = `f-${t.id}`, h = p * 40;
      return (
        <button key={t.id} onClick={() => go(`${base}/${t.id}`)} aria-label={`${i + 1}. ${t.title}, ${Math.round(p * 100)}%`} title={t.title}>
          <svg viewBox="0 0 36 52" aria-hidden="true"><clipPath id={id}><path d={up ? TOOTH_UP : TOOTH_LOW} /></clipPath><path d={up ? TOOTH_UP : TOOTH_LOW} className="t-bg" /><rect x="0" width="36" y={up ? 48 - h : 4} height={h} clipPath={`url(#${id})`} className="t-fill" /><path d={up ? TOOTH_UP : TOOTH_LOW} className="t-line" /></svg>
          <span>{i + 1}</span>
        </button>);
    })}</div>
  );
}
export function TopicList({ subject, base }: { subject: SubjectId; base: string }) {
  const topics = index.find((s) => s.id === subject)!.topics;
  return <ol className="topic-list">{topics.map((t, i) => <li key={t.id}><button onClick={() => go(`${base}/${t.id}`)}><i>{i + 1}</i><span>{t.title}<small>{t.room}</small></span></button></li>)}</ol>;
}
export function TopicSelect({ subject, value, onChange }: { subject: SubjectId; value: string; onChange: (v: string) => void }) {
  return <label className="field"><span>Тақырып</span><select value={value} onChange={(e) => onChange(e.target.value)}><option value="">Барлығы</option>{index.find((s) => s.id === subject)!.topics.map((t, i) => <option key={t.id} value={t.id}>{i + 1}. {t.title}</option>)}</select></label>;
}
export function Table({ rows }: { rows: string[][] }) {
  return <div className="table"><table><thead><tr>{rows[0].map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody>{rows.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
}
/** Жауап жолағы: жазуға да, айтуға да болады. about – сұрақтың нөмірі: құлақ сол тақырыптың сөздерін күтеді. */
export function AnswerBox({ value, onChange, label, rows = 6, about }: { value: string; onChange: (v: string) => void; label: string; rows?: number; about?: string }) {
  const now = useRef(value); useEffect(() => { now.current = value; });
  const mic = useSpeech((t) => { const v = now.current ? `${now.current} ${t}` : t; now.current = v; onChange(v); }, about ? () => topicWords(about) : undefined);
  return (
    <div className="answer">
      <textarea aria-label={label} rows={rows} value={mic.part ? `${value}${value ? ' ' : ''}${mic.part}` : value} onChange={(e) => onChange(e.target.value)} placeholder="Жауабыңыз" />
      {mic.way
        ? <><button className={mic.on ? 'primary' : 'ghost'} onClick={mic.toggle} aria-pressed={mic.on}>{!mic.on ? 'Дауыспен айту' : mic.ready ? 'Тыңдап тұр. Тоқтату' : 'Құлақ қосылып жатыр…'}</button><small role="status">{mic.on && !mic.ready && mic.way === 'device' ? `Қазақша тану моделі жүктеліп жатыр: бірінші рет қана, шамамен 60 МБ. Дайыны: ${mic.percent}%. «Тыңдап тұр» деп шыққанда айтыңыз.` : mic.way === 'device' ? 'Дауысыңыз осы құрылғының ішінде танылады, ешқайда жіберілмейді.' : 'Дауысты браузердің өз қызметі мәтінге айналдырады, оған интернет керек болуы мүмкін. Қолданба дауысты сақтамайды.'}</small></>
        : <small>Дауыспен айту үшін пернетақтадағы диктовканы (микрофон белгісі) қолданыңыз.</small>}
      {mic.error && <p className="warn" role="alert">{mic.error}</p>}
    </div>
  );
}
export const useShuffled = <T,>(key: string, list: readonly T[]) => {
  const [s, set] = useState(() => ({ key, v: shuffle(list) }));
  if (s.key !== key) { const v = { key, v: shuffle(list) }; set(v); return v.v; }
  return s.v;
};
export const topicTitle = (id: string) => topicMeta(id).title;
/** Аяқталмаған жұмысқа қайту. */
export const Again = ({ title, note, act = 'Жалғастыру', onGo }: { title: string; note: string; act?: string; onGo: () => void }) => <button className="again-card" onClick={onGo}><span><b>{title}</b><small>{note}</small></span><em>{act}</em></button>;
