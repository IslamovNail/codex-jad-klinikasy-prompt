// Жазбаша және ауызша жауапты түйін сөздер бойынша шамалап тексеру.
import type { KeyT } from '../../scripts/schema.ts';

export type Verdict = 'said' | 'partial' | 'missing';

export const normalize = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/₀|₁|₂|₃|₄|₅|₆|₇|₈|₉/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)))
  .replace(/[⁺⁻]/g, '').replace(/(\d)[.,](\d)/g, '$1.$2').replace(/[^\p{L}\p{N}.%]+/gu, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();

// Ұзынынан қысқасына қарай: көптік, тәуелдік, септік, жіктік, етістік жалғаулары.
const SUFFIXES = [
  'ларының', 'лерінің', 'дарының', 'дерінің', 'тарының', 'терінің', 'ларында', 'лерінде', 'ларына', 'леріне', 'дарына', 'деріне', 'тарына', 'теріне',
  'ландыру', 'лендіру', 'дандыру', 'дендіру', 'тандыру', 'тендіру',
  'лармен', 'лермен', 'дармен', 'дермен', 'тармен', 'термен', 'лардың', 'лердің', 'дардың', 'дердің', 'тардың', 'тердің', 'ларды', 'лерді', 'дарды', 'дерді', 'тарды', 'терді',
  'ларға', 'лерге', 'дарға', 'дерге', 'тарға', 'терге', 'лары', 'лері', 'дары', 'дері', 'тары', 'тері', 'лар', 'лер', 'дар', 'дер', 'тар', 'тер',
  'ының', 'інің', 'сының', 'сінің', 'ында', 'інде', 'сында', 'сінде', 'ынан', 'інен', 'сынан', 'сінен', 'ымен', 'імен', 'сымен', 'сімен',
  'ына', 'іне', 'сына', 'сіне', 'ның', 'нің', 'дың', 'дің', 'тың', 'тің', 'дан', 'ден', 'тан', 'тен', 'нан', 'нен', 'мен', 'бен', 'пен',
  'ады', 'еді', 'йды', 'йді', 'ған', 'ген', 'қан', 'кен', 'ын', 'ін', 'сын', 'сін', 'ға', 'ге', 'қа', 'ке', 'да', 'де', 'та', 'те', 'ды', 'ді', 'ты', 'ті', 'ны', 'ні', 'сы', 'сі', 'на', 'не', 'лы', 'лі', 'ы', 'і', 'у', 'а', 'е',
].sort((a, b) => b.length - a.length);
// Түбір соңындағы қатаң-ұяң алмасу: қасық → қасығы, түп → түбі.
const soften = (s: string) => s.replace(/ғ$/, 'қ').replace(/г$/, 'к').replace(/б$/, 'п');

export function stem(word: string): string {
  let w = word;
  for (let pass = 0; pass < 3; pass++) {
    const s = SUFFIXES.find((x) => w.endsWith(x) && w.length - x.length >= 4);
    if (!s) break;
    w = w.slice(0, -s.length);
  }
  return soften(w);
}

export function distance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

function wordHit(kw: string, token: string): boolean {
  if (kw === token) return true;
  if (/\d/.test(kw) || kw.length <= 3) return /^\d/.test(kw) ? token.replace(/%$/, '') === kw.replace(/%$/, '') : token.startsWith(kw) && SUFFIXES.includes(token.slice(kw.length));
  const k = stem(kw), t = stem(token);
  if (k === t) return true;
  const kk = k.length > 4 ? k.slice(0, -1) : k; // соңғы дыбысы өзгеруі мүмкін
  if (token.startsWith(kk) && t.length <= k.length + 5) return true;
  return k.length >= 6 && distance(k, t, 1) <= 1;
}

/** Синоним бірнеше сөзден тұрса, бәрі бір-біріне жақын (6 сөз ішінде) кездесуі керек. */
export function phraseHit(phrase: string, tokens: string[]): boolean {
  const words = normalize(phrase).split(' ').filter(Boolean);
  if (!words.length) return false;
  const joined = words.join('');
  if (words.length === 1 || joined.length > 5) for (let i = 0; i < tokens.length - 1; i++) if (wordHit(joined, tokens[i] + tokens[i + 1])) return true;
  if (words.length > 1 && tokens.some((t) => wordHit(joined, t))) return true;
  const window = words.length + 5;
  for (let i = 0; i < tokens.length; i++) {
    const part = tokens.slice(i, i + window);
    if (words.every((w) => part.some((t) => wordHit(w, t)))) return true;
  }
  return false;
}

export function checkKey(key: Pick<KeyT, 'kw'>, answer: string): Verdict {
  const norm = normalize(answer);
  if (!norm) return 'missing';
  const tokens = norm.split(' ');
  const hits = key.kw.filter((g) => g.some((p) => phraseHit(p, tokens))).length;
  const share = hits / key.kw.length;
  return share >= 0.75 ? 'said' : share > 0 ? 'partial' : 'missing';
}

export const scoreOf = (v: Verdict[]) => (v.length ? v.reduce((s, x) => s + (x === 'said' ? 1 : x === 'partial' ? 0.5 : 0), 0) / v.length : 0);

/** Термин диктанты: 1–2 әріп қатесі кешіріледі, бірақ көрсетіледі. */
export function checkTerm(input: string, accepted: string[]): { ok: boolean; typo: boolean; match: string } {
  const a = normalize(input).replace(/ /g, '');
  let best = { ok: false, typo: false, match: accepted[0] ?? '' };
  if (!a) return best;
  for (const term of accepted) {
    const b = normalize(term).replace(/ /g, '');
    const lim = b.length >= 8 ? 2 : b.length >= 4 ? 1 : 0;
    const d = distance(a, b, 3);
    if (d === 0) return { ok: true, typo: false, match: term };
    if (d <= lim) best = { ok: true, typo: true, match: term };
  }
  return best;
}
