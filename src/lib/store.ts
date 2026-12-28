import { useSyncExternalStore } from 'react';
import { readBox, writeBox } from './box.ts';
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
/** Баптау мен жоба мәтінінің соңғы өзгерген уақыты: екі құрылғыны біріктіргенде жаңасы қалады. */
export interface Marks { prefs: number; drafts: number; reset: number }
const AKEY = 'jad-marks'; let marks: Marks = { prefs: 0, drafts: 0, reset: 0, ...(readBox(AKEY) as Partial<Marks> | null) };
export const getMarks = () => marks;
const mark = (m: Partial<Marks>) => { marks = { ...marks, ...m }; writeBox(AKEY, marks); };
const subs = new Set<() => void>();
export const onStore = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getState = () => state;
export function setState(patch: Partial<State> | ((s: State) => Partial<State>), quiet = false) {
  const p = typeof patch === 'function' ? patch(state) : patch; state = { ...state, ...p }; if (!quiet) { const now = Date.now(); if ('subject' in p || 'exams' in p || 'exam' in p || 'theme' in p) mark({ prefs: now }); if ('drafts' in p) mark({ drafts: now }); }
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
export const resetAll = () => { mark({ reset: Date.now() }); setState(fresh()); };
/** Басқа құрылғыдан келген деректі біріктіру: әр сұрақтың ең соңғы жауабы қалады. */
export function mergeState(x: { prefs?: { at: number; reset: number; subject: unknown; exams: unknown; exam: unknown; theme: unknown }; drafts?: { at: number; map: unknown }; recs?: Record<string, unknown> }): void {
  const patch: Partial<State> = {}; if (x.prefs && x.prefs.reset > marks.reset) { mark({ reset: x.prefs.reset }); patch.recs = Object.fromEntries(Object.entries(state.recs).filter(([, r]) => r.at > x.prefs!.reset)); }
  if (x.prefs && x.prefs.at > marks.prefs) { const p = parseState({ v: 1, recs: {}, ...x.prefs }); if (p) { mark({ prefs: x.prefs.at }); patch.subject = p.subject; patch.exams = p.exams; patch.exam = p.exam; patch.theme = p.theme; } }
  if (x.drafts && x.drafts.at > marks.drafts) { const p = parseState({ v: 1, recs: {}, drafts: x.drafts.map }); if (p) { mark({ drafts: x.drafts.at }); patch.drafts = p.drafts; } }
  if (x.recs) { const p = parseState({ v: 1, recs: x.recs }), cur = patch.recs ?? state.recs; if (p) { const add = Object.entries(p.recs).filter(([id, r]) => r.at > marks.reset && r.at > (cur[id]?.at ?? 0)); if (add.length) patch.recs = { ...cur, ...Object.fromEntries(add) }; } }
  if (Object.keys(patch).length) setState(patch, true);
}
