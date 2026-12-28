/** Модель id-інен сахна жасау: дайын класс, ағза, ақуыз, молекула немесе жиналған үдеріс. */
import { library } from '../talk/library.ts';
import { AnatSet } from './anat.ts';
import { MoleculeSet, ProteinSet } from './chem.ts';
import { PlaySet } from './play.ts';
import { SETS, type Scenery } from './sets.ts';
export function build(id: string, hi: boolean): Scenery | null {
  const C = SETS[id]; if (C) return new C(hi); const m = library.models.find((x) => x.id === id); if (!m?.build) return null;
  switch (m.build.kind) { case 'anat': return new AnatSet(hi, m); case 'protein': return new ProteinSet(hi, m); case 'molecule': return new MoleculeSet(hi, m); case 'stage': return new PlaySet(hi, m); }
}
