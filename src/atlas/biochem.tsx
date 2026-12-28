import type { FlowEdge, FlowNode, Scheme } from './types.ts';

const col = (x: number, y0: number, dy: number, names: [string, string][], tone?: 1 | 2 | 3): FlowNode[] => names.map(([id, t], i) => ({ id, t, x, y: y0 + i * dy, w: 186, tone }));
const seq = (ids: string[], labels: string[]): FlowEdge[] => labels.map((t, i) => ({ from: ids[i], to: ids[i + 1], t, id: `e${i + 1}` }));

const kr: [string, string, number, number][] = [['oa', 'Оксалоацетат', 180, 30], ['cit', 'Цитрат', 280, 88], ['iso', 'Изоцитрат', 290, 176], ['akg', 'α-кетоглутарат', 280, 264], ['suc-coa', 'Сукцинил-КоА', 180, 330], ['suc', 'Сукцинат', 78, 264], ['fum', 'Фумарат', 68, 176], ['mal', 'Малат', 78, 88]];
const gly: [string, string][] = [['glc', 'Глюкоза'], ['g6p', 'Глюкозо-6-фосфат'], ['f6p', 'Фруктозо-6-фосфат'], ['f16', 'Фруктозо-1,6-бисфосфат'], ['gap', 'Глицеральдегид-3-фосфат'], ['bpg', '1,3-бисфосфоглицерат'], ['3pg', '3-фосфоглицерат'], ['2pg', '2-фосфоглицерат'], ['pep', 'Фосфоенолпируват'], ['pyr', 'Пируват'], ['lac', 'Лактат']];

export const biochem: Scheme[] = [
  {
    kind: 'flow', id: 'biochem-krebs', subject: 'biochem', topics: ['biochem-10'], title: 'Кребс циклі', sources: [], w: 360, h: 368, note: 'Бір айналымда: 3 НАДН, 1 ФАДН₂, 1 ГТФ, 2 СО₂.',
    nodes: kr.map(([id, t, x, y]) => ({ id, t, x, y, w: 108 })),
    edges: [
      { from: 'oa', to: 'cit', t: 'цитратсинтаза', id: 'e1', lx: 306, ly: 40, bend: 14 }, { from: 'cit', to: 'iso', t: 'аконитаза', id: 'e2', lx: 242, ly: 132, bend: 14 }, { from: 'iso', to: 'akg', t: 'изоцитрат-ДГ', id: 'e3', lx: 240, ly: 212, bend: 14 }, { from: 'akg', to: 'suc-coa', t: 'α-КГ-ДГ кешені', id: 'e4', lx: 298, ly: 326, bend: 14 },
      { from: 'suc-coa', to: 'suc', t: 'сукцинил-КоА-синтетаза', id: 'e5', lx: 80, ly: 355, bend: 14 }, { from: 'suc', to: 'fum', t: 'сукцинат-ДГ', id: 'e6', lx: 120, ly: 228, bend: 14 }, { from: 'fum', to: 'mal', t: 'фумараза', id: 'e7', lx: 112, ly: 132, bend: 14 }, { from: 'mal', to: 'oa', t: 'малат-ДГ', id: 'e8', lx: 66, ly: 42, bend: 14 },
    ],
  },
  {
    kind: 'flow', id: 'biochem-glycolysis', subject: 'biochem', topics: ['biochem-12'], title: 'Анаэробты гликолиз', sources: [], w: 360, h: 640, note: 'Глюкоза → 2 лактат. Таза ұтыс – 2 АТФ. Қайтымсыз: гексокиназа, фосфофруктокиназа-1, пируваткиназа.',
    nodes: col(100, 26, 58, gly),
    edges: seq(gly.map((g) => g[0]), ['гексокиназа (−АТФ)', 'фосфоглюкоизомераза', 'фосфофруктокиназа-1 (−АТФ)', 'альдолаза', 'ГАФ-дегидрогеназа (+НАДН)', 'фосфоглицераткиназа (+АТФ)', 'фосфоглицератмутаза', 'енолаза', 'пируваткиназа (+АТФ)', 'лактатдегидрогеназа']).map((e) => ({ ...e, lx: 270 })),
  },
  {
    kind: 'flow', id: 'biochem-etc', subject: 'biochem', topics: ['biochem-11'], title: 'Тыныс алу тізбегі', sources: [], w: 360, h: 380, note: 'Ингибиторлар: ротенон – I, антимицин А – III, цианид – IV, олигомицин – АТФ-синтаза.',
    nodes: [{ id: 'nadh', t: 'НАДН', x: 60, y: 30, w: 84, tone: 2 }, { id: 'fadh', t: 'Сукцинат (ФАДН₂)', x: 286, y: 30, w: 134, tone: 2 }, { id: 'c1', t: 'I кешен', x: 60, y: 100, w: 90 }, { id: 'c2', t: 'II кешен', x: 286, y: 100, w: 90 }, { id: 'q', t: 'Убихинон (KoQ)', x: 172, y: 150, w: 130, tone: 1 }, { id: 'c3', t: 'III кешен', x: 172, y: 210, w: 90 }, { id: 'cc', t: 'Цитохром c', x: 172, y: 266, w: 100, tone: 1 }, { id: 'c4', t: 'IV кешен', x: 172, y: 322, w: 90 }, { id: 'o2', t: 'О₂ → Н₂О', x: 306, y: 322, w: 90, tone: 2 }, { id: 'atp', t: 'АТФ-синтаза', x: 56, y: 266, w: 100, tone: 3 }],
    edges: [{ from: 'nadh', to: 'c1' }, { from: 'fadh', to: 'c2' }, { from: 'c1', to: 'q' }, { from: 'c2', to: 'q' }, { from: 'q', to: 'c3' }, { from: 'c3', to: 'cc' }, { from: 'cc', to: 'c4' }, { from: 'c4', to: 'o2' }, { from: 'c3', to: 'atp', dash: true, t: 'Н⁺ градиенті', lx: 76, ly: 210 }],
  },
  {
    kind: 'flow', id: 'biochem-beta', subject: 'biochem', topics: ['biochem-16'], title: 'Май қышқылдарының β-тотығуы', sources: [], w: 360, h: 400, note: 'Бір айналым: 1 ФАДН₂, 1 НАДН, 1 ацетил-КоА; тізбек 2 көміртекке қысқарады.',
    nodes: [{ id: 'acyl', t: 'Ацил-КоА', x: 100, y: 30, w: 172 }, { id: 'enoyl', t: 'транс-Δ²-еноил-КоА', x: 100, y: 110, w: 172 }, { id: 'hyd', t: '3-гидроксиацил-КоА', x: 100, y: 190, w: 172 }, { id: 'keto', t: '3-кетоацил-КоА', x: 100, y: 270, w: 172 }, { id: 'ac', t: 'Ацетил-КоА', x: 72, y: 360, w: 116, tone: 2 }, { id: 'short', t: 'Ацил-КоА (−2С)', x: 246, y: 360, w: 140, tone: 1 }],
    edges: [{ from: 'acyl', to: 'enoyl', t: 'ацил-КоА-ДГ (ФАДН₂)', id: 'e1', lx: 252, ly: 72 }, { from: 'enoyl', to: 'hyd', t: 'еноил-КоА-гидратаза', id: 'e2', lx: 248, ly: 152 }, { from: 'hyd', to: 'keto', t: 'гидроксиацил-КоА-ДГ (НАДН)', id: 'e3', lx: 256, ly: 232 }, { from: 'keto', to: 'ac', t: 'тиолаза', id: 'e4', lx: 190, ly: 310 }, { from: 'keto', to: 'short' }],
  },
  {
    kind: 'flow', id: 'biochem-urea', subject: 'biochem', topics: ['biochem-20'], title: 'Мочевина (несепнәр) циклі', sources: [], w: 360, h: 370, note: 'Митохондрияда: карбамоилфосфат пен цитруллин. Қалғаны цитозольде.',
    nodes: [{ id: 'nh3', t: 'NH₃ + СО₂', x: 70, y: 30, w: 100, tone: 2 }, { id: 'cp', t: 'Карбамоилфосфат', x: 258, y: 30, w: 150, tone: 1 }, { id: 'citr', t: 'Цитруллин', x: 270, y: 130, w: 110 }, { id: 'as', t: 'Аргининсукцинат', x: 270, y: 230, w: 140 }, { id: 'arg', t: 'Аргинин', x: 160, y: 310, w: 100 }, { id: 'orn', t: 'Орнитин', x: 78, y: 170, w: 100 }, { id: 'urea', t: 'Мочевина', x: 56, y: 344, w: 96, tone: 2 }, { id: 'fum', t: 'Фумарат', x: 304, y: 344, w: 90, tone: 2 }],
    edges: [{ from: 'nh3', to: 'cp', t: 'КФС-I', id: 'e1', lx: 152, ly: 14 }, { from: 'cp', to: 'citr', t: 'орнитинкарбамоилтрансфераза', id: 'e2', lx: 134, ly: 82 }, { from: 'orn', to: 'citr' }, { from: 'citr', to: 'as', t: 'аргининсукцинатсинтетаза', id: 'e3', lx: 226, ly: 180 }, { from: 'as', to: 'arg', t: 'аргининсукцинатлиаза', id: 'e4', lx: 172, ly: 262 }, { from: 'arg', to: 'orn', t: 'аргиназа', id: 'e5', lx: 64, ly: 236 }, { from: 'arg', to: 'urea' }, { from: 'as', to: 'fum' }],
  },
  {
    kind: 'flow', id: 'biochem-heme', subject: 'biochem', topics: ['biochem-22'], title: 'Гемнің ыдырауы', sources: [], w: 360, h: 460,
    nodes: [{ id: 'heme', t: 'Гем', x: 100, y: 26, w: 172 }, { id: 'bv', t: 'Биливердин', x: 100, y: 96, w: 172 }, { id: 'ub', t: 'Бос (тура емес) билирубин', x: 100, y: 166, w: 190 }, { id: 'alb', t: 'Альбуминмен бауырға', x: 100, y: 236, w: 172, tone: 1 }, { id: 'cb', t: 'Билирубин-диглюкуронид', x: 100, y: 306, w: 190 }, { id: 'ubg', t: 'Уробилиноген', x: 100, y: 376, w: 172 }, { id: 'st', t: 'Стеркобилин', x: 80, y: 436, w: 120, tone: 2 }, { id: 'uro', t: 'Уробилин', x: 260, y: 436, w: 110, tone: 2 }],
    edges: [{ from: 'heme', to: 'bv', t: 'гемоксигеназа (СО, Fe)', id: 'e1', lx: 278, ly: 62 }, { from: 'bv', to: 'ub', t: 'биливердинредуктаза', id: 'e2', lx: 276, ly: 132 }, { from: 'ub', to: 'alb' }, { from: 'alb', to: 'cb', t: 'УДФ-глюкуронилтрансфераза', id: 'e3', lx: 266, ly: 272 }, { from: 'cb', to: 'ubg', t: 'ішек бактериялары', id: 'e4', lx: 270, ly: 342 }, { from: 'ubg', to: 'st', t: 'нәжіс', lx: 50, ly: 408 }, { from: 'ubg', to: 'uro', t: 'несеп', lx: 214, ly: 402 }],
  },
  {
    kind: 'pins', id: 'biochem-kinetics', subject: 'biochem', topics: ['biochem-05'], title: 'Фермент кинетикасының графигі', sources: [], w: 360, h: 270,
    art: <>
      <path d="M50 20v210h290" className="a-axis" /><path d="M50 50h290" className="a-dash" /><path d="M50 140h56v90" className="a-dash" /><path d="M50 230C80 90 150 58 340 54" className="a-curve" /><path d="M50 230C110 110 210 70 340 60" className="a-curve a-curve2" /><path d="M50 230C80 160 150 144 340 142" className="a-curve a-curve3" />
      <text x="196" y="258" textAnchor="middle" className="a-cap">Субстрат концентрациясы [S]</text><text x="26" y="130" textAnchor="middle" transform="rotate(-90 26 130)" className="a-cap">Жылдамдық V</text>
    </>,
    labels: [
      { id: 'vmax', kz: 'Vmax', info: 'барлық фермент қаныққандағы ең жоғары жылдамдық', x: 76, y: 50 }, { id: 'half', kz: '½ Vmax', x: 56, y: 140 }, { id: 'km', kz: 'Km', info: 'жылдамдық ½ Vmax болатын субстрат концентрациясы', x: 106, y: 226 },
      { id: 'norm', kz: 'Ингибиторсыз қисық', x: 140, y: 80 }, { id: 'comp', kz: 'Бәсекелес ингибитор қисығы', info: 'Km артады, Vmax өзгермейді', x: 172, y: 104 }, { id: 'non', kz: 'Бәсекелес емес ингибитор қисығы', info: 'Vmax төмендейді, Km өзгермейді', x: 250, y: 143 },
    ],
  },
];
