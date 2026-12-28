/** Сұрақ пен шығын шегі. Күндік есеп файлда: сервер қайта қосылса да нөлге түспейді. */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Usage { input: number; output: number; cacheRead: number; cacheWrite: number }
export interface Day { date: string; questions: number; input: number; output: number; cacheRead: number; cacheWrite: number; usd: number; chars: number }
/** 1 миллион токенге доллар: кіріс, шығыс, кэштен оқу, кэшке жазу (5 минут). Дерек: platform.claude.com, 2026 желтоқсан. */
export const PRICES: Record<string, [number, number, number, number]> = { 'claude-sonnet-5-6': [2, 10, .1, 2.5], 'claude-opus-5-6': [4, 20, .2, 5] };
export const costOf = (model: string, u: Usage) => { const p = PRICES[model] ?? PRICES['claude-opus-5-6']; return (u.input * p[0] + u.output * p[1] + u.cacheRead * p[2] + u.cacheWrite * p[3]) / 1e6; };
const today = (now: number) => new Date(now + 5 * 3600e3).toISOString().slice(0, 10); // Қазақстан уақыты, UTC+5

export class Limits {
  private file: string; private day: Day; private recent = new Map<string, number[]>(); private running = 0;
  private max: { perMinute: number; perDay: number; usdPerDay: number; dataDir: string }; private now: () => number;
  constructor(max: { perMinute: number; perDay: number; usdPerDay: number; dataDir: string }, now: () => number = Date.now) {
    this.max = max; this.now = now; mkdirSync(max.dataDir, { recursive: true }); this.file = join(max.dataDir, 'usage.json'); this.day = this.empty();
    try { const d = JSON.parse(readFileSync(this.file, 'utf8')) as Day; if (d.date === today(now())) this.day = { ...this.empty(), ...d }; } catch { /* файл әлі жоқ */ }
  }
  private empty(): Day { return { date: today(this.now()), questions: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, usd: 0, chars: 0 }; }
  private roll() { if (this.day.date !== today(this.now())) this.day = this.empty(); }
  /** Сұрақ қабылдауға бола ма. Болса, бірден есепке алынады: қатар келген сұрақ шектен өтіп кетпейді. */
  take(who: string): null | 'minute' | 'day' | 'busy' {
    this.roll(); if (this.day.questions >= this.max.perDay || this.day.usd >= this.max.usdPerDay) return 'day'; const t = this.now(), list = (this.recent.get(who) ?? []).filter((x) => t - x < 60e3); if (list.length >= this.max.perMinute) { this.recent.set(who, list); return 'minute'; }
    if (this.running >= 4) return 'busy'; if (this.recent.size > 5000) this.recent.clear(); list.push(t); this.recent.set(who, list); this.day.questions++; this.running++; this.save(); return null;
  }
  release() { this.running = Math.max(0, this.running - 1); }
  spend(model: string, u: Usage) { this.roll(); const usd = costOf(model, u); this.day.input += u.input; this.day.output += u.output; this.day.cacheRead += u.cacheRead; this.day.cacheWrite += u.cacheWrite; this.day.usd += usd; this.save(); return usd; }
  /** Дауысқа айналған әріп саны. Шегі: бір сұраққа орта есеппен 3000 әріп. */
  speak(chars: number) { this.roll(); if (this.day.chars + chars > this.max.perDay * 3000) return false; this.day.chars += chars; this.save(); return true; }
  get state() { this.roll(); return { ...this.day, usd: Math.round(this.day.usd * 1e4) / 1e4, perDay: this.max.perDay, usdPerDay: this.max.usdPerDay }; }
  private save() { try { writeFileSync(this.file + '.tmp', JSON.stringify(this.day)); renameSync(this.file + '.tmp', this.file); } catch { /* диск толы болса да жауап тоқтамайды */ } }
}
