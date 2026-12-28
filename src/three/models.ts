/** 3D модельдер тізімі: бөліктер, белгілер, көріністер, дереккөз. Осьтер: x – медиальды, y – жоғары, −z – вестибулярлы. */
type V3 = [number, number, number];
export interface PartDef { id: string; name: string; latin?: string; cap: string; grain: 'dots' | 'lines' | 'metal'; off?: boolean; explode?: V3; mat?: Record<string, unknown> }
/** ray: белгі нүктесін табатын сәуле (басы, бағыты) – бөлік бетіне түскен жері алынады. */
export interface LabelDef { id: string; part: string; name: string; latin?: string; note: string; ray: [V3, V3]; src: string; tapR?: number; /** Қимада кесілген бетте көрсетіледі. */ cut?: boolean }
export interface ViewDef { id: string; name: string; dir: V3; up?: V3 }
export interface ModelDef {
  id: string; title: string; url: string; bytes: number; radius: number; center?: V3; scale?: number; parts: PartDef[]; labels: LabelDef[]; views: ViewDef[]; start: V3; startUp?: V3; dark?: boolean; cuts: { id: string; name: string; n: V3 }[];
  states?: { id: string; name: string; show: string[] }[]; notes: string[]; topics: string[]; tap: string[]; author: string; licence: string; made: string;
}
export const modelSources: Record<string, { title: string; url: string; opened: string }> = Object.fromEntries(([
  ['molar', 'Mandibular first molar', 'Mandibular_first_molar'], ['enamel', 'Tooth enamel', 'Tooth_enamel'], ['dentin', 'Dentin', 'Dentin'], ['cementum', 'Cementum', 'Cementum'], ['pulp', 'Pulp (tooth)', 'Pulp_(tooth)'], ['anatomy', 'Dental anatomy', 'Dental_anatomy'],
  ['foramen', 'Apical foramen', 'Apical_foramen'], ['cej', 'Cementoenamel junction', 'Cementoenamel_junction'], ['caries', 'Tooth decay', 'Tooth_decay'], ['drill', 'Dental drill', 'Dental_drill'],
] as const).map(([id, t, p]) => [id, { title: `Wikipedia: ${t}`, url: `https://en.wikipedia.org/wiki/${p}`, opened: '2026-12-28' }]));

const steel = { envMapIntensity: 1.3, roughness: .6 };
export const models: ModelDef[] = [
  {
    id: 'molar', title: 'Төменгі бірінші азу тіс', url: 'models/molar.glb', bytes: 4599112, radius: 1.15, start: [.35, .75, -1],
    parts: [
      { id: 'enamel', name: 'Эмаль', latin: 'enamelum', cap: '#ece8dc', grain: 'lines', explode: [0, .75, 0], mat: { ior: 1.62, clearcoat: .35, clearcoatRoughness: .12 } },
      { id: 'enamel_caries', name: 'Эмаль (кариеспен)', latin: 'enamelum', cap: '#ece8dc', grain: 'lines', off: true, explode: [0, 1.02, 0], mat: { ior: 1.62, clearcoat: .35, clearcoatRoughness: .12 } },
      { id: 'enamel_prep', name: 'Эмаль (қуыспен)', latin: 'enamelum', cap: '#ece8dc', grain: 'lines', off: true, explode: [0, .75, 0], mat: { ior: 1.62, clearcoat: .35, clearcoatRoughness: .12 } },
      { id: 'caries', name: 'Кариес ошағы', latin: 'caries dentis', cap: '#4a2a16', grain: 'dots', off: true, explode: [0, .46, 0] },
      { id: 'dentin', name: 'Дентин', latin: 'dentinum', cap: '#e3c78d', grain: 'dots', mat: { ior: 1.54 } },
      { id: 'dentin_prep', name: 'Дентин (қуыспен)', latin: 'dentinum', cap: '#e3c78d', grain: 'dots', off: true, mat: { ior: 1.54 } },
      { id: 'cementum', name: 'Цемент', latin: 'cementum', cap: '#a9834f', grain: 'dots', explode: [0, -.75, 0] },
      { id: 'pulp', name: 'Ұлпа', latin: 'pulpa dentis', cap: '#b8433c', grain: 'dots', explode: [0, .05, -1.05], mat: { clearcoat: .6, clearcoatRoughness: .2 } },
    ],
    states: [
      { id: 'sau', name: 'Сау тіс', show: ['enamel', 'dentin', 'cementum', 'pulp'] }, { id: 'caries', name: 'Кариес', show: ['enamel_caries', 'caries', 'dentin', 'cementum', 'pulp'] }, { id: 'prep', name: '1-класс қуысы', show: ['enamel_prep', 'dentin_prep', 'cementum', 'pulp'] },
    ],
    labels: [
      { id: 'enamel', part: 'enamel', name: 'Эмаль', latin: 'enamelum', note: 'Тіс сауытын жабады. Адам ағзасындағы ең қатты тін, 96% минерал.', ray: [[.18, .16, -2], [0, 0, 1]], src: 'enamel', cut: true },
      { id: 'fissure', part: 'enamel', name: 'Орталық фиссура', latin: 'fissura', note: 'Төмпешіктер арасындағы жүлге, медиальдыдан дистальдыға созылады.', ray: [[-.1, 2, 0], [0, -1, 0]], src: 'molar', tapR: .16 },
      { id: 'ridge', part: 'enamel', name: 'Шеткі айдаршық', latin: 'crista marginalis', note: 'Барлық тісте екеу: медиальды және дистальды. Шайнау бетін шетінен шектейді.', ray: [[.45, 2, .02], [0, -1, 0]], src: 'anatomy', tapR: .16 },
      { id: 'mb', part: 'enamel', name: 'Медиальды-ұрттық төмпешік', latin: 'cuspis mesiobuccalis', note: 'Бес төмпешіктің бірі: алға және ұртқа қарайды.', ray: [[.25, 2, -.32], [0, -1, 0]], src: 'molar', tapR: .2 },
      { id: 'd', part: 'enamel', name: 'Дистальды төмпешік', latin: 'cuspis distalis', note: 'Бесінші төмпешік, артқы жағында орналасады.', ray: [[-.43, 2, -.13], [0, -1, 0]], src: 'molar', tapR: .16 },
      { id: 'groove', part: 'enamel', name: 'Ұрт жүлгесі', note: 'Орталық жүлгеден ұрт бетіне түсіп, ұрт шұңқырымен бітеді.', ray: [[.06, .47, -2], [0, 0, 1]], src: 'molar', tapR: .14 },
      { id: 'neck', part: 'cementum', name: 'Тіс мойны', latin: 'cervix dentis', note: 'Эмаль мен цемент түйісетін шекара.', ray: [[.02, -.03, -2], [0, 0, 1]], src: 'cej', tapR: .14 },
      { id: 'dentin', part: 'dentin', name: 'Дентин', latin: 'dentinum', note: 'Эмальды тірейді. Ішінде ұлпадан шығатын түтікшелер бар.', ray: [[.35, .3, -2], [0, 0, 1]], src: 'dentin', cut: true },
      { id: 'cementum', part: 'cementum', name: 'Цемент', latin: 'cementum', note: 'Түбірді қаптап, тісті сүйекке байланыстыратын талшықтарды бекітеді.', ray: [[.3, -.45, -2], [0, 0, 1]], src: 'cementum', cut: true },
      { id: 'pulp', part: 'pulp', name: 'Ұлпа қуысы', latin: 'cavum dentis', note: 'Ұлпаның негізгі бөлігі осында. Пішіні сауыт пішінін қайталайды.', ray: [[0, .15, -2], [0, 0, 1]], src: 'pulp', cut: true },
      { id: 'horn', part: 'pulp', name: 'Ұлпа мүйізі', latin: 'cornu pulpae', note: 'Төмпешікке қарай шығып тұрады. Терең қуыста алдымен осы ашылып қалады.', ray: [[.24, 2, -.18], [0, -1, 0]], src: 'pulp', tapR: .12 },
      { id: 'canal', part: 'pulp', name: 'Түбір өзегі', latin: 'canalis radicis dentis', note: 'Ұлпаның сауыттан түбір ұшына дейін түсетін бөлігі.', ray: [[.27, -.55, -2], [0, 0, 1]], src: 'pulp', cut: true },
      { id: 'mroot', part: 'cementum', name: 'Медиальды түбір', latin: 'radix mesialis', note: 'Екі түбірдің алдыңғысы.', ray: [[.25, -.85, -2], [0, 0, 1]], src: 'molar', tapR: .35 },
      { id: 'droot', part: 'cementum', name: 'Дистальды түбір', latin: 'radix distalis', note: 'Екі түбірдің артқысы.', ray: [[-.33, -.8, -2], [0, 0, 1]], src: 'molar', tapR: .35 },
      { id: 'apex', part: 'cementum', name: 'Түбір ұшы', latin: 'apex radicis', note: 'Осы маңдағы тесіктен тісішіне артерия, вена мен нерв кіреді.', ray: [[.1, -3, .01], [0, 1, 0]], src: 'foramen', tapR: .14 },
      { id: 'caries', part: 'caries', name: 'Кариес ошағы', latin: 'caries dentis', note: 'Қышқыл тінді ерітіп, қуыс түзеді.', ray: [[-.02, 2, 0], [0, -1, 0]], src: 'caries', cut: true },
    ],
    views: [{ id: 'v', name: 'Вестибулярлы', dir: [0, .08, -1] }, { id: 'l', name: 'Тілдік', dir: [0, .08, 1] }, { id: 'm', name: 'Медиальды', dir: [1, .08, 0] }, { id: 'd', name: 'Дистальды', dir: [-1, .08, 0] }, { id: 'o', name: 'Шайнау беті', dir: [0, 1, -.02], up: [0, 0, 1] }, { id: 'a', name: 'Апикальды', dir: [0, -1, -.02], up: [0, 0, 1] }],
    cuts: [{ id: 'md', name: 'Ұзына бойы', n: [0, 0, -1] }, { id: 'bl', name: 'Көлденеңінен', n: [1, 0, 0] }, { id: 'h', name: 'Қабаттап', n: [0, 1, 0] }],
    notes: ['Цемент қабаты көрінуі үшін шынайыдан қалыңырақ жасалған.', 'Ұлпа, кариес түстері оқуға ыңғайлап айқындалған.', 'Пішін – бірінші азу тістің жалпы сипатымен қолдан жасалған модель, нақты бір тістің сканы емес.'],
    topics: ['biomat-03', 'biomat-04', 'biomat-05'], tap: ['fissure', 'ridge', 'groove', 'mb', 'neck', 'mroot', 'droot'], author: 'Жад клиникасы', licence: 'Осы жобаның өз туындысы', made: 'Python (SDF) пішіні, Blender Cycles-те пісірілген текстура',
  },
  {
    id: 'handpiece', title: 'Турбиналық ұштық', url: 'models/handpiece.glb', bytes: 2859920, radius: 6.7, center: [5.7, .35, 0], start: [-.25, .35, 1], startUp: [.95, .75, 0], dark: true,
    parts: [
      { id: 'cap', name: 'Батырмалы қақпақ', cap: '#aab0b4', grain: 'metal', explode: [0, 2.6, 0], mat: steel }, { id: 'head', name: 'Басы мен мойны', cap: '#a4aaae', grain: 'metal', mat: steel }, { id: 'led', name: 'Жарық шамы', cap: '#fff8d8', grain: 'dots', explode: [.8, -.9, 0], mat: { emissive: 0xfff2c0, emissiveIntensity: .55 } },
      { id: 'bearing_top', name: 'Үстіңгі мойынтірек', cap: '#9aa1a6', grain: 'metal', explode: [0, 1.75, 0], mat: steel }, { id: 'rotor', name: 'Турбина мен цанга', cap: '#c79c4a', grain: 'metal', explode: [0, -1.35, 0], mat: steel }, { id: 'bearing_bottom', name: 'Астыңғы мойынтірек', cap: '#9aa1a6', grain: 'metal', explode: [0, -2.1, 0], mat: steel }, { id: 'bur', name: 'Бор', cap: '#8f969b', grain: 'metal', explode: [0, -3.0, 0], mat: steel },
      { id: 'grip', name: 'Сабы', cap: '#a4aaae', grain: 'metal', explode: [1.3, 0, 0], mat: steel }, { id: 'tube_air', name: 'Ауа түтігі', cap: '#cfd6da', grain: 'metal', mat: steel }, { id: 'tube_water', name: 'Су түтігі', cap: '#6aa7d8', grain: 'metal', mat: steel }, { id: 'tube_exhaust', name: 'Шығар ауа түтігі', cap: '#cfd6da', grain: 'metal', mat: steel }, { id: 'gasket', name: 'Артқы төсем', cap: '#23282b', grain: 'dots', explode: [3.4, .5, 0] }, { id: 'coupling', name: 'Жалғағыш', cap: '#a4aaae', grain: 'metal', explode: [2.4, .4, 0], mat: steel },
    ],
    labels: [
      { id: 'cap', part: 'cap', name: 'Батырмалы қақпақ', note: 'Басқанда бор босайды.', ray: [[0, 3, 0], [0, -1, 0]], src: '' },
      { id: 'head', part: 'head', name: 'Басы', note: 'Ішінде сығылған ауа айналдыратын турбина орналасқан.', ray: [[0, .1, 3], [0, 0, -1]], src: 'drill', cut: true, tapR: 1 },
      { id: 'rotor', part: 'rotor', name: 'Турбина дөңгелегі', note: 'Сығылған ауа қалақшаларын айналдырады.', ray: [[0, 0, 3], [0, 0, -1]], src: 'drill', cut: true },
      { id: 'bearing', part: 'bearing_bottom', name: 'Мойынтірек', note: 'Борды дәл ортада ұстайтын тірек. Шариктері шартты түрде көрсетілген.', ray: [[0, -.27, 3], [0, 0, -1]], src: 'drill', cut: true },
      { id: 'collet', part: 'rotor', name: 'Цанга', note: 'Борды қысып ұстайды.', ray: [[0, -.58, 3], [0, 0, -1]], src: 'drill' },
      { id: 'bur', part: 'bur', name: 'Бордың жұмыс басы', note: 'Тінді кесетін бөлігі. Мұнда алмаз түйіршікті шар бор.', ray: [[0, -1.78, 3], [0, 0, -1]], src: 'drill' },
      { id: 'led', part: 'led', name: 'Жарық шамы', note: 'Кесіп жатқан бетті жарықтандырады.', ray: [[.47, -2, 0], [0, 1, 0]], src: 'drill', tapR: .3 },
      { id: 'spray', part: 'head', name: 'Су бүріккіш тесік', note: '3–5 тесіктен минутына шамамен 50 мл салқын су шашады.', ray: [[-.31, -2, .31], [0, 1, 0]], src: 'drill', tapR: .3 },
      { id: 'grip', part: 'grip', name: 'Сабы', note: 'Дәрігер ұстайтын кедір бөлігі.', ray: [[6.5, 1.1, 3], [0, 0, -1]], src: '' },
      { id: 'water', part: 'tube_water', name: 'Су түтігі', note: 'Салқындату суы осымен келеді.', ray: [[8, 5, -.2], [0, -1, 0]], src: 'drill', cut: true },
      { id: 'coupling', part: 'coupling', name: 'Жалғағыш', note: 'Шлангіге қосылатын жері.', ray: [[11, 1.5, 3], [0, 0, -1]], src: '' },
    ],
    views: [{ id: 'f', name: 'Бүйірінен', dir: [0, .05, 1] }, { id: 'b', name: 'Арғы бүйірі', dir: [0, .05, -1] }, { id: 't', name: 'Үстінен', dir: [0, 1, .02], up: [0, 0, -1] }, { id: 'u', name: 'Астынан', dir: [0, -1, .02], up: [0, 0, 1] }, { id: 'h', name: 'Бас жағынан', dir: [-1, .1, .15] }, { id: 'c', name: 'Жалғағыш жағы', dir: [1, .1, .15] }],
    cuts: [{ id: 's', name: 'Ұзына бойы', n: [0, 0, 1] }, { id: 'x', name: 'Көлденеңінен', n: [-1, 0, 0] }, { id: 'h', name: 'Қабаттап', n: [0, 1, 0] }],
    notes: ['Белгілі бір фирманың үлгісі емес, турбиналық ұштықтың жалпы құрылысы.', 'Ішкі тетіктері жеңілдетілген, саны мен өлшемі шартты.'], topics: ['biomat-01', 'biomat-04', 'odonto-01'], tap: ['head', 'spray', 'led', 'bur', 'grip', 'coupling', 'cap'], author: 'Жад клиникасы', licence: 'Осы жобаның өз туындысы', made: 'Python (SDF) пішіні, Blender Cycles-те пісірілген текстура',
  },
];
export const modelDef = (id: string) => models.find((m) => m.id === id);
