// Қайталау логикасы. Уақыт әрдайым параметрмен беріледі, сондықтан тесттен өткізуге оңай.
export interface Rec { box: number; due: number; ok: boolean; at: number; days: number[]; first?: number }
export type Grade = 'forgot' | 'hard' | 'knew';
export type Kind = 'l' | 'q' | 'o';
export interface Item { id: string; topicId: string; kind: Kind; level: number; core: boolean }

export const MIN = 60_000, DAY = 86_400_000;
const STEP_DAYS = [0, 1, 2, 4, 8, 16];
export const MAX_NEW = 120;
export const SESSION = 20;

export const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const addDays = (t: number, n: number) => { const d = new Date(startOfDay(t)); d.setDate(d.getDate() + n); return d.getTime(); };
export const dayIndex = (t: number) => { const d = new Date(t); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
export const parseDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
/** Емтиханға дейін толық күн саны; күн қойылмаса null. */
export const daysLeft = (exam: string | undefined, now: number) => (exam ? dayIndex(parseDate(exam)) - dayIndex(now) : null);

/** Қорап үшін аралық (күнмен). Емтиханға 16 күннен аз қалса, пропорциямен қысқарады. */
export function intervalDays(box: number, left: number | null): number {
  const base = STEP_DAYS[box];
  if (left === null || left >= 16 || left <= 0 || base === 0) return base;
  return Math.max(1, Math.round((base * left) / 16));
}

export function review(prev: Rec | undefined, grade: Grade, now: number, exam?: string): Rec {
  const left = daysLeft(exam, now);
  const days = [...(prev?.days ?? [])];
  if (grade !== 'forgot' && !days.includes(dayIndex(now))) days.push(dayIndex(now));
  const old = prev?.box ?? 0;
  const box = grade === 'forgot' ? 0 : grade === 'hard' ? Math.max(1, old) : Math.min(5, old + 1);
  let due = box === 0 ? now + 10 * MIN : addDays(now, intervalDays(box, left));
  if (left !== null && left > 0 && box > 0) {
    // Соңғы қайталау емтиханға дейін түсуі керек; емтихан ертең болса, бүгін кешке.
    const last = addDays(now, left - 1);
    if (due > last) due = left === 1 ? now + 4 * 60 * MIN : last;
  }
  return { box, due, ok: grade !== 'forgot', at: now, days: grade === 'forgot' ? [] : days.slice(-6), first: prev ? prev.first : dayIndex(now) };
}
/** «Бекіді» = соңғы қатеден бері бөлек күндері кемінде екі рет дұрыс. */
export const mastered = (r?: Rec) => !!r && r.ok && r.days.length >= 2;

/** Қате элемент 4–6 элементтен кейін сол сессияда қайта келеді. */
export function requeue<T>(queue: T[], pos: number, item: T, rnd = Math.random): T[] {
  const gap = 4 + Math.floor(rnd() * 3);
  const at = Math.min(queue.length, pos + 1 + gap);
  return [...queue.slice(0, at), item, ...queue.slice(at)];
}

export interface Plan { left: number | null; fresh: number; perDay: number; enough: boolean; todayNew: number }
export function makePlan(items: Item[], recs: Record<string, Rec>, exam: string | undefined, now: number): Plan {
  const left = daysLeft(exam, now);
  const fresh = items.filter((i) => !recs[i.id]).length;
  const today = dayIndex(now);
  const doneToday = items.filter((i) => recs[i.id]?.first === today).length;
  if (left === null) return { left, fresh, perDay: SESSION, enough: true, todayNew: Math.min(fresh, SESSION) };
  // Соңғы күн тек қайталауға қалады.
  const need = Math.ceil((fresh + doneToday) / Math.max(1, left - 1));
  const perDay = Math.min(MAX_NEW, Math.max(need, Math.min(fresh, SESSION)));
  return { left, fresh, perDay, enough: need <= MAX_NEW, todayNew: Math.max(0, Math.min(fresh, perDay - doneToday)) };
}

const ORDER: Record<Kind, number> = { l: 0, q: 1, o: 2 };
/** Жаңа элементтер кезегі: 3 тақырыптан, ассоциация → тест (қиыннан) → ауызша. Уақыт аз болса, алдымен өзегі. */
export function newQueue(items: Item[], short: boolean): Item[] {
  const topics = [...new Set(items.map((i) => i.topicId))];
  const out: Item[] = [];
  const passes = short ? [(i: Item) => i.core, (i: Item) => !i.core] : [() => true];
  for (const pass of passes) for (let g = 0; g < topics.length; g += 3) {
    const cols = topics.slice(g, g + 3).map((t) => items.filter((i) => i.topicId === t && pass(i)));
    for (const kind of ['l', 'q', 'o'] as Kind[]) {
      const lists = cols.map((c) => c.filter((i) => i.kind === kind).sort((a, b) => b.level - a.level));
      for (let n = 0; lists.some((l) => n < l.length); n++) for (const l of lists) if (l[n]) out.push(l[n]);
    }
  }
  return out;
}

export function buildSession(items: Item[], recs: Record<string, Rec>, exam: string | undefined, now: number, extra = false): Item[] {
  const plan = makePlan(items, recs, exam, now);
  const due = items.filter((i) => recs[i.id] && recs[i.id].due <= now).sort((a, b) => recs[a.id].due - recs[b.id].due);
  const lead = [...new Set(due.map((i) => i.topicId))].slice(0, 3);
  const sorted = [...due.filter((i) => lead.includes(i.topicId)), ...due.filter((i) => !lead.includes(i.topicId))];
  const picked = sorted.slice(0, SESSION);
  if (picked.length < SESSION) {
    const queue = newQueue(items.filter((i) => !recs[i.id]), !plan.enough);
    const room = Math.min(SESSION - picked.length, extra ? SESSION : plan.todayNew);
    const topics = new Set(picked.map((i) => i.topicId));
    const near = queue.slice(0, room * 3);
    // Мүмкін болса, сессия үш тақырыптан аспасын.
    for (const i of near) { if (picked.length >= SESSION || picked.length - Math.min(sorted.length, SESSION) >= room) break; if (topics.size < 3 || topics.has(i.topicId)) { topics.add(i.topicId); picked.push(i); } }
    if (!picked.length) picked.push(...queue.slice(0, room));
  }
  return picked.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}

/** Әлсіз тақырыптар: соңғы жауабы қате үлесі бойынша, кемінде 4 жауап болса. */
export function weakest(items: Item[], recs: Record<string, Rec>, n = 3): { topicId: string; share: number }[] {
  const by = new Map<string, [number, number]>();
  for (const i of items) { const r = recs[i.id]; if (!r) continue; const c = by.get(i.topicId) ?? [0, 0]; c[0] += r.ok ? 0 : 1; c[1]++; by.set(i.topicId, c); }
  return [...by].filter(([, [bad, all]]) => all >= 4 && bad > 0).map(([topicId, [bad, all]]) => ({ topicId, share: bad / all })).sort((a, b) => b.share - a.share).slice(0, n);
}

export function shuffle<T>(a: readonly T[], rnd = Math.random): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
