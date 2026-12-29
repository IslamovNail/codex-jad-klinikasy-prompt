import { useSyncExternalStore } from 'react';
import { ask, firstPath, saveRoute, type Slot } from './resume.ts';
import { unpackAsk } from './host.ts';
import { setState, type SubjectId } from './store.ts';
const parse = () => { const q = unpackAsk(location.hash.slice(1)); return q ? ['tutor', 'ask', q] : plain(); };
const plain = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);
// Мекенжайсыз ашылса, соңғы тұрған жер ашылады.
if (!location.hash) { const p = firstPath(); if (p) history.replaceState(null, '', `#/${p}`); }
let route = parse(); saveRoute(route.join('/') || 'today');
const subs = new Set<() => void>();
window.addEventListener('hashchange', () => { route = parse(); saveRoute(route.join('/') || 'today'); window.scrollTo(0, 0); subs.forEach((f) => f()); });
export const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => route);
export const go = (path: string) => { location.hash = `#/${path}`; };
let nonce = 0; export const useNonce = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => nonce);
/** Сақталған жұмысты ашу: керек пәнге ауысып, сол экранға өтеді. */
export function resume(key: string, s: Slot) { const sub = (key.split(':')[1] ?? '').split('-')[0]; if (['biomat', 'anat', 'biochem', 'immuno', 'odonto'].includes(sub)) setState({ subject: sub as SubjectId }); ask(key); nonce++; go(s.path); subs.forEach((f) => f()); }
