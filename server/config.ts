/** Баптау тек осы жерден оқылады. Кілт ешқайда жазылмайды, журналға шықпайды. */
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export type Effort = 'low' | 'medium' | 'high';
export interface Config {
  root: string; port: number; host: string; claudeKey: string; claudeUrl?: string; model: string; deep: string; effort: Effort; effortDeep: Effort; maxTokens: number;
  azureKey: string; azureRegion: string; voice: string; code: string; secret: string; perMinute: number; perDay: number; usdPerDay: number; dataDir: string;
}
const num = (v: string | undefined, d: number) => { const n = Number(v); return v && Number.isFinite(n) && n > 0 ? n : d; };
const effort = (v: string | undefined, d: Effort): Effort => (v === 'low' || v === 'medium' || v === 'high' ? v : d);
export function readConfig(env: Record<string, string | undefined> = process.env, root = resolve(import.meta.dirname, '..')): Config {
  const code = (env.ACCESS_CODE ?? '').trim();
  return {
    root, port: num(env.PORT, 8787), host: code ? '0.0.0.0' : '127.0.0.1', claudeKey: (env.ANTHROPIC_API_KEY ?? '').trim(), model: env.CLAUDE_MODEL || 'claude-sonnet-5-6', deep: env.CLAUDE_MODEL_DEEP || 'claude-opus-5-6', effort: effort(env.CLAUDE_EFFORT, 'low'), effortDeep: effort(env.CLAUDE_EFFORT_DEEP, 'medium'), maxTokens: num(env.MAX_ANSWER_TOKENS, 6000),
    azureKey: (env.AZURE_SPEECH_KEY ?? '').trim(), azureRegion: (env.AZURE_SPEECH_REGION ?? '').trim(), voice: /^kk-KZ-\w+$/.test(env.AZURE_VOICE ?? '') ? env.AZURE_VOICE! : 'kk-KZ-DauletNeural', code, secret: randomBytes(32).toString('hex'), perMinute: num(env.LIMIT_PER_MINUTE, 6), perDay: num(env.LIMIT_PER_DAY, 80), usdPerDay: num(env.LIMIT_USD_PER_DAY, 2), dataDir: resolve(root, 'server/data'),
  };
}
/** .env файлын оқу (Node-тың өз мүмкіндігі). Файлдағы кілт ортадағыдан басым: бөтен айнымалы араласпасын. */
export function loadEnv(root = resolve(import.meta.dirname, '..')) {
  const f = resolve(root, '.env'); for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL']) delete process.env[k]; if (existsSync(f)) process.loadEnvFile(f);
}
