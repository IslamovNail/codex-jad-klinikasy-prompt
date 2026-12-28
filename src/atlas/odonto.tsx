import type { Scheme } from './types.ts';

const stump = (d: string, x: number) => <g key={x} transform={`translate(${x} 0)`}><path d="M10 150h70l-8 110q-27 12-54 0Z" className="a-dentin a-line" /><path d={d} className="a-dentin a-line" /></g>;
const mini = (x: number, y: number, body: React.ReactNode) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}><path d="M8 40C2 10 20 2 36 6q14 4 28 0c16-4 34 4 28 34-3 14-8 20-10 34-2 20-6 40-12 40S62 92 50 92s-14 22-20 22-10-20-12-40C16 60 11 54 8 40Z" className="a-dentin a-line" />{body}</g>;

export const odonto: Scheme[] = [
  {
    kind: 'pins', id: 'odonto-margins', subject: 'odonto', topics: ['odonto-08', 'odonto-11', 'odonto-12', 'odonto-13'], title: 'Кертпе (шекара) түрлері', sources: [], w: 360, h: 280,
    art: <>
      {stump('M10 150 24 30q21-10 42 0l14 120Z', 0)}{stump('M10 150q13 0 15-14L30 30q15-8 30 0l5 106q2 14 15 14Z', 90)}{stump('M10 150v-12h18L31 30q14-8 28 0l3 108h18v12Z', 180)}{stump('M10 150v-6l6-8h12L31 30q14-8 28 0l3 106h12l6 8v6Z', 270)}
      <path d="M0 158h360" className="a-dash" />
    </>,
    labels: [
      { id: 'knife', kz: 'Пышақ тәрізді шекара', info: 'кертпесіз, қабырға мойынға біртіндеп түседі', x: 12, y: 144 }, { id: 'chamfer', kz: 'Шамфер', info: 'ойыс, дөңгелек кертпе', x: 110, y: 144 },
      { id: 'shoulder', kz: 'Иық', info: 'қабырғаға шамамен 90° бұрышпен түсетін жалпақ кертпе', x: 200, y: 140 }, { id: 'bevel', kz: 'Қиғашталған иық', info: 'иықтың сыртқы қыры қиғаш кесілген', x: 283, y: 138 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-taper', subject: 'odonto', topics: ['odonto-08', 'odonto-12', 'odonto-14'], title: 'Тіс тұқылының пішіні мен конустығы', sources: [], w: 360, h: 300,
    note: 'Бұрыш көрнекі болу үшін үлкейтіп салынған. Қарама-қарсы қабырғалардың жалпы конустығы 6° маңында (дереккөздерде 4–10°) болуы ұсынылады.',
    art: <>
      <path d="M110 210h140l-14 90H124Z" className="a-dentin a-line" /><path d="M110 210v-14h22L146 70q34-10 68 0l14 126h22v14Z" className="a-dentin a-line" />
      <path d="M110 90 90 20M132 196 153 10M228 196 207 10" className="a-dash" /><path d="M153 22q27-12 54 0" className="a-arrow" /><path d="M280 70v126M274 70h12M274 196h12" className="a-arrow" /><path d="M60 214q40-22 72-4M300 214q-40-22-72-4" className="a-gumline" />
    </>,
    labels: [
      { id: 'taper', kz: 'Жалпы конустық (конвергенция) бұрышы', info: 'қарама-қарсы қабырғалар арасындағы бұрыш', x: 180, y: 16 }, { id: 'height', kz: 'Тұқыл биіктігі', info: 'биіктік артқан сайын ретенция күшейеді', x: 280, y: 132 },
      { id: 'occl', kz: 'Окклюзиялық бет', la: 'facies occlusalis', x: 180, y: 66 }, { id: 'axial', kz: 'Осьтік қабырға', x: 138, y: 140 }, { id: 'margin', kz: 'Кертпе', x: 118, y: 203 }, { id: 'gum', kz: 'Қызылиек жиегі', la: 'margo gingivalis', x: 72, y: 208 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-depth', subject: 'odonto', topics: ['odonto-13', 'odonto-12', 'odonto-08'], title: 'Металлокерамикаға егеу тереңдігінің картасы', sources: [], w: 360, h: 300,
    note: 'Сандар – жиі ұсынылатын аралық. Жүйе өндірушісінің нұсқауы басым.',
    art: <>
      <path d="M90 200C70 90 110 30 150 40q30 8 60 0c40-10 80 50 60 160l-18 90H108Z" className="a-enamel a-line" /><path d="M112 200C100 120 126 76 152 80q28 6 56 0c26-4 52 40 40 120l-14 90H126Z" className="a-dentin a-line" /><path d="M150 290c0-60-10-90 8-104 8 8 36 8 44 0 18 14 8 44 8 104Z" className="a-pulp a-line" />
      <path d="M180 44v38M88 140h22M272 140h-22M96 200h16" className="a-arrow" />
    </>,
    labels: [
      { id: 'occl', kz: 'Окклюзиялық бет: 1,5–2 мм', x: 180, y: 60 }, { id: 'vest', kz: 'Вестибулярлы қабырға: 1,2–1,5 мм', info: 'металл, опак және керамика қабаттарына орын', x: 98, y: 140 }, { id: 'ling', kz: 'Керамикасыз тіл жақ қабырға: 0,5–1 мм', info: 'тек металл жабатын бет', x: 262, y: 140 },
      { id: 'pulp', kz: 'Ұлпа (пульпа)', la: 'pulpa dentis', info: 'егеу кезінде қызудан қорғалатын тін', x: 180, y: 240 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-types', subject: 'odonto', topics: ['odonto-09', 'odonto-10', 'odonto-11'], title: 'Тіс қатты тінін қалпына келтіретін протездер', sources: [], w: 360, h: 300,
    art: <>
      {mini(10, 10, <path d="M34 4h32l-4 28H38Z" className="a-gold a-line" />)}{mini(130, 10, <path d="M8 34C4 8 20 2 36 6q14 4 28 0c16-4 32 4 28 28H66l-4 12H38l-4-12Z" className="a-gold a-line" />)}
      <g transform="translate(262 10)"><path d="M20 8q26-10 46 0c4 22-2 40-6 56-4 24-8 50-17 50S28 88 26 64C22 48 14 30 20 8Z" className="a-dentin a-line" /><path d="M20 8q-10 26 4 54l6-2Q20 34 27 6Z" className="a-comp a-line" /></g>
      <g transform="translate(20 160)"><path d="M20 40h50l-8 76q-17 14-34 0Z" className="a-dentin a-line" /><path d="M41 40h8l-2 58h-4Z" className="a-metal a-line" /><path d="M24 12q21-10 42 0l4 28H20Z" className="a-metal a-line" /></g>
      {mini(130, 160, <path d="M6 48C-2 8 18-2 36 2q14 4 28 0c18-4 38 6 30 46l-10 6H16Z" className="a-comp a-line" />)}
      <g transform="translate(246 160) scale(.5)">{mini(0, 0, null)}{mini(116, 0, null)}<path d="M4 50C-4 6 20-2 40 2h140c20-4 44 4 36 48l-10 6h-80l-8 20q-8 8-16 0l-8-20H14Z" className="a-gold a-line" /></g>
    </>,
    labels: [
      { id: 'inlay', kz: 'Қондырма (inlay)', info: 'қуыс ішінде, төмпешікті жаппайды', x: 60, y: 28 }, { id: 'onlay', kz: 'Төмпешікті жабатын қондырма (onlay)', info: 'кемінде бір төмпешікті жабады', x: 180, y: 26 }, { id: 'veneer', kz: 'Винир', info: 'вестибулярлы бетті жабатын жұқа қабат', x: 285, y: 44 },
      { id: 'post', kz: 'Штифт пен тұқыл', info: 'түбір өзегіне бекіп, тұқыл бөлігін ұстайды', x: 65, y: 226 }, { id: 'crown', kz: 'Жасанды сауыт', info: 'клиникалық сауытты толық жабады', x: 180, y: 178 }, { id: 'bridge', kz: 'Көпір протезі', info: 'тірек тістерге бекіп, жоқ тістің орнын жабады', x: 300, y: 178 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-bridge', subject: 'odonto', topics: ['odonto-14', 'odonto-15'], title: 'Көпір протезінің құрылымы', sources: [], w: 360, h: 260,
    art: <>
      {[10, 250].map((x) => <g key={x} transform={`translate(${x} 60)`}><path d="M10 90V60q0-40 20-44 20-6 40 0 20 4 20 44v30l-12 90q-8 14-14-10l-14-30-14 30q-6 24-14 10Z" className="a-dentin a-line" /></g>)}
      <path d="M8 150C0 80 20 40 60 44h30l12 40h20q4-34 58-36 54 2 58 36h20l12-40h30c40-4 60 36 52 106h-20q-4-70-32-76-28 6-30 76h-18l-8-32h-16q-6 34-48 34t-48-34h-16l-8 32H88q-4-70-30-76-28 6-30 76Z" className="a-comp a-line" />
      <path d="M0 158q60-16 110 4 70 18 140 0 50-20 110-4v102H0Z" className="a-gum" opacity=".55" />
    </>,
    labels: [
      { id: 'retainer', kz: 'Тірек сауыт', info: 'тірек тісті жауып, көпірді ұстайды', x: 40, y: 66 }, { id: 'abut', kz: 'Тірек тіс', x: 60, y: 108 }, { id: 'pontic', kz: 'Аралық бөлік (жасанды тіс)', info: 'жоқ тістің орнын жабады', x: 180, y: 84 }, { id: 'conn', kz: 'Қосқыш (коннектор)', info: 'тірек сауыт пен аралық бөлікті қосады; көбіне осы жерден сынады', x: 108, y: 102 }, { id: 'ridge', kz: 'Альвеола қыры', la: 'processus alveolaris', x: 180, y: 200 },
    ],
  },
];
