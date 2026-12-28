/** Сөздіктегі молекулалардың формуласын тексеріп, қай химиялық тобы бар екенін library/molecule-groups.json файлына жазады. */
import { writeFileSync } from 'node:fs';
import * as O from 'openchemlib';
import { list } from '../src/talk/molecules.ts';
import { groupsOf } from '../src/three/groups.ts';

const sort = (f: string) => (f.match(/[A-Z][a-z]?\d*/g) ?? []).sort().join('');
export function groups(smiles: string): { formula: string; groups: string[] } {
  const m = O.Molecule.fromSmiles(smiles), formula = sort(m.getMolecularFormula().formula); m.addImplicitHydrogens(); m.ensureHelperArrays(O.Molecule.cHelperRings); const n = m.getAllAtoms(), el = Array.from({ length: n }, (_, i) => m.getAtomLabel(i)), ring = el.map((_, i) => m.isRingAtom(i)), bonds = Array.from({ length: m.getAllBonds() }, (_, i) => ({ a: m.getBondAtom(0, i), b: m.getBondAtom(1, i), order: Math.max(1, m.getBondOrder(i)) }));
  return { formula, groups: [...new Set(groupsOf(el, bonds, ring))].filter((g) => g && g !== 'chain').sort() };
}
export const all = () => { const bad: string[] = [], out: Record<string, string[]> = {}; for (const [id, , , f, s] of list) { const r = groups(s); if (r.formula !== sort(f)) bad.push(`${id}: жазылғаны ${sort(f)}, шыққаны ${r.formula}`); out[id] = r.groups; } return { bad, out }; };
if (process.argv[1]?.endsWith('molecules.ts')) { const { bad, out } = all(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } writeFileSync('library/molecule-groups.json', `${JSON.stringify(out)}\n`); console.log(Object.keys(out).length, 'молекула'); }
