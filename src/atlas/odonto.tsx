import type { Scheme } from './types.ts';

// Суреттерді 3d/schemes_ortho.py рендерлейді. Белгі нүктелері – сол шығарған координаттар.
export const odonto: Scheme[] = [
  {
    kind: 'pins', id: 'odonto-margins', subject: 'odonto', topics: ['odonto-08', 'odonto-11', 'odonto-12', 'odonto-13'], title: 'Кертпе (шекара) түрлері', sources: [], w: 360, h: 225, image: 'odonto-margins',
    labels: [
      { id: 'knife', kz: 'Пышақ тәрізді шекара', info: 'кертпесіз, қабырға мойынға біртіндеп түседі', x: 13, y: 89, dx: 0, dy: 62 }, { id: 'chamfer', kz: 'Шамфер', info: 'ойыс, дөңгелек кертпе', x: 107, y: 87, dx: -4, dy: 64 },
      { id: 'shoulder', kz: 'Иық', info: 'қабырғаға шамамен 90° бұрышпен түсетін жалпақ кертпе', x: 198, y: 90, dx: -5, dy: 61 }, { id: 'bevel', kz: 'Қиғашталған иық', info: 'иықтың сыртқы қыры қиғаш кесілген', x: 284, y: 93, dx: -1, dy: 58 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-taper', subject: 'odonto', topics: ['odonto-08', 'odonto-12', 'odonto-14'], title: 'Тіс тұқылының пішіні мен конустығы', sources: [], w: 360, h: 320, image: 'odonto-taper', art: <><path d="M118 164 142 18M242 164 218 18" className="a-dash a-strong" /><path d="M142 28q38-13 76 0" className="a-arrow" /><path d="M290 55v109M283 55h14M283 164h14" className="a-arrow" /></>,
    note: 'Бұрыш көрнекі болу үшін үлкейтіп салынған. Қарама-қарсы қабырғалардың жалпы конустығы 6° маңында (дереккөздерде 4–10°) болуы ұсынылады.',
    labels: [
      { id: 'taper', kz: 'Жалпы конустық (конвергенция) бұрышы', info: 'қарама-қарсы қабырғалар арасындағы бұрыш', x: 180, y: 20 }, { id: 'height', kz: 'Тұқыл биіктігі', info: 'биіктік артқан сайын ретенция күшейеді', x: 290, y: 110 },
      { id: 'occl', kz: 'Окклюзиялық бет', la: 'facies occlusalis', x: 180, y: 58 }, { id: 'axial', kz: 'Осьтік қабырға', x: 128, y: 112 }, { id: 'margin', kz: 'Кертпе', x: 108, y: 164, dx: -42, dy: -34 }, { id: 'gum', kz: 'Қызылиек жиегі', la: 'margo gingivalis', x: 92, y: 170, dx: -42, dy: 16 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-depth', subject: 'odonto', topics: ['odonto-13', 'odonto-12', 'odonto-08'], title: 'Металлокерамикаға егеу тереңдігінің картасы', sources: [], w: 360, h: 320, image: 'odonto-depth',
    note: 'Сандар – жиі ұсынылатын аралық. Жүйе өндірушісінің нұсқауы басым. Көк қабат – егеу кезінде алынатын тін.',
    labels: [
      { id: 'occl', kz: 'Окклюзиялық бет: 1,5–2 мм', x: 180, y: 74, dx: 0, dy: -50 }, { id: 'vest', kz: 'Вестибулярлы қабырға: 1,2–1,5 мм', info: 'металл, опак және керамика қабаттарына орын', x: 88, y: 127, dx: -50, dy: 0 }, { id: 'ling', kz: 'Керамикасыз тіл жақ қабырға: 0,5–1 мм', info: 'тек металл жабатын бет', x: 271, y: 123, dx: 52, dy: 0 },
      { id: 'pulp', kz: 'Ұлпа (пульпа)', la: 'pulpa dentis', info: 'егеу кезінде қызудан қорғалатын тін', x: 180, y: 186 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-types', subject: 'odonto', topics: ['odonto-09', 'odonto-10', 'odonto-11'], title: 'Тіс қатты тінін қалпына келтіретін протездер', sources: [], w: 360, h: 400, image: 'odonto-types',
    labels: [
      { id: 'inlay', kz: 'Қондырма (inlay)', info: 'қуыс ішінде, төмпешікті жаппайды', x: 62, y: 42, dx: -34, dy: -20 }, { id: 'onlay', kz: 'Төмпешікті жабатын қондырма (onlay)', info: 'кемінде бір төмпешікті жабады', x: 176, y: 46, dx: 42, dy: -28 }, { id: 'veneer', kz: 'Винир', info: 'вестибулярлы бетті жабатын жұқа қабат', x: 318, y: 52, dx: 28, dy: -22 },
      { id: 'post', kz: 'Штифт пен тұқыл', info: 'түбір өзегіне бекіп, тұқыл бөлігін ұстайды', x: 61, y: 300, dx: 40, dy: 16 }, { id: 'crown', kz: 'Жасанды сауыт', info: 'клиникалық сауытты толық жабады', x: 172, y: 236, dx: 40, dy: -18 }, { id: 'bridge', kz: 'Көпір протезі', info: 'тірек тістерге бекіп, жоқ тістің орнын жабады', x: 300, y: 264, dx: 0, dy: -38 },
    ],
  },
  {
    kind: 'pins', id: 'odonto-bridge', subject: 'odonto', topics: ['odonto-14', 'odonto-15'], title: 'Көпір протезінің құрылымы', sources: [], w: 360, h: 285, image: 'odonto-bridge',
    labels: [
      { id: 'retainer', kz: 'Тірек сауыт', info: 'тірек тісті жауып, көпірді ұстайды', x: 24, y: 86 }, { id: 'abut', kz: 'Тірек тіс', x: 69, y: 96 }, { id: 'pontic', kz: 'Аралық бөлік (жасанды тіс)', info: 'жоқ тістің орнын жабады', x: 180, y: 80 }, { id: 'conn', kz: 'Қосқыш (коннектор)', info: 'тірек сауыт пен аралық бөлікті қосады; көбіне осы жерден сынады', x: 124, y: 82, dx: 0, dy: -54 }, { id: 'ridge', kz: 'Альвеола қыры', la: 'processus alveolaris', x: 180, y: 176 },
    ],
  },
];
