/** Claude оқитын ықшам каталог: бүкіл кітапхана, кейіпкерлер тізімі. Реті өзгермейді, сондықтан серверде кэштеледі. */
import { cast } from './cast.ts';
import { DOES, PLACES, type Library, type ModelInfo } from './script.ts';

const parts = (m: ModelInfo) => m.parts.map((p) => `${p.id}=${p.name}${p.off ? '*' : ''}`).join(', '), clips = (m: ModelInfo) => m.clips.map((c) => `${c.id}: ${c.name}`).join('; ');
export const modelLine = (m: ModelInfo) => `## ${m.id} – ${m.names.kk}${m.names.la ? ` (${m.names.la})` : ''}. ${m.about}\nБөліктері: ${parts(m)}${m.clips.length ? `\nАнимациялары: ${clips(m)}` : ''}${m.notes.length ? `\nЕскерту: ${m.notes.join(' ')}` : ''}`;
const kind = (m: ModelInfo) => m.build?.kind ?? 'made';
export function catalogText(lib: Library): string {
  const by = (k: string) => lib.models.filter((m) => kind(m) === k && !m.id.startsWith('x-')); return [
    '# Дайын модельдер (бөлік id-інің қасындағы * – бастапқыда жасырын, show керек)', ...by('made').map(modelLine),
    '# Ағзалар (нақты анатомиялық атлас)\nБәрінде анимация бар: apart: бөліктері ажырап, қайта жиналады; кейбірінде home арқылы өзіндік қозғалыс.', ...by('anat').map(modelLine),
    '# Үдерістер (сызба, step1, step2… ретімен қосылады)', ...by('stage').map((m) => `## ${m.id} – ${m.names.kk}. ${m.about}\nБөліктері: ${parts(m)}\nҚадамдары: ${m.clips.filter((c) => c.id !== 'play').map((c) => `${c.id}: ${c.name}`).join('; ')}`),
    '# Нақты ақуыздар (PDB кристалл құрылымы)', ...by('protein').map((m) => `${m.id} – ${m.names.kk}: ${parts(m)}${m.clips.length ? ` | ${m.clips.map((c) => c.id).join(', ')}` : ''}`),
    '# Дайын молекулалар (нақты формуладан есептелген; анимациясы build, vibrate)', ...by('molecule').map((m) => `${m.id} – ${m.names.kk}, ${m.size}: ${m.parts.map((p) => p.id).join(', ')}`),
  ].join('\n');
}
/** make ішінде қолданылатын кейіпкерлер. */
export const castText = () => `# Кейіпкерлер (make → stage → items[].actor)\n${Object.entries(cast).map(([k, c]) => `${k}=${c.kk}`).join(', ')}\nОрындар (place): ${PLACES.join(', ')}\nҚозғалыстар (do): ${DOES.join(', ')}`;
