/** SMILES → атомдардың орны мен байланысы. openchemlib тек молекула керек болғанда жүктеледі. */
import type { ConformerGenerator as CG } from 'openchemlib';
import { groupsOf } from './groups.ts';
import { wellFormed } from '../talk/library-make.ts';
export interface Solved { atoms: { el: string; x: number; y: number; z: number; group: string }[]; bonds: { a: number; b: number; order: number }[] }
type Ocl = typeof import('openchemlib');
let ready: Promise<Ocl> | null = null;
const ocl = () => (ready ??= (async () => { const [O, r] = await Promise.all([import('openchemlib'), import('../../node_modules/openchemlib/dist/resources.json?url')]); await O.Resources.registerFromUrl(r.default); return O; })().catch((e: unknown) => { ready = null; throw e; }));

export async function solve(smiles: string): Promise<Solved> {
  if (!wellFormed(smiles)) throw new Error('smiles'); const O = await ocl(), mol = O.Molecule.fromSmiles(smiles); if (!mol.getAllAtoms() || mol.getAllAtoms() > 120) throw new Error('smiles'); mol.addImplicitHydrogens(); let m = mol; if (mol.getAllAtoms() > 1) { const g: CG = new O.ConformerGenerator(42), c = g.getOneConformerAsMolecule(mol); if (c) { m = c; if (mol.getAllAtoms() > 2) try { new O.ForceFieldMMFF94(c, 'MMFF94s+').minimise({ maxIts: 400 }); } catch { /* күш өрісі білмейтін элемент: бастапқы пішіні қалады */ } } }
  const n = m.getAllAtoms(), bonds: Solved['bonds'] = [], aro: boolean[] = [], ring: boolean[] = []; m.ensureHelperArrays(O.Molecule.cHelperRings); for (let i = 0; i < n; i++) { aro.push(m.isAromaticAtom(i)); ring.push(m.isRingAtom(i)); } for (let i = 0; i < m.getAllBonds(); i++) bonds.push({ a: m.getBondAtom(0, i), b: m.getBondAtom(1, i), order: Math.max(1, m.getBondOrder(i)) });
  const el = Array.from({ length: n }, (_, i) => m.getAtomLabel(i)), groups = groupsOf(el, bonds, ring); let shift = 0; const parts = split(n, bonds), out = el.map((e, i) => ({ el: e, x: m.getAtomX(i), y: -m.getAtomY(i), z: -m.getAtomZ(i), group: groups[i] }));
  if (parts.length === 1 && n > 2) face(out);
  // бөлек тұрған иондар қатар қойылады
  if (parts.length > 1) for (const p of parts) { const xs = p.map((i) => out[i].x), lo = Math.min(...xs), hi = Math.max(...xs), cy = p.reduce((s, i) => s + out[i].y, 0) / p.length, cz = p.reduce((s, i) => s + out[i].z, 0) / p.length; for (const i of p) { out[i].x += shift - lo; out[i].y -= cy; out[i].z -= cz; } shift += hi - lo + 2.5; } return { atoms: out, bonds };
}
/** Молекуланы экранға жалпақ жағымен қарату: ең ұзын осі көлденең, ең жұқа осі камераға. */
function face(a: { x: number; y: number; z: number }[]) {
  const n = a.length, c = [0, 0, 0]; for (const p of a) { c[0] += p.x / n; c[1] += p.y / n; c[2] += p.z / n; } const P = a.map((p) => [p.x - c[0], p.y - c[1], p.z - c[2]]), M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => P.reduce((s, p) => s + p[i] * p[j], 0)));
  const top = (m: number[][]) => { let v = [.61, .53, .59]; for (let k = 0; k < 80; k++) { const w = m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), l = Math.hypot(...w) || 1; v = w.map((x) => x / l); } return v; }, u = top(M), e = u.reduce((s, x, i) => s + x * (M[i][0] * u[0] + M[i][1] * u[1] + M[i][2] * u[2]), 0), N = M.map((r, i) => r.map((x, j) => x - e * u[i] * u[j])); let v = top(N); const d = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; v = v.map((x, i) => x - d * u[i]); const l = Math.hypot(...v); if (l < 1e-3) return; v = v.map((x) => x / l); const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  a.forEach((p, i) => { const q = P[i], f = (b: number[]) => q[0] * b[0] + q[1] * b[1] + q[2] * b[2]; p.x = f(u); p.y = f(v); p.z = f(w); });
}
function split(n: number, bonds: Solved['bonds']) { const g = Array.from({ length: n }, (_, i) => i), f = (i: number): number => (g[i] === i ? i : (g[i] = f(g[i]))); for (const b of bonds) g[f(b.a)] = f(b.b); const m = new Map<number, number[]>(); for (let i = 0; i < n; i++) m.set(f(i), [...(m.get(f(i)) ?? []), i]); return [...m.values()]; }
