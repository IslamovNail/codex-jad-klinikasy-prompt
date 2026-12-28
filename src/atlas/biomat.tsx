import type { Scheme } from './types.ts';

const MOLAR = 'M20 60C14 30 30 14 50 20c10 4 20 4 30 0 20-6 36 10 30 40-3 16-8 24-10 40-2 24-6 44-14 44s-6-26-21-26-13 26-21 26-12-20-14-44c-2-16-7-24-10-40Z';
const INC = 'M32 16c10-4 36-4 46 0 4 20 0 44-4 62-3 24-8 62-19 62S39 102 36 78c-4-18-8-42-4-62Z';
const Crown = ({ x, y, d, children }: { x: number; y: number; d: string; children?: React.ReactNode }) => <g transform={`translate(${x} ${y})`}><path d={d} className="a-enamel a-line" />{children}</g>;

const ENAMEL = 'M70 190C40 90 70 40 120 46c20 4 40 4 60 0 50-6 80 44 50 144Z';
const DENTIN = 'M84 190C62 108 84 66 122 72c18 4 38 4 56 0 38-6 60 36 38 118l-10 100H94Z';
const PULP = 'M126 290c-2-60-14-90-8-118 4-14 14-8 20-18 6 8 18 8 24 0 6 10 16 4 20 18 6 28-6 58-8 118Z';
const Tooth = () => <><path d={ENAMEL} className="a-enamel a-line" /><path d={DENTIN} className="a-dentin a-line" /><path d={PULP} className="a-pulp a-line" /><path d="M20 206q30-20 64 0l8 84H20ZM280 206q-30-20-64 0l-8 84h72Z" className="a-gum" /></>;

const burs: [string, string, string, string][] = [['black', '#22262a', 'Қара сақина', 'өте ірі түйіршік'], ['green', '#2f8f4e', 'Жасыл сақина', 'ірі түйіршік'], ['blue', '#2b63b8', 'Көк сақина', 'орташа (стандартты) түйіршік'], ['red', '#c8322b', 'Қызыл сақина', 'ұсақ түйіршік'], ['yellow', '#e2b714', 'Сары сақина', 'өте ұсақ түйіршік'], ['white', '#f7f7f4', 'Ақ сақина', 'ультра ұсақ түйіршік']];
const cavity = (d: string, c = 'a-void') => <path d={d} className={`${c} a-line`} />;
const BOX = 'M116 40h68v66l-6 8h-56l-6-8Z';

export const biomat: Scheme[] = [
  {
    kind: 'pins', id: 'biomat-black', subject: 'biomat', topics: ['biomat-03', 'biomat-04', 'biomat-06', 'biomat-08', 'biomat-10', 'biomat-12', 'biomat-13'], title: 'Блэк бойынша қуыс кластары', sources: [], w: 360, h: 350,
    note: '6-класты Блэктің өзі сипаттамаған, ол кейін қосылған.',
    art: <>
      <Crown x={0} y={10} d={MOLAR}><path d="M40 42q12 10 25 0t25 0" className="a-caries-l" /><path d="M65 26v30" className="a-caries-l" /></Crown>
      <Crown x={118} y={10} d={MOLAR}><ellipse cx="107" cy="58" rx="8" ry="13" className="a-caries" /></Crown>
      <Crown x={244} y={10} d={INC}><ellipse cx="76" cy="46" rx="6" ry="11" className="a-caries" /></Crown>
      <Crown x={10} y={184} d={INC}><path d="M62 12c10 0 14 2 16 4 2 10 2 18 1 26-9-4-15-16-17-30Z" className="a-caries" /></Crown>
      <Crown x={126} y={184} d={INC}><path d="M38 82c10 6 24 6 34 0l-2 10c-10 5-20 5-30 0Z" className="a-caries" /></Crown>
      <Crown x={236} y={184} d={MOLAR}><circle cx="40" cy="22" r="8" className="a-caries" /></Crown>
      {['1', '2', '3', '4', '5', '6'].map((n, i) => <text key={n} x={[65, 183, 299, 65, 181, 301][i]} y={i < 3 ? 172 : 346} textAnchor="middle" className="a-cap a-hide">{n}-класс</text>)}
    </>,
    labels: [
      { id: 'c1', kz: '1-класс', info: 'фиссуралар мен табиғи шұңқырлар', x: 65, y: 54 }, { id: 'c2', kz: '2-класс', info: 'премоляр мен молярдың жанасу беті', x: 225, y: 68 },
      { id: 'c3', kz: '3-класс', info: 'күрек пен сүйір тістің жанасу беті, кесу бұрышы сақталған', x: 320, y: 56 }, { id: 'c4', kz: '4-класс', info: 'күрек пен сүйір тістің жанасу беті, кесу бұрышы бұзылған', x: 82, y: 208 },
      { id: 'c5', kz: '5-класс', info: 'тіс мойны маңы', x: 181, y: 272 }, { id: 'c6', kz: '6-класс', info: 'төмпешік ұшы мен кесу қыры', x: 276, y: 206 },
    ],
  },
  {
    kind: 'pins', id: 'biomat-cavity', subject: 'biomat', topics: ['biomat-03', 'biomat-04', 'biomat-05'], title: 'Тіс қабаттары және қуыс элементтері', sources: [], w: 300, h: 290,
    art: <><Tooth />{cavity(BOX)}</>,
    labels: [
      { id: 'enamel', kz: 'Эмаль', la: 'enamelum', x: 74, y: 100 }, { id: 'dentin', kz: 'Дентин', la: 'dentinum', x: 100, y: 200 }, { id: 'pulp', kz: 'Ұлпа (пульпа)', la: 'pulpa dentis', x: 150, y: 210 },
      { id: 'wall', kz: 'Қуыс қабырғасы', x: 184, y: 74 }, { id: 'floor', kz: 'Қуыс түбі', x: 150, y: 114 }, { id: 'edge', kz: 'Қуыс жиегі', x: 116, y: 46 }, { id: 'angle', kz: 'Қабырға мен түп арасындағы бұрыш', x: 119, y: 110 }, { id: 'gum', kz: 'Қызылиек', la: 'gingiva', x: 40, y: 236 },
    ],
  },
  {
    kind: 'steps', id: 'biomat-steps', subject: 'biomat', topics: ['biomat-03', 'biomat-04', 'biomat-05', 'biomat-24', 'biomat-28'], title: 'Тісжегіден пломбаға дейін', sources: [], w: 300, h: 290,
    frames: [
      { t: 'Тісжегі', d: 'Эмальдағы тесік кішкентай, астындағы дентин кең жұмсарған.', art: <><Tooth /><path d="M143 40h14l22 48q-29 34-58 0Z" className="a-caries" /></> },
      { t: 'Ашу', d: 'Тірексіз, салбырап тұрған эмаль алынады.', art: <><Tooth /><path d="M128 40h44l8 48q-30 34-60 0Z" className="a-caries" />{cavity('M128 40h44v22h-44Z')}</> },
      { t: 'Кеңейту', d: 'Зақымданған фиссуралар ашылып, қуыс шегі анықталады.', art: <><Tooth /><path d="M116 60h68l-4 28q-30 34-60 0Z" className="a-caries" />{cavity('M116 40h68v28h-68Z')}</> },
      { t: 'Некрэктомия', d: 'Жұмсарған дентин экскаватормен және баяу шар бормен алынады.', art: <><Tooth />{cavity('M116 40h68v48q-34 34-68 0Z')}</> },
      { t: 'Қалыптастыру', d: 'Қабырға, түп және бұрыш материалға сай пішінделеді.', art: <><Tooth />{cavity(BOX)}</> },
      { t: 'Жиекті өңдеу', d: 'Эмаль жиегі тегістеледі, қуыс шайылып, кептіріледі.', art: <><Tooth />{cavity('M108 40h84l-8 12v54l-6 8h-56l-6-8V52Z')}</> },
      { t: 'Қышқылмен өңдеу', d: '35–37% фосфор қышқылы: алдымен эмаль, соңында дентин. Сосын мұқият шаю.', art: <><Tooth />{cavity('M108 40h84l-8 12v54l-6 8h-56l-6-8V52Z')}<path d="M110 42l8 12v50l6 8h52l6-8V54l8-12" className="a-etch" /></> },
      { t: 'Адгезив', d: 'Праймер мен бонд сіңіріліп, жұқартылып, жарықпен қатайтылады.', art: <><Tooth />{cavity('M108 40h84l-8 12v54l-6 8h-56l-6-8V52Z')}<path d="M110 42l8 12v50l6 8h52l6-8V54l8-12" className="a-bond" /></> },
      { t: 'Композитті қабаттап салу', d: 'Әр қабат шамамен 2 мм болады, әрқайсысы бөлек қатайтылады.', art: <><Tooth /><path d="M116 88h68v18l-6 8h-56l-6-8Z" className="a-comp a-line" /><path d="M116 64l68 24h-68Z" className="a-comp a-line" /><path d="M116 64V52h68v36Z" className="a-comp a-line" /></> },
      { t: 'Өңдеу мен жылтырату', d: 'Окклюзия көшірме қағазбен тексеріліп, бет тегістеледі, жылтыратылады.', art: <><Tooth /><path d="M108 44q42 14 84 0l-8 10v52l-6 8h-56l-6-8V54Z" className="a-comp a-line" /></> },
    ],
  },
  {
    kind: 'pins', id: 'biomat-burs', subject: 'biomat', topics: ['biomat-02'], title: 'Алмас бор сақиналары', sources: [], w: 360, h: 230,
    note: 'Ірісінен ұсағына қарай солдан оңға.',
    art: <>{burs.map(([k, c], i) => <g key={k} transform={`translate(${30 + i * 60} 0)`}><path d="M-3 20h6v90h-6z" className="a-metal a-line" /><path d="M-5 92H5v10H-5z" fill={c} className="a-line" /><path d="M-6 110H6l3 80q-9 10-18 0Z" className="a-metal a-line" />{Array.from({ length: 12 }, (_, n) => <circle key={n} cx={-5 + (n % 3) * 5} cy={122 + Math.floor(n / 3) * 18} r={2.6 - i * 0.4} className="a-ink" />)}</g>)}</>,
    labels: burs.map(([id, , kz, info], i) => ({ id, kz, info, x: 30 + i * 60, y: 97 })),
  },
  {
    kind: 'pins', id: 'biomat-sandwich', subject: 'biomat', topics: ['biomat-19', 'biomat-20', 'biomat-29'], title: 'Жабық және ашық сэндвич', sources: [], w: 360, h: 250,
    art: <>
      {[0, 180].map((dx) => <g key={dx} transform={`translate(${dx} 0)`}><path d="M20 120C14 50 40 26 70 30h40c30-4 56 20 50 90l-6 100H26Z" className="a-enamel a-line" /><path d="M36 124c-4-50 14-72 36-70h36c22-2 40 20 36 70l-4 96H40Z" className="a-dentin a-line" /><path d="M76 220c0-40-6-60 14-62s14 22 14 62Z" className="a-pulp a-line" /></g>)}
      <path d="M84 28h78v92H84Z" className="a-comp a-line" /><path d="M84 96h56v24H84Z" className="a-gic a-line" />
      <path d="M264 28h78v92h-78Z" className="a-comp a-line" /><path d="M264 92h78v28h-78Z" className="a-gic a-line" />
      <path d="M176 120q-16 10-16 100h20ZM356 120q-16 10-16 100h20Z" className="a-gum" />
      <text x="90" y="244" textAnchor="middle" className="a-cap a-hide">Жабық</text><text x="270" y="244" textAnchor="middle" className="a-cap a-hide">Ашық</text>
    </>,
    labels: [
      { id: 'closed', kz: 'Жабық сэндвичтегі шыны иономер', info: 'композитпен толық жабылған, ауыз қуысына шықпайды', x: 106, y: 108 }, { id: 'open', kz: 'Ашық сэндвичтегі шыны иономер', info: 'қызылиек жақ қабырғада ауыз қуысына ашық шығады', x: 326, y: 106 },
      { id: 'comp', kz: 'Композит', info: 'окклюзиялық жүкті көтереді', x: 120, y: 58 }, { id: 'gum', kz: 'Қызылиек', la: 'gingiva', x: 172, y: 180 },
    ],
  },
  {
    kind: 'pins', id: 'biomat-hybrid', subject: 'biomat', topics: ['biomat-21', 'biomat-22'], title: 'Гибридті қабат', sources: [], w: 360, h: 280,
    art: <>
      <path d="M0 0h360v60H0z" className="a-comp" /><path d="M0 60h360v36H0z" className="a-bondf" /><path d="M0 96h360v44H0z" className="a-hyb" /><path d="M0 140h360v140H0z" className="a-dentin" />
      {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${i * 17} 98q10 10 0 20t6 20`} className="a-coll" />)}
      {[60, 150, 240, 330].map((x) => <g key={x}><path d={`M${x - 12} 140h24v140h-24z`} className="a-tub" /><path d={`M${x - 14} 96h28l-4 60-6 60h-8l-6-60z`} className="a-bondf a-line" /></g>)}
      <path d="M0 60h360M0 96h360M0 140h360" className="a-line" fill="none" />
    </>,
    labels: [
      { id: 'comp', kz: 'Композит', x: 105, y: 30 }, { id: 'bond', kz: 'Адгезив (бонд) қабаты', x: 195, y: 78 }, { id: 'hyb', kz: 'Гибридті қабат', info: 'шайыр мен коллаген талшықтарының өзара сіңіскен аймағы', x: 105, y: 118 },
      { id: 'tag', kz: 'Шайыр таспасы (тег)', info: 'дентин түтікшесіне енген шайыр', x: 240, y: 170 }, { id: 'tub', kz: 'Дентин түтікшесі', la: 'tubulus dentinalis', x: 60, y: 254 }, { id: 'dent', kz: 'Өзгермеген минералды дентин', x: 195, y: 220 },
    ],
  },
  {
    kind: 'pins', id: 'biomat-matrix', subject: 'biomat', topics: ['biomat-31', 'biomat-32', 'biomat-06'], title: 'Секциялық матрица, сына, сақина', sources: [], w: 360, h: 270,
    art: <>
      <path d="M10 110C4 40 40 20 90 28c50-6 74 26 70 74-2 24-10 40-12 60l-6 90H30l-8-90C18 142 12 130 10 110Z" className="a-enamel a-line" /><path d="M350 110c6-70-30-90-80-82-50-6-74 26-74 74 2 24 14 40 16 60l6 90h112l8-90c4-20 10-32 12-52Z" className="a-enamel a-line" />
      <path d="M100 26c40 0 62 26 60 76-2 24-10 36-12 52h-48Z" className="a-comp a-line" />
      <path d="M160 34q14 40 9 70t-16 62" className="a-band" /><path d="M156 168l34-14 6 12-38 14Z" className="a-wood a-line" />
      <path d="M150 150C120 90 130 4 178 4s62 86 36 146" className="a-ring" /><path d="M138 146h20v14h-20zM200 146h20v14h-20z" className="a-metal a-line" />
      <path d="M152 190q26-26 60 0l8 70h-76Z" className="a-gum" />
    </>,
    labels: [
      { id: 'band', kz: 'Секциялық матрица', info: 'жоғалған жанасу бетінің қабырғасын уақытша алмастырады', x: 164, y: 60 }, { id: 'contact', kz: 'Жанасу нүктесі', la: 'punctum contactus', info: 'көрші тістермен жанасатын дөңес жер', x: 182, y: 100 },
      { id: 'wedge', kz: 'Сына', info: 'матрицаны мойын маңына қысып, тістерді аздап ажыратады', x: 178, y: 168 }, { id: 'ring', kz: 'Сақина', info: 'тістерді серпімді ажыратып, матрицаны қысып тұрады', x: 178, y: 6 },
      { id: 'papilla', kz: 'Тісаралық қызылиек бүртігі', la: 'papilla interdentalis', x: 184, y: 220 }, { id: 'fill', kz: 'Қалпына келтірілетін қабырға', x: 126, y: 80 },
    ],
  },
  {
    kind: 'pins', id: 'biomat-dam', subject: 'biomat', topics: ['biomat-30'], title: 'Коффердам жиынтығы', sources: [], w: 360, h: 320,
    art: <>
      <path d="M50 40h260v240H50z" className="a-dam a-line" /><path d="M40 20v240q0 40 40 40h200q40 0 40-40V20" className="a-frame" />
      {[60, 140, 220].map((y) => <path key={y} d={`M40 ${y}h14M320 ${y}h-14`} className="a-frame a-thin" />)}
      <g transform="translate(150 118) scale(.5)"><path d={MOLAR.replace(/c-2-16.*$/, 'Z')} className="a-enamel a-line" /></g>
      {[[112, 150], [92, 184], [250, 150]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="15" ry="12" className="a-enamel a-line" />)}
      <path d="M150 170q-10-40 30-46 44 2 40 46M146 166h22v14h-22zM202 166h22v14h-22z" className="a-clamp" />
      <path d="M233 136q10 14 0 30" className="a-floss" />
    </>,
    labels: [
      { id: 'sheet', kz: 'Латекс пердесі', info: 'тістерді сілекей мен тіннен бөліп тұрады', x: 180, y: 236 }, { id: 'frame', kz: 'Рамка', info: 'пердені керіп ұстайды', x: 40, y: 100 }, { id: 'clamp', kz: 'Кламмер (қысқыш)', info: 'пердені тіс мойнында бекітеді', x: 157, y: 172 },
      { id: 'hole', kz: 'Перфорация', info: 'перфоратормен тесілген, тіс өтетін тесік', x: 92, y: 184 }, { id: 'floss', kz: 'Флосс', info: 'пердені жанасу нүктесінен өткізеді', x: 238, y: 150 },
    ],
  },
];
