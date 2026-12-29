import '@fontsource-variable/onest/index.css';
import { Component, Suspense, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { index, need } from './lib/content.ts';
import { claude } from './lib/host.ts';
import { startCloud } from './lib/cloud.ts';
import { go, useNonce, useRoute } from './lib/router.ts';
import { useStore } from './lib/store.ts';
import { Memorize } from './screens/Memorize.tsx';
import { Bilet } from './screens/Bilet.tsx';
import { Oral } from './screens/Oral.tsx';
import { Test } from './screens/Test.tsx';
import { Today } from './screens/Today.tsx';
import { Atlas } from './screens/Atlas.tsx';
import { Tutor } from './screens/Tutor.tsx';
import { Written } from './screens/Written.tsx';
import './style.css';

const NAV: [string, string, string][] = [
  ['today', 'Бүгін', 'M5 4h14v16H5zM5 9h14M9 2v4m6-4v4'], ['tutor', 'Мұғалім', 'M2 9l10-5 10 5-10 5L2 9Zm4 2.500V17c3 3 9 3 12 0v-5.500M21 9.500V16'], ['bilet', 'Билет', 'M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Zm5 0v12m4-8h4m-4 4h4'], ['test', 'Тест', 'M4 5h3v3H4zM4 11h3v3H4zM4 17h3v3H4zM11 6.500h9M11 12.500h9M11 18.500h9'],
  ['oral', 'Ауызша', 'M9 4a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0V4ZM5 11a7 7 0 0 0 14 0m-7 7v4'], ['atlas', 'Атлас', 'M12 3l8 4.500v9L12 21l-8-4.500v-9L12 3Zm0 9 8-4.500M12 12v9m0-9L4 7.500'],
];
const PARENT: Record<string, string> = { memo: 'atlas', written: 'oral' };
function Ready({ children }: { children: ReactNode }) { need(useStore().subject); return children; }
function App() {
  const [tab = 'today', ...rest] = useRoute(), nonce = useNonce(), { subject, theme } = useStore();
  useEffect(() => { document.documentElement.dataset.subject = subject; if (theme === 'auto') { if (!claude()) delete document.documentElement.dataset.theme; } else document.documentElement.dataset.theme = theme; }, [subject, theme]);
  if (!index.find((s) => s.id === subject)!.topics.length) return <main><h1>Мазмұн енгізілмеген</h1></main>;
  return <>
    <Suspense fallback={<main aria-busy="true"><p>Жүктеліп жатыр…</p></main>}><Ready key={nonce}>{tab === 'tutor' ? <Tutor path={rest} /> : tab === 'atlas' ? <Atlas path={rest} /> : tab === 'memo' ? <Memorize path={rest} /> : tab === 'test' ? <Test key={rest[0] ?? ''} path={rest} /> : tab === 'bilet' ? <Bilet path={rest} /> : tab === 'oral' ? <Oral /> : tab === 'written' ? <Written /> : <Today />}</Ready></Suspense>
    <nav aria-label="Негізгі мәзір">{NAV.map(([id, t, d]) => <button key={id} aria-current={(PARENT[tab] ?? tab) === id ? 'page' : undefined} onClick={() => go(id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{t}</button>)}</nav>
  </>;
}
class Guard extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  render() { return this.state.err ? <main><h1>Бұл бет ашылмады</h1><p>Нәтижеңіз сақтаулы.</p><button className="primary" onClick={() => { go('today'); location.reload(); }}>Басты бетке қайту</button></main> : this.props.children; }
}
void startCloud().catch(() => { });
createRoot(document.getElementById('root')!).render(<Guard><App /></Guard>);
