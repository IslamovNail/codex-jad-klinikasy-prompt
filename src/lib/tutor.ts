/** Ұстаздың мінезі: жауапқа реакция, сөздері, дауысы мен дыбысы. */
import { clipOf, clipSrc, packed } from './voice.ts';
export type Mood = 'hi' | 'ok' | 'streak' | 'slow' | 'err1' | 'err2' | 'err3' | 'soften' | 'again' | 'apart' | 'idle' | 'end';
export interface Run { good: number; bad: number; right: number; total: number }
export const newRun = (): Run => ({ good: 0, bad: 0, right: 0, total: 0 });
export const SLOW = 40, SILENCE = 45;
/** Жауаптан кейінгі реакция. Үшінші қатеден соң санақ қайта басталады. */
export function react(r: Run, ok: boolean, seconds: number): [Mood, Run] {
  const n = { ...r, total: r.total + 1 };
  if (ok) { n.right++; n.bad = 0; n.good = r.good + 1; if (n.good % 3 === 0) return ['streak', n]; return [seconds > SLOW ? 'slow' : 'ok', n]; }
  n.good = 0; n.bad = r.bad + 1; if (n.bad >= 3) { n.bad = 0; return ['err3', n]; } return [n.bad === 1 ? 'err1' : 'err2', n];
}
export const SAY: Record<Mood, string[]> = {
  hi: ['Кел, отыр. Бүгін оңай болмайды, бірақ қызық болады.', 'Кешікпедің, жарайсың. Бастайық.', 'Сызғышым қолымда. Дайынсың ба?', 'Сәлем! Дәптеріңді аш, бүгін тіс қазамыз.', 'Отыр, отыр. Алдымен тіске қарап алайық.', 'Келгенің жақсы болды. Мынау тіс сені күтіп тұр.', 'О, бүгінгі студентім де келді. Бастадық.', 'Телефоныңды қой... Жоқ, қойма, мен соның ішіндемін.', 'Сәлеметсің бе! Көзің ашық па? Онда кеттік.', 'Бүгін бір тақырып, бірақ түбіне дейін.', 'Жақын кел. Арттан ештеңе көрінбейді.', 'Қалпағымды түзеп алайын. Болды, бастаймыз.'],
  ok: ['Міне, осылай! Басың істеп тұр.', 'Дұрыс. Мен саған сенгенмін, бірақ айтпағанмын.', 'Жарайсың! Емтиханда дәл осылай айтасың.', 'Өте жақсы. Сызғыш әзірге демалсын.', 'Дұрыс! Енді мұны ұмытпа.', 'Керемет. Келесісін де солай жауап бер.', 'Дәл тидің. Нақ ортасынан!', 'Міне, тыңдап отырған адамның жауабы.', 'Дұрыс. Қалпағымды шешуге де болады.', 'Бәрекелді! Дәлелің де дұрыс болса, тіпті жақсы.', 'Иә, иә, иә! Осыны күткенмін.', 'Дұрыс жауап. Ішімнен қол соғып тұрмын.'],
  streak: ['Қатарынан үшеу! Сызғышты жинап қоямын.', 'Тоқта, сен түнде дайындалғансың ба?', 'Осылай жалғассаң, маған жұмыс қалмайды.', 'Үшеуі де дұрыс! Көзілдірігімді сүртіп алайын.', 'Мынауың – бес деген баға. Сызғыш кетті.', 'Мен таң қалдым. Бұл сирек болады.', 'Үш рет қатарынан! Кім үйретті? Мен бе?', 'Бүгін сызғышқа демалыс.', 'Мұндай жауапқа қарсы қаруым жоқ.', 'Тамаша! Билетті қазір-ақ беруге болады.', 'Оһо! Қатарынан үш. Жазып қояйын.', 'Енді менің сұрағым оңай болып көрініп тұр.'],
  slow: ['Болады, бірақ артығын күттім.', 'Дұрыс, бірақ ұзақ ойландың.', 'Хм. Дұрыс, тек науқас ұйықтап кетті.', 'Жауап дұрыс. Енді тезірек айтып үйрен.', 'Болады. Емтиханда уақыт аз, есіңде болсын.', 'Дұрыс. Осыны екі есе жылдам айтсаң, қуанар едім.', 'Таптың. Бірақ жолың ұзақ болды.', 'Жақсы. Қайталасаң, өзі тілге оралады.', 'Дұрыс жауап, баяу поезбен келді.', 'Болды, қабылдадым. Келесіде сенімдірек айт.', 'Дұрыс. Ойланғаның жақсы, созғаның артық.', 'Міне, білесің ғой. Неге сонша күттірдің?'],
  err1: ['Қате. Асықпа, сұрақты соңына дейін оқы.', 'Жоқ. Тақтаға тағы бір қарайық.', 'Қате! Қазір қателескенің жақсы, емтиханда болмайды.', 'Осы жауаппен науқасқа барасың ба? Қайта ойлан.', 'Жоқ, жоқ. Жаңа ғана айттым ғой!', 'Сызғышым бекер тұрған жоқ. Қара мынаған.', 'Бұл жауап тістен ауытқып кетті.', 'Қате. Себебін айтайын, тыңда.', 'Олай емес. Модельге қара, жауабы сонда.', 'Асығыс жауап. Асығыс егеген де осындай болады.', 'Жоқ. Үстел де ренжіп қалды.', 'Қате кетті. Түзетейік.'],
  err2: ['Екінші рет! Экранға жақында, оңайырақ айтам.', 'Естіліп тұр ма? Мен осындамын! Мысалға көшейік.', 'Тоқта. Басқа жағынан келейік.', 'Екі қате. Демек, мен қиын айттым. Оңайлатам.', 'Әй, шыны арғы жақта кім бар? Тыңда.', 'Жоқ. Енді өмірден мысал айтам.', 'Тағы қате. Дәптерді қой, маған қара.', 'Екінші рет өтіп кетті. Баяулайық.', 'Қате. Жарайды, қарапайым тілмен айтам.', 'Тық-тық! Назарың осында ма?', 'Бұл жерде көбі сүрінеді. Мысалмен өтейік.', 'Жоқ. Бір минутқа тісті ұмытайық.'],
  err3: ['Үш қате қатарынан! Бұл жұмыс қабылданбайды.', 'Болды, тоқтаттым. Бұлай дайындалуға болмайды.', 'Үшеуі де қате. Конспект қайда?', 'Мұндай жауаппен бор ұстатпаймын!', 'Жоқ, бұл – жорамал. Маған білім керек.', 'Үш рет қатарынан! Тақырып оқылмаған.', 'Бұл жауапқа қол қоймаймын.', 'Қуыстан бұрын конспектіңді тазалау керек.', 'Осы жұмысты қайта тапсырасың.', 'Үш қате. Мұны қалдырып кете алмаймыз.', 'Дайындық әлсіз. Басынан бастаймыз.', 'Сызғыш шаршады, мен де шаршадым. Қайтадан!'],
  soften: ['Жарайды. Отыр, бірге қайта қараймыз.', 'Қой, ашуым басылды. Тақырыпты қайта ашайық.', 'Ештеңе етпейді, қазір түзетеміз.', 'Кел, баяулап, басынан өтейік.', 'Мен де студент болғанмын. Қайта түсіндірем.', 'Қиын жері осы. Бірге өтейік.', 'Жарайды, су іш. Содан кейін жалғастырамыз.', 'Бұл жерді қайталасаң, ұмытпайсың.', 'Ұрысқаным – жауабыңа, өзіңе емес. Кел, қайта қарайық.', 'Бәрі қалпына келеді. Модельді қайта ашам.', 'Енді асықпаймыз. Бір-бірлеп.', 'Болды, бейбітшілік. Тақтаға қара.'],
  again: ['Жарайды, оңайырақ айтайын.', 'Сұрағаның дұрыс болды. Тыңда.', 'Басқаша айтып көрейін.', 'Өмірден мысал келтірейін.', 'Онда тісті қоя тұрайық.', 'Түсінбесең, айтқаның жақсы.', 'Мысалмен тез кіреді.', 'Қазір жеңілдетем.', 'Былай елестет.', 'Асықпайық, қайтадан.', 'Жақсы, қарапайым тілге көшем.', 'Мен де бірінші рет түсінбегенмін.'],
  apart: ['Онда бөлшектеп көрсетемін.', 'Қара, қабаттарын ажыратам.', 'Көзбен көрген жақсы. Ашамын.', 'Модельді баяу бөлшектейік.', 'Сөз аз, көрініс көп. Қара.', 'Қазір ішін ашам, асықпай қара.', 'Әр қабатын бөлек көрсетейін.', 'Бөлшектесек, бәрі орнына түседі.', 'Мінекей, бір-бірлеп ажыраттым.', 'Қолыңмен айналдырып та көр.', 'Ішін көрсең, өзің-ақ түсінесің.', 'Тоқта, модельдің өзі айтсын.'],
  idle: ['Тық-тық! Ұйықтап кеттің бе?', 'Хей! Сабақ жүріп жатыр.', 'Мен күтіп тұрмын. Тіс те күтіп тұр.', 'Ойланып отырсың ба, әлде түс көріп отырсың ба?', 'Шай ішіп кеттің бе? Маған да ала кел.', 'Байланыс бар ма? Мені көріп тұрсың ба?', 'Сұрақ өзі жауап бермейді.', 'Қырық бес секунд өтті. Санап тұрмын.', 'Экранның ар жағы тым тыныш.', 'Керек болса, «Түсінбедім» деген батырма бар.', 'Оян! Тақтаға қара.', 'Тым тыныш. Мен мұндай тыныштықтан сескенем.'],
  end: ['Сабақ бітті. Ертең қайта сұраймын.', 'Бүгінге осы. Енді тестке кір.', 'Болды, босадың. Билетті айнаға қарап айтып көр.', 'Жақсы жұмыс. Бір күннен соң қайтала.', 'Сызғышты жинадым. Сау бол!', 'Тіс те, мен де риза. Келесі сабақта кездесеміз.', 'Аяқтадық. Қатеңді дәптерге жазып қой.', 'Осымен бітті. Ұйқыңды қандыр.', 'Бүгін бір тақырып жабылды. Бұл аз емес.', 'Енді досыңа түсіндіріп көр, сонда ұмытпайсың.', 'Сау бол. Тістеріңді де тазала!', 'Сабақ соңы. Қалпағымды да қойдым.'],
};
const recent = new Map<Mood, string[]>();
/** Соңғы алты сөзді қайталамайды. */
export function phrase(m: Mood, rnd: () => number = Math.random): string {
  const old = recent.get(m) ?? [], list = SAY[m].filter((s) => !old.includes(s)), s = list[Math.floor(rnd() * list.length)]; recent.set(m, [...old, s].slice(-6)); return s;
}

let ac: AudioContext | null = null;
const KEY = 'azu-sound';
export const sound = { on: (() => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } })(), set(v: boolean) { sound.on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* жеке терезе */ } if (el) el.muted = !v; /* сөйлем үнсіз аяқталады, сабақ тоқтамайды */ } };
const ctx = () => { try { ac ??= new AudioContext(); if (ac.state === 'suspended') void ac.resume(); return ac; } catch { return null; } };
/** Ағаштың, шынының, алақанның соғылуы: сүзгіден өткен шу мен қысқа тон. */
export function knock(kind: 'table' | 'glass' | 'tap' | 'clap' | 'land') {
  const a = sound.on ? ctx() : null; if (!a) return; const t = a.currentTime, P = { table: [900, .16, .9, 170], glass: [3200, .10, .5, 1450], tap: [1700, .05, .25, 420], clap: [1300, .06, .35, 0], land: [320, .12, .4, 80] }[kind], [f, len, vol, tone] = P;
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * len), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / d.length);
  const n = a.createBufferSource(); n.buffer = b; const q = a.createBiquadFilter(); q.type = kind === 'land' ? 'lowpass' : 'bandpass'; q.frequency.value = f; q.Q.value = .9; const g = a.createGain(); g.gain.value = vol; n.connect(q).connect(g).connect(a.destination); n.start();
  if (tone) { const o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(tone, t); o.frequency.exponentialRampToValueAtTime(tone * .6, t + len); og.gain.setValueAtTime(vol * .4, t); og.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(og).connect(a.destination); o.start(); o.stop(t + len); }
}
export function chime() { const a = sound.on ? ctx() : null; if (!a) return; [660, 880, 1320].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .08; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .36); }); }
let el: HTMLAudioElement | null = null, turn = 0, playing = false;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
/** Бірінші түртуде шақырылады: браузер дыбысты содан кейін ғана ойнатады. iPhone дыбыссыз режимде де естілсін. */
export const unlock = () => {
  try { const n = navigator as unknown as { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = 'playback'; } catch { /* ескі браузер */ }
  ctx(); if (el || typeof Audio === 'undefined') return; el = new Audio(SILENT); el.preload = 'auto'; el.play().catch(() => { });
  document.addEventListener('visibilitychange', () => { if (!el || !playing) return; if (document.hidden) el.pause(); else el.play().catch(() => { }); });
};
export interface Part { text: string; seconds: number; level: string; time: () => number; /** Уақытқа сай әріптің орны (сөз шекарасы белгілі болса). */ at?: (t: number) => number }
/** Сөйлемдерді ретімен ойнатады. Файлы жоқ не дыбыс өшік болса, false: онда мәтін ғана шығады. */
export function talk(parts: string[], onPart: (p: Part) => void, onEnd: () => void, onFail: () => void): boolean {
  const list = parts.map(clipOf); if (!sound.on || list.some((c) => !c) || typeof Audio === 'undefined') return false; const a = el ??= new Audio(), n = ++turn; a.preload = 'auto'; a.muted = false;
  const fail = () => { if (n !== turn) return; turn++; playing = false; onFail(); };
  const play = (i: number) => {
    const c = list[i]!; a.onended = () => { if (n !== turn) return; if (i + 1 < list.length) play(i + 1); else { playing = false; onEnd(); } }; a.onerror = fail; playing = true;
    const start = (src: string) => { if (n !== turn) return; a.src = src; a.play().then(() => { if (n === turn) onPart({ text: parts[i], seconds: c.ms / 1000, level: c.level, time: () => a.currentTime }); }).catch(fail); }; if (packed) clipSrc(c.url).then(start, fail); else start(c.url); const nx = list[i + 1]; if (nx) void (packed ? clipSrc(nx.url) : fetch(nx.url)).catch(() => { });
  }; play(0); return true;
}
export function hush() { turn++; playing = false; el?.pause(); }
