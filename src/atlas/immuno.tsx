import type { Scheme } from './types.ts';

export const immuno: Scheme[] = [
  {
    kind: 'pins', id: 'immuno-antibody', subject: 'immuno', topics: ['immuno-06'], title: 'Антидененің (IgG) құрылымы', sources: [], w: 360, h: 330,
    art: <>
      <path d="M150 160 82 40l22-13 72 125v158h-26Z" className="a-blue a-line" /><path d="M210 160 278 40l-22-13-72 125v158h26Z" className="a-blue a-line" />
      <path d="m66 48 62 106-20 12L46 60ZM294 48l-62 106 20 12L314 60Z" className="a-comp a-line" />
      <path d="M82 40l22-13 24 42-22 13ZM278 40l-22-13-24 42 22 13ZM66 48 46 60l25 43 20-12ZM294 48l20 12-25 43-20-12Z" className="a-red a-line" />
      <path d="M174 176h12M174 190h12M124 130l12-7M236 130l-12-7" className="a-bondl" /><path d="M150 240q-20 10-24 26" className="a-chain" />
    </>,
    labels: [
      { id: 'fab', kz: 'Fab-фрагмент', info: 'антигенді байланыстырады', x: 262, y: 122 }, { id: 'fc', kz: 'Fc-фрагмент', info: 'комплемент пен Fc-рецепторға байланысады', x: 196, y: 278 }, { id: 'var', kz: 'Вариабельді аймақ', info: 'антиген танитын CDR осында', x: 82, y: 66 },
      { id: 'heavy', kz: 'Ауыр тізбек (H)', x: 162, y: 226 }, { id: 'light', kz: 'Жеңіл тізбек (L)', x: 104, y: 136 }, { id: 'hinge', kz: 'Топса аймағы (hinge)', x: 162, y: 168 }, { id: 'ss', kz: 'Дисульфидтік байланыс', x: 181, y: 190 }, { id: 'sugar', kz: 'Көмірсулы тізбек', x: 128, y: 262 },
    ],
  },
  {
    kind: 'pins', id: 'immuno-mhc', subject: 'immuno', topics: ['immuno-05'], title: 'MHC I және MHC II', sources: [], w: 360, h: 300,
    art: <>
      <path d="M0 226h360v26H0z" className="a-dentin a-line" />
      <path d="M46 70q24-30 44 0v24H46ZM96 70q20-30 44 0v24H96Z" className="a-blue a-line" /><path d="M98 104h42v64H98Z" className="a-blue a-line" /><path d="M116 168h8v112h-8Z" className="a-blue a-line" /><path d="M46 108h42v58H46Z" className="a-comp a-line" /><path d="M66 58q26-12 54 0" className="a-pep" />
      <path d="M216 70q24-30 44 0v24h-44ZM266 70q20-30 44 0v24h-44Z" className="a-blue a-line" /><path d="M218 104h40v64h-40Z" className="a-blue a-line" /><path d="M268 104h40v64h-40Z" className="a-comp a-line" /><path d="M234 168h8v112h-8ZM284 168h8v112h-8Z" className="a-blue a-line" /><path d="M212 54q50-18 102 0" className="a-pep" />
      <path d="M266 70q20-30 44 0v24h-44Z" className="a-comp a-line" /><path d="M212 54q50-18 102 0" className="a-pep" />
      <text x="92" y="20" textAnchor="middle" className="a-cap a-hide">MHC I</text><text x="264" y="20" textAnchor="middle" className="a-cap a-hide">MHC II</text>
    </>,
    labels: [
      { id: 'a12', kz: 'α1 және α2 домендері', info: 'MHC I ойығын құрайды', x: 58, y: 82 }, { id: 'a3', kz: 'α3 домені', info: 'CD8 байланысатын жер', x: 119, y: 136 }, { id: 'b2m', kz: 'β2-микроглобулин', info: 'мембранаға бекімейді', x: 66, y: 138 }, { id: 'p1', kz: 'Қысқа пептид (8–10 аминқышқыл)', x: 93, y: 52 },
      { id: 'a1', kz: 'MHC II α-тізбегі', x: 238, y: 136 }, { id: 'b1', kz: 'MHC II β-тізбегі', info: 'β2 доменіне CD4 байланысады', x: 288, y: 136 }, { id: 'p2', kz: 'Ұзын пептид (15–24 аминқышқыл)', info: 'ойықтың екі шеті ашық', x: 262, y: 45 }, { id: 'mem', kz: 'Жасуша мембранасы', x: 180, y: 239 },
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
