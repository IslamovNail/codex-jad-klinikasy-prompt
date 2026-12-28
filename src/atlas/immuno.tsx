import type { Scheme } from './types.ts';

const TONE = { heavy: ['#a9c6f2', '#4a78c0', '#27477f'], light: ['#c4e8ee', '#4fa3b5', '#23606d'], vh: ['#ffc0b0', '#dc5f4b', '#85291c'], vl: ['#ffdcb8', '#e2914a', '#8a4d17'] } as const;
type Tone = keyof typeof TONE;
const Defs = () => <defs>{Object.entries(TONE).map(([k, [a, b, c]]) => <radialGradient key={k} id={`dm-${k}`} cx=".36" cy=".28" r=".85"><stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient>)}</defs>;
/** Иммуноглобулин домені: көлемді шумақ, ішінде екі β-қабаттың сұлбасы. */
const Domain = ({ x, y, t, a = 0, rx = 19, ry = 27 }: { x: number; y: number; t: Tone; a?: number; rx?: number; ry?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}><rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={rx * 0.86} fill={`url(#dm-${t})`} stroke={TONE[t][2]} strokeWidth="1" />
    {[-0.42, 0, 0.42].map((k) => <path key={k} d={`M${k * rx - 2} ${ry * 0.52}q5 ${-ry * 0.5} 0 ${-ry * 1.04}`} fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth="3" strokeLinecap="round" />)}</g>);
const Beads = ({ p, r = 5 }: { p: [number, number][]; r?: number }) => <>{p.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#e0483a' : '#f0705f'} stroke="#7e1d14" strokeWidth=".8" />)}</>;
const bow = (x0: number, x1: number, y: number, rise: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [x0 + (x1 - x0) * t, y - rise * 4 * t * (1 - t)]; });
/** Липидтердің қос қабаты: бастары сыртта, құйрықтары ішінде. */
const Membrane = ({ y }: { y: number }) => <><rect x="0" y={y - 17} width="360" height="34" fill="#e9c77f" opacity=".45" />{Array.from({ length: 33 }, (_, i) => <g key={i} transform={`translate(${i * 11 + 4} ${y})`} stroke="#a9812f" strokeWidth="1.3"><path d="M-2-14q2 6 0 12M2-14q-2 6 0 12M-2 14q2-6 0-12M2 14q-2-6 0-12" fill="none" /><circle cy="-18" r="4.8" fill="#f2b45c" /><circle cy="18" r="4.8" fill="#f2b45c" /></g>)}</>;
const Helix = ({ x, y0, y1, t }: { x: number; y0: number; y1: number; t: Tone }) => <><path d={`M${x} ${y0}V${y1}`} stroke={TONE[t][2]} strokeWidth="13" strokeLinecap="round" /><path d={`M${x} ${y0}V${y1}`} stroke={TONE[t][1]} strokeWidth="10.5" strokeLinecap="round" />{Array.from({ length: Math.floor((y1 - y0) / 9) }, (_, i) => <path key={i} d={`M${x - 5} ${y0 + 7 + i * 9}l10-5`} stroke={TONE[t][0]} strokeWidth="2.4" strokeLinecap="round" />)}</>;
const Hexes = ({ p }: { p: [number, number][] }) => <>{p.map(([x, y], i) => <path key={i} d="M0-6.4 5.5-3.2V3.2L0 6.4-5.5 3.2V-3.2Z" transform={`translate(${x} ${y})`} fill={i < 2 ? '#3f9e5f' : '#79c98f'} stroke="#1d5c33" />)}</>;
const arm = (s: 1 | -1) => { const at = (x: number) => 180 + s * x; return <g key={s}><path d={`M${at(15)} 188Q${at(17)} 168 ${at(37)} 146`} className="a-link" /><Domain x={at(47)} y={128} a={s * 33} t="heavy" /><Domain x={at(77)} y={82} a={s * 33} t="vh" /><Domain x={at(82)} y={150} a={s * 33} t="light" /><Domain x={at(112)} y={104} a={s * 33} t="vl" /><path d={`M${at(53)} 146l${s * 13} 8`} className="a-ss" /><path d={`M${at(84)} 57q${s * 2}-9 ${s * 10}-8M${at(94)} 60q${s * 4}-6 ${s * 11}-3M${at(120)} 79q${s * 3}-7 ${s * 10}-4M${at(129)} 85q${s * 5}-4 ${s * 9} 1`} fill="none" stroke="#e0483a" strokeWidth="3.4" strokeLinecap="round" /></g>; };
const half = (s: 1 | -1) => { const at = (x: number) => 180 + s * x; return <g key={s}><path d={`M${at(15)} 186V204M${at(21)} 250V262`} className="a-link" /><Domain x={at(23)} y={228} t="heavy" /><Domain x={at(21)} y={284} t="heavy" /></g>; };

export const immuno: Scheme[] = [
  {
    kind: 'pins', id: 'immuno-antibody', subject: 'immuno', topics: ['immuno-06'], title: 'Антидененің (IgG) құрылымы', sources: [], w: 360, h: 330, note: 'Домендердің пішіні шартты. Қызыл мен сары-қызыл – вариабельді, көк пен көгілдір – тұрақты домендер.',
    art: <><Defs /><rect x="-46" y="-66" width="92" height="132" rx="40" transform="translate(259 116) rotate(33)" className="a-part" /><rect x="130" y="194" width="100" height="124" rx="34" className="a-part" />{half(-1)}{half(1)}{arm(-1)}{arm(1)}<path d="M168 176h24M168 186h24" className="a-ss" /><Hexes p={[[166, 252], [154, 257], [143, 251], [141, 264]]} /></>,

    labels: [
      { id: 'fab', kz: 'Fab-фрагмент', info: 'антигенді байланыстырады', x: 306, y: 150, dx: 18, dy: 22 }, { id: 'fc', kz: 'Fc-фрагмент', info: 'комплемент пен Fc-рецепторға байланысады', x: 230, y: 284, dx: 30, dy: 0 }, { id: 'var', kz: 'Вариабельді аймақ', info: 'антиген танитын CDR осында', x: 74, y: 92, dx: -34, dy: -30 },
      { id: 'heavy', kz: 'Ауыр тізбек (H)', x: 157, y: 228 }, { id: 'light', kz: 'Жеңіл тізбек (L)', x: 98, y: 150 }, { id: 'hinge', kz: 'Топса аймағы (hinge)', x: 165, y: 196, dx: -46, dy: 10 }, { id: 'ss', kz: 'Дисульфидтік байланыс', x: 192, y: 181, dx: 46, dy: 20 }, { id: 'sugar', kz: 'Көмірсулы тізбек', x: 142, y: 260, dx: -34, dy: 14 },
    ],
  },
  {
    kind: 'pins', id: 'immuno-mhc', subject: 'immuno', topics: ['immuno-05'], title: 'MHC I және MHC II', sources: [], w: 360, h: 300,
    art: <><Defs /><Membrane y={238} />
      <Helix x={118} y0={170} y1={284} t="heavy" /><Helix x={240} y0={170} y1={284} t="heavy" /><Helix x={300} y0={170} y1={284} t="light" />
      <path d="M106 106q10 8 12 16M240 104v14M300 104v14" className="a-link" />
      <Domain x={118} y={144} t="heavy" rx={22} /><Domain x={62} y={144} t="light" rx={22} /><Domain x={240} y={144} t="heavy" rx={22} /><Domain x={300} y={144} t="light" rx={22} />
      <path d="M44 84q46 26 92 0v18q-46 14-92 0Z" fill="url(#dm-heavy)" stroke="#27477f" /><path d="M222 84q24 13 48 13v14q-28 0-48-9Z" fill="url(#dm-heavy)" stroke="#27477f" /><path d="M318 84q-24 13-48 13v14q28 0 48-9Z" fill="url(#dm-light)" stroke="#23606d" />
      <Beads p={bow(62, 118, 80, 5, 9)} r={4.6} /><Beads p={bow(210, 330, 76, -4, 17)} r={4.6} />
      <Domain x={48} y={76} t="heavy" rx={13} ry={17} a={18} /><Domain x={132} y={76} t="heavy" rx={13} ry={17} a={-18} /><Domain x={234} y={94} t="heavy" rx={12} ry={14} a={14} /><Domain x={306} y={94} t="light" rx={12} ry={14} a={-14} />
      <text x="90" y="24" textAnchor="middle" className="a-cap a-hide">MHC I</text><text x="270" y="24" textAnchor="middle" className="a-cap a-hide">MHC II</text></>,

    labels: [
      { id: 'a12', kz: 'α1 және α2 домендері', info: 'MHC I ойығын құрайды', x: 48, y: 80, dx: -26, dy: -30 }, { id: 'a3', kz: 'α3 домені', info: 'CD8 байланысатын жер', x: 118, y: 146 }, { id: 'b2m', kz: 'β2-микроглобулин', info: 'мембранаға бекімейді', x: 62, y: 146 }, { id: 'p1', kz: 'Қысқа пептид (8–10 аминқышқыл)', x: 90, y: 76, dx: 0, dy: -28 },
      { id: 'a1', kz: 'MHC II α-тізбегі', x: 240, y: 146 }, { id: 'b1', kz: 'MHC II β-тізбегі', info: 'β2 доменіне CD4 байланысады', x: 300, y: 146 }, { id: 'p2', kz: 'Ұзын пептид (15–24 аминқышқыл)', info: 'ойықтың екі шеті ашық', x: 270, y: 80, dx: 0, dy: -30 }, { id: 'mem', kz: 'Жасуша мембранасы', x: 180, y: 238 },
    ],
  },
  {
    kind: 'flow', id: 'immuno-complement', subject: 'immuno', topics: ['immuno-03'], title: 'Комплемент жолдары', sources: [], w: 360, h: 430,
    nodes: [{ id: 'cl', t: 'Классикалық: антидене, C1', x: 64, y: 40, w: 116, tone: 1 }, { id: 'le', t: 'Лектиндік: MBL, MASP', x: 180, y: 40, w: 104, tone: 1 }, { id: 'al', t: 'Альтернативті: C3(H₂O), B, D', x: 298, y: 40, w: 112, tone: 1 }, { id: 'c3a', t: 'C4b2a', x: 122, y: 130, w: 80 }, { id: 'c3b', t: 'C3bBb', x: 298, y: 130, w: 80 }, { id: 'c3', t: 'C3 ыдырауы', x: 180, y: 210, w: 116, tone: 3 }, { id: 'ana', t: 'C3a, C5a: қабыну', x: 298, y: 270, w: 112, tone: 2 }, { id: 'ops', t: 'C3b: опсонизация', x: 62, y: 270, w: 112, tone: 2 }, { id: 'c5', t: 'C5-конвертаза', x: 180, y: 320, w: 116 }, { id: 'mac', t: 'C5b–C9: мембрана шабуылдаушы кешен', x: 180, y: 396, w: 236, tone: 3 }],
    edges: [{ from: 'cl', to: 'c3a' }, { from: 'le', to: 'c3a' }, { from: 'al', to: 'c3b' }, { from: 'c3a', to: 'c3', t: 'C3-конвертаза', lx: 84, ly: 172 }, { from: 'c3b', to: 'c3' }, { from: 'c3', to: 'ana' }, { from: 'c3', to: 'ops' }, { from: 'c3', to: 'c5' }, { from: 'c5', to: 'mac' }],
  },
  {
    kind: 'flow', id: 'immuno-thymus', subject: 'immuno', topics: ['immuno-08'], title: 'Т-жасушаның тимуста сұрыпталуы', sources: [], w: 360, h: 470,
    nodes: [{ id: 'dn', t: 'DN: CD4⁻CD8⁻', x: 110, y: 30, w: 172 }, { id: 'dp', t: 'DP: CD4⁺CD8⁺', x: 110, y: 120, w: 172 }, { id: 'pos', t: 'Оң селекция: қыртыс', x: 104, y: 210, w: 160, tone: 1 }, { id: 'neg', t: 'Теріс селекция: ми заты', x: 98, y: 310, w: 184, tone: 1 }, { id: 'cd4', t: 'CD4⁺ (MHC II)', x: 80, y: 430, w: 124, tone: 2 }, { id: 'cd8', t: 'CD8⁺ (MHC I)', x: 240, y: 430, w: 124, tone: 2 }, { id: 'neglect', t: 'Елеусіз өлім', x: 298, y: 210, w: 104, tone: 3 }, { id: 'del', t: 'Клон жойылуы', x: 298, y: 310, w: 104, tone: 3 }],
    edges: [{ from: 'dn', to: 'dp', t: 'β-селекция, TCR β', id: 'e1', lx: 250, ly: 76 }, { from: 'dp', to: 'pos', t: 'өз MHC-ін тани ма?', id: 'e2', lx: 246, ly: 166 }, { from: 'pos', to: 'neglect', t: 'жоқ', lx: 214, ly: 192 }, { from: 'pos', to: 'neg', t: 'өз антигеніне тым күшті ме? (AIRE)', id: 'e3', lx: 238, ly: 256 }, { from: 'neg', to: 'del', t: 'иә', lx: 216, ly: 292 }, { from: 'neg', to: 'cd4' }, { from: 'neg', to: 'cd8' }],
  },
  {
    kind: 'flow', id: 'immuno-cytokines', subject: 'immuno', topics: ['immuno-09'], title: 'Т-хелперлер және цитокиндер картасы', sources: [], w: 360, h: 420,
    nodes: [{ id: 'th0', t: 'Наивті CD4⁺', x: 48, y: 200, w: 88, tone: 1 }, { id: 'th1', t: 'Th1', x: 180, y: 40, w: 60 }, { id: 'th2', t: 'Th2', x: 180, y: 150, w: 60 }, { id: 'th17', t: 'Th17', x: 180, y: 260, w: 60 }, { id: 'treg', t: 'Treg', x: 180, y: 370, w: 60 }, { id: 'ifn', t: 'IFN-γ: макрофаг', x: 294, y: 40, w: 122, tone: 2 }, { id: 'il4', t: 'IL-4, IL-5, IL-13: IgE, эозинофил', x: 294, y: 150, w: 122, tone: 2 }, { id: 'il17', t: 'IL-17, IL-22: нейтрофил, барьер', x: 294, y: 260, w: 122, tone: 2 }, { id: 'il10', t: 'IL-10, TGF-β: тежеу', x: 294, y: 370, w: 122, tone: 2 }],
    edges: [{ from: 'th0', to: 'th1', t: 'IL-12, IFN-γ', id: 'e1', lx: 86, ly: 96 }, { from: 'th0', to: 'th2', t: 'IL-4', id: 'e2', lx: 114, ly: 156 }, { from: 'th0', to: 'th17', t: 'TGF-β + IL-6', id: 'e3', lx: 122, ly: 222 }, { from: 'th0', to: 'treg', t: 'TGF-β, IL-2', id: 'e4', lx: 82, ly: 312 }, { from: 'th1', to: 'ifn' }, { from: 'th2', to: 'il4' }, { from: 'th17', to: 'il17' }, { from: 'treg', to: 'il10' }],
  },
  {
    kind: 'pins', id: 'immuno-response', subject: 'immuno', topics: ['immuno-12', 'immuno-10'], title: 'Біріншілік және екіншілік жауап', sources: [], w: 360, h: 270,
    art: <>
      <path d="M40 16v210h306" className="a-axis" /><path d="M60 226c26 0 30-50 50-50s20 40 60 44" className="a-curve a-curve2" /><path d="M66 226c40 0 44-34 66-34s30 14 60 18" className="a-curve" /><path d="M200 214c20 0 24-176 52-176s36 40 88 56" className="a-curve" /><path d="M200 224c18 0 24-48 40-48s24 36 60 42" className="a-curve a-curve2" /><path d="M56 226v14M200 226v14" className="a-arrow" />
      <text x="196" y="262" textAnchor="middle" className="a-cap">Уақыт</text><text x="22" y="120" textAnchor="middle" transform="rotate(-90 22 120)" className="a-cap">Антидене титрі</text>
    </>,
    labels: [
      { id: 'a1', kz: 'Антигенмен бірінші кездесу', x: 56, y: 236 }, { id: 'a2', kz: 'Антигенмен қайта кездесу', x: 200, y: 236 }, { id: 'lag', kz: 'Латентті кезең', info: 'біріншілік жауапта ұзағырақ', x: 70, y: 218 }, { id: 'igm', kz: 'Біріншілік жауаптағы IgM', x: 108, y: 176 }, { id: 'igg1', kz: 'Біріншілік жауаптағы IgG', x: 140, y: 194 }, { id: 'igg2', kz: 'Екіншілік жауаптағы IgG', info: 'тезірек, жоғарырақ, аффиндігі күштірек', x: 252, y: 40 },
    ],
  },
];
