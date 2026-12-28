import { lazy, Suspense } from 'react';
import { scheme } from '../atlas/index.ts';
import { AtlasView, Thumb } from '../components/AtlasView.tsx';
import { Head, SubjectPicker, Tabs, TopicList } from '../components/ui.tsx';
import { atlasOf } from '../lib/content.ts';
import { go } from '../lib/router.ts';
import { useStore } from '../lib/store.ts';
import { modelDef, models, modelSources } from '../three/models.ts';

const Viewer3D = lazy(() => import('../components/Viewer3D.tsx').then((m) => ({ default: m.Viewer3D })));
export function Atlas({ path }: { path: string[] }) {
  const { subject } = useStore(), [tab = '3d', id = ''] = path;
  if (tab === '3d' && modelDef(id)) return <main className="wide-main"><Head title={modelDef(id)!.title} back="atlas" /><Suspense fallback={<p role="status">Ашылып жатыр</p>}><Viewer3D key={id} id={id} /></Suspense></main>;
  if (tab === 'schemes') { const s = scheme(id); if (s) return <main><Head title="Схема" back="atlas/schemes" /><AtlasView key={s.id} s={s} /></main>; }
  if (tab === 'authors') return <Authors />;
  return (
    <main>
      <Head title="Атлас" />{tab !== '3d' && <SubjectPicker />}
      <Tabs label="Бөлім" value={tab as '3d' | 'schemes' | 'palace'} onChange={(v) => go(v === '3d' ? 'atlas' : `atlas/${v}`)} options={[['3d', '3D модель'], ['schemes', 'Схемалар'], ['palace', 'Жад сарайы']]} />
      {tab === 'palace' ? <TopicList subject={subject} base="memo" /> : tab === 'schemes' ? <ul className="models plates">{atlasOf(subject).map((s) => <li key={s.id}><button onClick={() => go(`atlas/schemes/${s.id}`)}><Thumb s={s} /><b>{s.title}</b><small>{s.kind === 'steps' ? `${s.frames.length} қадам` : s.kind === 'pins' ? `${s.labels.length} белгі` : `${s.nodes.length} буын`}</small></button></li>)}</ul>
        : <><ul className="models">{models.map((m) => <li key={m.id}><button onClick={() => go(`atlas/3d/${m.id}`)}><img src={`${import.meta.env.BASE_URL}models/${m.id}.webp`} alt="" width={640} height={480} loading="lazy" /><b>{m.title}</b><small>{m.labels.length} белгі, {m.parts.filter((p) => !p.off).length} бөлік</small></button></li>)}</ul><button className="ghost wide" onClick={() => go('atlas/authors')}>Модель мен дауыс авторлары</button></>}
    </main>
  );
}
function Authors() {
  return (
    <main><Head title="Модель мен дауыс авторлары" back="atlas" />
      <p>Бас пен үшкіл жүйкенің моделі Z-Anatomy жобасынан алынып, өзгертілді. Қалған 3D модельдер мен жарықты осы жобаның өзі жасады.</p>
      <div className="table"><table><thead><tr><th>Модель</th><th>Автор</th><th>Лицензия</th><th>Қалай жасалған</th></tr></thead><tbody>{[...models.map((m) => [m.title, m.author, m.licence, m.made]), ['Бас, ми, үшкіл жүйке', 'Z-Anatomy: Gauthier Kervyn, Marcin Zielinski. Негізі: BodyParts3D, © The Database Center for Life Science', 'CC BY-SA 4.0', 'Бөліктері таңдалып, жеңілдетілді, терісі мөлдір қылынды. Сигнал жолын біз қостық'], ['Ашылатын азу тіс, дентин түтікшелері, эмаль призмалары', 'Жад клиникасы', 'Осы жобаның өз туындысы', 'Сипаттама бойынша мүсінделген, скан емес. Өлшемі мен түсі түсінікті болуы үшін шартты'], ['Азу ұстаз, үстел, кітап, стақан', 'Жад клиникасы', 'Осы жобаның өз туындысы', 'Python (SDF) пішіні, Blender Cycles-те пісірілген текстура'], ['Студия жарығы (HDR)', 'Жад клиникасы', 'Осы жобаның өз туындысы', 'Есептеп салынған жарық'], ['Азу ұстаздың дауысы', 'ISSAI, Назарбаев университеті: KazakhTTS деректері. Моделі: Piper, kk_KZ-issai-high', 'CC BY 4.0', 'Мәтіннен компьютер жасаған дауыс. Дыбыс деңгейі теңестірілді']].map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>
      <h2>Белгілердің дереккөзі</h2><ul className="refs">{Object.values(modelSources).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <small>Қаралған күні: {s.opened}</small></li>)}</ul>
      <button className="ghost wide" onClick={() => go('atlas/schemes')}>Схемалар</button>
    </main>
  );
}
