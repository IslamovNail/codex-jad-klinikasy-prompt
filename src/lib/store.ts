import { useSyncExternalStore } from 'react';
import { review, type Grade, type Rec } from './srs.ts';

export type SubjectId = 'biomat' | 'anat' | 'biochem' | 'immuno' | 'odonto';
export interface State {
  v: 1; subject: SubjectId; exams: Partial<Record<SubjectId, string>>; recs: Record<string, Rec>;
  drafts: Record<string, string>; exam: { count: number; minutes: number }; theme: 'auto' | 'light' | 'dark';
}
const KEY = 'jad-klinikasy';
const fresh = (): State => ({ v: 1, subject: 'biomat', exams: {}, recs: {}, drafts: {}, exam: { count: 30, minutes: 30 }, theme: 'auto' });
const SUBJECTS: SubjectId[] = ['biomat', 'anat', 'biochem', 'immuno', 'odonto'];
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Сырттан келген деректі тексеріп оқу: танылмаған өріс алынбайды. */
export function parseState(raw: unknown): State | null {
  if (!isObj(raw) || raw.v !== 1 || !isObj(raw.recs)) return null;
  const s = fresh();
  if (SUBJECTS.includes(raw.subject as SubjectId)) s.subject = raw.subject as SubjectId;
  if (isObj(raw.exams)) for (const k of SUBJECTS) { const d = raw.exams[k]; if (typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)) s.exams[k] = d; }
  for (const [id, r] of Object.entries(raw.recs)) {
    if (!isObj(r) || typeof r.box !== 'number' || typeof r.due !== 'number' || typeof r.at !== 'number' || !Array.isArray(r.days)) continue;
    s.recs[id] = { box: Math.max(0, Math.min(5, Math.round(r.box))), due: r.due, ok: r.ok === true, at: r.at, days: r.days.filter((d): d is number => typeof d === 'number'), ...(typeof r.first === 'number' ? { first: r.first } : {}) };
  }
  if (isObj(raw.drafts)) for (const [k, v] of Object.entries(raw.drafts)) if (typeof v === 'string') s.drafts[k] = v;
  if (isObj(raw.exam)) { const c = Number(raw.exam.count), m = Number(raw.exam.minutes); if (c >= 5 && c <= 200) s.exam.count = c; if (m >= 5 && m <= 240) s.exam.minutes = m; }
  if (raw.theme === 'light' || raw.theme === 'dark') s.theme = raw.theme;
  return s;
}

function load(): State {
  try { const t = localStorage.getItem(KEY); if (t) return parseState(JSON.parse(t)) ?? fresh(); } catch { /* жеке режимде сақтау жабық болуы мүмкін */ }
  return fresh();
}
let state = load();
export let saveFailed = false;
const subs = new Set<() => void>();
export const getState = () => state;
export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
  subs.forEach((f) => f());
}
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getState);
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); subs.forEach((f) => f()); } });

export const subjectOf = (id: string) => id.split('-')[0] as SubjectId;
export function grade(id: string, g: Grade) {
  setState((s) => ({ recs: { ...s.recs, [id]: review(s.recs[id], g, Date.now(), s.exams[subjectOf(id)]) } }));
}
export function setDraft(id: string, text: string) {
  setState((s) => { const drafts = { ...s.drafts }; if (text) drafts[id] = text; else delete drafts[id]; return { drafts }; });
}
export const exportJson = () => JSON.stringify(state, null, 1);
export function importJson(text: string): boolean {
  try { const s = parseState(JSON.parse(text)); if (!s) return false; setState(s); return true; } catch { return false; }
}
export const resetAll = () => setState(fresh());
