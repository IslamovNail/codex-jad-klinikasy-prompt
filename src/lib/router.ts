import { useSyncExternalStore } from 'react';
const parse = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);
let route = parse();
const subs = new Set<() => void>();
window.addEventListener('hashchange', () => { route = parse(); window.scrollTo(0, 0); subs.forEach((f) => f()); });
export const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => route);
export const go = (path: string) => { location.hash = `#/${path}`; };
