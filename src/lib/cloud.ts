/** claude.ai ішінде ашылса, нәтиже оқушының өз аккаунтындағы жеке жерге сақталады: басқа телефоннан кірсе де орнында тұрады. */
import { useSyncExternalStore } from 'react';
import { claude } from './host.ts';
import { clearedAt, KEY, mergeHistory, readHistory } from '../talk/history.ts';
import { onBox } from './box.ts';
import { mergeSlots, RKEY, slots } from './resume.ts';
import { getMarks, getState, mergeState, onStore, subjectOf } from './store.ts';
import type { Rec } from './srs.ts';

type Body = Record<string, unknown>;
interface Snap { id: string; exists: boolean; data(): Body | undefined }
interface Doc { set(d: Body): Promise<void>; delete(): Promise<void> }
interface Col { doc(id: string): Doc; onSnapshot(next: (s: { docs: Snap[]; metadata: { fromCache: boolean } }) => void, error?: (e: { code: string }) => void): () => void }
interface Db { collection(p: string): Col }
export type CloudState = 'off' | 'load' | 'on' | 'late' | 'fail';
let state: CloudState = 'off'; const subs = new Set<() => void>(), set = (s: CloudState) => { if (s !== state) { state = s; subs.forEach((f) => f()); } };
export const useCloud = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);

const pack = (r: Rec) => [r.box, r.due, +r.ok, r.at, r.days, ...(r.first === undefined ? [] : [r.first])], unpack = (a: unknown) => (Array.isArray(a) ? { box: a[0], due: a[1], ok: a[2] === 1, at: a[3], days: a[4], ...(a.length > 5 ? { first: a[5] } : {}) } : null);
/** Қазіргі күйдің бәрі: құжат аты → мазмұны. Бір пәннің нәтижесі – бір құжат. */
export function snapshot(): Map<string, Body> {
  const s = getState(), m = getMarks(), out = new Map<string, Body>(); if (m.prefs || m.reset) out.set('prefs', { at: m.prefs, reset: m.reset, subject: s.subject, exams: { ...s.exams }, exam: s.exam, theme: s.theme }); if (m.drafts) out.set('drafts', { at: m.drafts, map: s.drafts });
  const by = new Map<string, Record<string, unknown>>(); for (const [id, r] of Object.entries(s.recs)) { const k = subjectOf(id); if (!by.has(k)) by.set(k, {}); by.get(k)![id] = pack(r); } for (const [k, r] of by) out.set(`recs_${k.replace(/[^a-z0-9]/gi, '') || 'x'}`, { j: JSON.stringify(r) });
  const sl = slots(); if (Object.keys(sl).length) out.set('resume', { j: JSON.stringify(sl) }); if (clearedAt()) out.set('talkclear', { at: clearedAt() }); for (const h of readHistory()) out.set(`talk_${h.id}`, { j: JSON.stringify(h) }); return out;
}
const json = (x: unknown): unknown => { try { return typeof x === 'string' ? JSON.parse(x) : null; } catch { return null; } };
export function merge(docs: Map<string, Body>): void {
  const p = docs.get('prefs'), d = docs.get('drafts'), recs: Record<string, unknown> = {}; for (const [k, b] of docs) if (k.startsWith('recs_')) for (const [id, a] of Object.entries((json(b.j) as Record<string, unknown> | null) ?? {})) recs[id] = unpack(a);
  mergeState({ ...(p ? { prefs: { at: Number(p.at) || 0, reset: Number(p.reset) || 0, subject: p.subject, exams: p.exams, exam: p.exam, theme: p.theme } } : {}), ...(d ? { drafts: { at: Number(d.at) || 0, map: d.map } } : {}), recs });
  mergeSlots(json(docs.get('resume')?.j)); mergeHistory([...docs].filter(([k]) => k.startsWith('talk_')).map(([, b]) => json(b.j)), Number(docs.get('talkclear')?.at) || 0);
}
/** Кілттерінің реті басқаша болса да тең деп танылуы үшін. */
const same = (v: unknown): string => JSON.stringify(v, (_, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
export async function startCloud(wait = 2500): Promise<void> {
  const c = claude(); if (!c) return; set('load'); const [db, user] = await Promise.all([c.use('db'), c.use('user')]).catch(() => [null, null]) as [Db | null, { id(): Promise<string | null> } | null], id = await user?.id().catch(() => null); if (!db || !id) { set('off'); return; }
  const col = db.collection(`data/users/${id}`), there = new Map<string, string>(); let ready = false, timer = 0, busy = false, again = false; const late = setTimeout(() => { if (!ready) set('late'); }, 10_000);
  const push = async () => {
    if (!ready) return; if (busy) { again = true; return; } busy = true; try {
      const now = snapshot(); for (const [k, b] of now) { const t = same(b); if (there.get(k) === t) continue; try { await col.doc(k).set(b); } catch (e) { if ((e as { code?: string }).code !== 'unavailable') throw e; await new Promise((r) => setTimeout(r, 900 + Math.random() * 900)); await col.doc(k).set(b); } there.set(k, t); }
      for (const k of [...there.keys()]) if (k.startsWith('talk_') && !now.has(k)) { await col.doc(k).delete(); there.delete(k); } set('on');
    } catch { set('fail'); } finally { busy = false; if (again) { again = false; plan(); } }
  };
  const plan = () => { clearTimeout(timer); timer = window.setTimeout(() => void push(), wait); };
  col.onSnapshot((s) => { if (s.metadata.fromCache) return; const docs = new Map<string, Body>(); for (const d of s.docs) if (d.exists) docs.set(d.id, d.data() ?? {}); if (!busy) { there.clear(); for (const [k, b] of docs) there.set(k, same(b)); } merge(docs); if (!ready) { ready = true; clearTimeout(late); set('on'); } plan(); }, () => { clearTimeout(late); set('fail'); });
  onStore(plan); onBox((k) => { if (k === RKEY || k === KEY) plan(); }); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { clearTimeout(timer); void push(); } });
}
