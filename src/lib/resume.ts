/** Тоқтаған жер: әр бөлімнің аяқталмаған жұмысы сақталып тұрады, қайта ашқанда сол жерден жалғасады. */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { readBox, writeBox } from './box.ts';

export interface Slot { at: number; /** Бет жабылғанда ашық тұрды: келесіде өзі ашылады. */ live: boolean; title: string; note: string; path: string; data: unknown; /** Аяқталған не өшірілген. */ gone?: boolean }
type All = Record<string, Slot>;
export const RKEY = 'jad-resume'; const WEEK = 30 * 864e5;
const ok = (x: unknown): x is Slot => { const s = x as Slot; return !!s && typeof s === 'object' && typeof s.at === 'number' && typeof s.path === 'string' && typeof s.title === 'string'; };
const load = (): All => { const r = readBox(RKEY), now = Date.now(); return r && typeof r === 'object' ? Object.fromEntries(Object.entries(r).filter(([, s]) => ok(s) && now - s.at < WEEK)) as All : {}; };
let all = load(); const subs = new Set<() => void>(); let list: [string, Slot][] = [];
const sort = () => { list = Object.entries(all).filter(([k, s]) => !s.gone && k !== 'route').sort((a, b) => b[1].at - a[1].at); }; sort();
const save = (next: All) => { all = next; sort(); writeBox(RKEY, all); subs.forEach((f) => f()); };
export const slots = () => all;
export const put = (k: string, s: Omit<Slot, 'at'>) => save({ ...all, [k]: { ...s, at: Date.now() } });
export const drop = (k: string) => { if (all[k] && !all[k].gone) save({ ...all, [k]: { at: Date.now(), live: false, title: '', note: '', path: '', data: null, gone: true } }); };
/** Шығу батырмасы: жұмыс сақталады, бірақ бет келесіде өзі ашылмайды. */
export const rest = (k: string) => { if (all[k]?.live) save({ ...all, [k]: { ...all[k], live: false } }); };
/** Басқа құрылғыдан келген жазбалармен біріктіру: жаңасы қалады. */
export function mergeSlots(x: unknown): void { if (!x || typeof x !== 'object') return; const next = { ...all }; let ch = false; for (const [k, s] of Object.entries(x)) if (ok(s) && s.at > (next[k]?.at ?? 0)) { next[k] = { ...s, live: false }; ch = true; } if (ch) save(next); }
export const useSlots = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => list);

/** Қазір ашылуы керек жазбалар: бет жаңа жүктелгенде не «Жалғастыру» басылғанда. */
const want = new Set(Object.entries(all).filter(([, s]) => s.live && !s.gone).map(([k]) => k));
export const ask = (k: string) => { want.add(k); };
export function take<T>(k: string): T | null { const s = all[k]; if (!want.has(k) || !s || s.gone) return null; return s.data as T; }
export const peek = <T,>(k: string): T | null => { const s = all[k]; return s && !s.gone ? (s.data as T) : null; };
/** Экран ашық тұрғанда жазбаны жаңартып отырады; null қайтса, ештеңе сақталмайды. */
export function useKeep(k: string, make: () => Omit<Slot, 'at' | 'live'> | null, deps: unknown[]) {
  const last = useRef(''); useEffect(() => { want.delete(k); const s = make(); if (!s) return; const t = JSON.stringify(s); if (t === last.current) return; last.current = t; put(k, { ...s, live: true }); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
/** Бет ашылғандағы мекенжай: соңғы тұрған жер. */
export function firstPath(): string { const live = Object.entries(all).filter(([k, s]) => k !== 'route' && s.live && !s.gone).sort((a, b) => b[1].at - a[1].at)[0]; const r = all.route; return r?.path ?? live?.[1].path ?? ''; }
export const saveRoute = (path: string) => { if (all.route?.path !== path) put('route', { live: true, title: '', note: '', path, data: null }); };
