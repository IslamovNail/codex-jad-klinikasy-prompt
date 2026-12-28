/** 3D сөре: дайын модельдің бәрі. Таңдалғаны сахнаға шығып, бөліктерімен таныстырылады. */
import { useMemo, useState } from 'react';
import { findModels } from '../talk/find.ts';
import { isMade, library } from '../talk/library.ts';
import type { ModelInfo } from '../talk/script.ts';

type G = 'organ' | 'process' | 'protein' | 'molecule';
const NAMES: [G, string][] = [['organ', 'Тіс пен ағза'], ['process', 'Үдеріс'], ['protein', 'Нәруыз'], ['molecule', 'Молекула']];
export const groupOf = (m: ModelInfo): G => (m.build?.kind === 'protein' ? 'protein' : m.build?.kind === 'molecule' ? 'molecule' : m.build?.kind === 'stage' ? 'process' : 'organ');
export function Shelf({ onPick }: { onPick: (m: ModelInfo) => void }) {
  const [g, setG] = useState<G>('organ'), [q, setQ] = useState(''), all = useMemo(() => library.models.filter((m) => !isMade(m.id)), []);
  const list = q.trim().length > 1 ? findModels(q, { ...library, models: all }, 12).map((x) => x.model) : all.filter((m) => groupOf(m) === g);
  return (
    <details className="shelf"><summary>3D кітапхана: {all.length} модель</summary>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Модельді іздеу" aria-label="Модельді іздеу" />
      {q.trim().length < 2 && <div className="seg four" role="group" aria-label="Түрі">{NAMES.map(([k, t]) => <button key={k} aria-pressed={g === k} onClick={() => setG(k)}>{t}</button>)}</div>}
      {list.length ? <div className="chips">{list.map((m) => <button key={m.id} onClick={() => onPick(m)}>{m.names.kk}</button>)}</div> : <p className="note">Бұл атпен модель табылмады. Сұрақ жолағына жазып көріңіз.</p>}
    </details>
  );
}
