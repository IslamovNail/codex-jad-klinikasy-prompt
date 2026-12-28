import type { ReactNode } from 'react';
import { GLYPHS } from './glyphs.ts';

export const PEGS = ['Есік', 'Ілгіш', 'Айна', 'Қолжуғыш', 'Шкаф', 'Үстел', 'Кресло', 'Шам', 'Терезе', 'Себет'];
/** Әр орынның кадры: x, y, ені (биіктігі – енінің 3/4 бөлігі). */
const FRAMES: [number, number, number][] = [[0, 78, 150], [44, 42, 96], [80, 44, 112], [84, 106, 112], [132, 52, 160], [204, 110, 112], [196, 160, 130], [262, 58, 130], [274, 34, 110], [96, 192, 110]];
const PINS: [number, number][] = [[34, 108], [84, 78], [128, 62], [128, 142], [188, 66], [252, 142], [252, 192], [302, 78], [336, 56], [146, 218]];

const draw: ReactNode[] = [
  <g key="0"><path d="M10 88h48v146H10z" className="r-a" /><path d="M16 96h36v54H16zM16 160h36v66H16z" className="r-b" /><circle cx="51" cy="158" r="3" className="r-ink" /></g>,
  <g key="1"><path d="M70 96h30v5H70z" className="r-a" /><path d="M77 101v7a4 4 0 0 0 7 0M90 101v7a4 4 0 0 0 7 0" className="r-l" /></g>,
  <g key="2"><rect x="110" y="72" width="38" height="46" rx="19" className="r-a" /><rect x="114" y="76" width="30" height="38" rx="15" className="r-c" /><path d="m121 102 14-16m-7 20 9-10" className="r-l" /></g>,
  <g key="3"><path d="M106 156h46l-5 18h-36z" className="r-c" /><path d="M122 174h14v42h-14z" className="r-c" /><path d="M129 156v-9c0-6 9-6 9 0" className="r-l" /></g>,
  <g key="4"><path d="M164 78h50v146h-50z" className="r-a" /><path d="M168 84h19v134h-19zM191 84h19v134h-19z" className="r-b" /><path d="M184 146v14m10-14v14" className="r-l" /></g>,
  <g key="5"><path d="M224 162h58v7h-58z" className="r-a" /><path d="M229 169v50m48-50v50" className="r-l r-w" /><path d="M238 169h28v13h-28z" className="r-b" /></g>,
  <g key="6"><path d="M232 208c0-12 44-12 44 0v24h-44z" className="r-a" /><path d="M224 224c0-9 12-9 12 0v28h-12zM272 224c0-9 12-9 12 0v28h-12z" className="r-b" /><path d="M236 236h36v16h-36z" className="r-b" /><path d="M230 252v7m48-7v7" className="r-l r-w" /></g>,
  <g key="7"><path d="M292 92h22l6 24h-34z" className="r-c" /><path d="M303 116v108m-10 0h20" className="r-l r-w" /></g>,
  <g key="8"><path d="M322 66h34v66h-34z" className="r-a" /><path d="M326 70h26v58h-26z" className="r-c" /><path d="M339 70v58M326 98h26" className="r-l" /></g>,
  <g key="9"><path d="m126 228 6 36h28l6-36z" className="r-a" /><path d="M124 228h44m-38 12h32m-30 12h28M138 228l3 36m13-36-3 36" className="r-l" /></g>,
];

const patterns = ['M0 0h20v20H0z', 'M0 10h20M10 0v20', 'M0 0l20 20M20 0 0 20', 'M10 8v4M8 10h4', 'M5 0v20M15 0v20', 'M0 5q5 6 10 0t10 0M0 15q5 6 10 0t10 0', 'M10 4l6 6-6 6-6-6z', 'M0 0h10v10H0zM10 10h10v10H10z'];

/** Бөлме: focus берілсе, сол орынға жақындайды. Тұсқағаз тақырып нөміріне қарай өзгереді. */
export function Room({ n, focus, glyphs = [], pins = false, onPin, label, done }: { n: number; focus?: number; glyphs?: string[]; pins?: boolean; onPin?: (i: number) => void; label: string; done?: (i: number) => boolean }) {
  const f = focus === undefined ? null : FRAMES[focus];
  const [x, y, w] = f ?? [0, 0, 360];
  const pid = `wall-${n}`;
  return (
    <svg className="room" viewBox={f ? `${x} ${y} ${w} ${w * 0.72}` : '0 24 360 252'} role={onPin ? 'group' : 'img'} aria-label={label}>
      <defs><pattern id={pid} width="20" height="20" patternUnits="userSpaceOnUse"><path d={patterns[n % patterns.length]} className={n % 8 === 7 ? 'r-pf' : 'r-p'} /></pattern></defs>
      <path d="M-40-40h480v264H-40z" className="r-wall" /><path d="M-40-40h480v264H-40z" fill={`url(#${pid})`} />
      <path d="M-40 224h480v140H-40z" className="r-floor" /><path d="M-40 224h480" className="r-l" />
      {draw.map((d, i) => <g key={i} opacity={focus === undefined || focus === i ? 1 : 0.35}>{d}</g>)}
      {focus !== undefined && glyphs.map((g, i) => {
        const s = w * 0.0088, gx = x + w * 0.7, gy = y + w * (glyphs.length === 1 ? 0.25 : glyphs.length === 2 ? [0.1, 0.4][i] : [0.02, 0.25, 0.48][i]);
        return <g key={i} transform={`translate(${gx} ${gy}) scale(${s})`}><circle cx="12" cy="12" r="14" className="r-chip" /><path d={GLYPHS[g as keyof typeof GLYPHS] ?? GLYPHS.star} className="r-glyph" /></g>;
      })}
      {pins && PINS.map(([px, py], i) => (
        <g key={i} className={`pin${done?.(i) ? ' pin-done' : ''}`} role="button" tabIndex={0} aria-label={`${i + 1}. ${PEGS[i]}`} onClick={() => onPin?.(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPin?.(i); } }}>
          <circle cx={px} cy={py} r="22" fill="transparent" /><circle cx={px} cy={py} r="11" className="pin-c" /><text x={px} y={py + 4.500} textAnchor="middle">{i + 1}</text>
        </g>))}
    </svg>
  );
}
