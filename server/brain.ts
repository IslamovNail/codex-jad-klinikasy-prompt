/** Мұғалімнің миы: Claude-қа сұрақ жібереді, кадрларды ағынмен қабылдап, әрқайсысын тексеріп береді. */
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { answerSchema, checkShot, CheckZ, ShotReader, ShotZ, SURE, type Library, type Make, type Shot } from '../src/talk/script.ts';
import { findModels } from '../src/talk/find.ts';
import { addMade } from '../src/talk/library.ts';
import { checkMake } from '../src/talk/mend.ts';
import { castText, catalogText, searchMaterials, type Passage } from './catalog.ts';
import type { Config } from './config.ts';
import { costOf, type Usage } from './limits.ts';

type Msg = Anthropic.Beta.BetaMessageParam;
export type Fail = 'limit' | 'day' | 'network' | 'refusal' | 'cut' | 'key' | 'billing' | 'busy' | 'bad' | 'stopped';
export class BrainError extends Error { code: Fail; constructor(code: Fail, message: string = code) { super(message); this.code = code; } }
export interface Turn { q: string; a: string }
export interface Student { weak: string[]; mistakes: string[] }
export interface AskInput { question: string; deep: boolean; turns: Turn[]; student: Student; seeing?: { model: string; part?: string } }
export type AskEvent = { type: 'title'; title: string } | { type: 'sure'; sure: z.infer<typeof SURE> } | { type: 'make'; make: Make[] } | { type: 'shot'; shot: Shot; n: number } | { type: 'check'; check: z.infer<typeof CheckZ> };
export interface AskResult { shots: number; usage: Usage; usd: number; model: string; calls: number; firstShotMs: number; ms: number }

const TOOLS: Anthropic.Beta.BetaTool[] = [
  { name: 'find_model', description: 'Кітапханадан сұрауға сәйкес 3D модельдерді табады: id, бөліктері, анимациялары, дәлдігі. Каталогта керегі анық көрініп тұрса, шақырма.', eager_input_streaming: true, input_schema: { type: 'object', properties: { query: { type: 'string', description: 'Іздейтін зат: қазақша, орысша, латынша не ағылшынша' } }, required: ['query'], additionalProperties: false } },
  { name: 'search_materials', description: 'Кафедра құжаттары мен дайын сабақтардан үзінді табады. Емтиханға қатысты нақты жіктеме, сан, ереже керек болғанда шақыр.', eager_input_streaming: true, input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'], additionalProperties: false } },
  { name: 'get_student_state', description: 'Оқушының әлсіз тақырыптары мен соңғы қателерін қайтарады.', eager_input_streaming: true, input_schema: { type: 'object', properties: {}, additionalProperties: false } },
];
const Query = z.object({ query: z.string().trim().min(1).max(200) });

export class Brain {
  private client: Anthropic; private cfg: Config; private lib: Library; private materials: Passage[]; private system: string; private schema: Record<string, unknown>;
  constructor(cfg: Config, lib: Library, materials: Passage[], prompt: string) {
    this.cfg = cfg; this.lib = lib; this.materials = materials; this.client = new Anthropic({ apiKey: cfg.claudeKey, authToken: null, baseURL: cfg.claudeUrl, maxRetries: 1, timeout: 60_000 });
    this.system = `${prompt.trim()}\n\n${catalogText(lib)}\n${castText()}`; this.schema = answerSchema();
  }
  private tool(name: string, input: unknown, a: AskInput): { text: string; bad?: boolean } {
    if (name === 'get_student_state') return { text: JSON.stringify(a.student) };
    const q = Query.safeParse(input); if (!q.success) return { text: 'query өрісі керек: бос емес мәтін.', bad: true };
    if (name === 'find_model') { const r = findModels(q.data.query, this.lib); return { text: r.length ? JSON.stringify(r.map(({ model: m }) => ({ id: m.id, name: m.names.kk, parts: m.parts.map((p) => `${p.id}: ${p.name}`), clips: m.clips.map((c) => `${c.id}: ${c.name}`), accuracy: m.accuracy }))) : 'Мұндай дайын модель жоқ. make арқылы сахна не молекула құр.' }; }
    if (name === 'search_materials') { const r = searchMaterials(q.data.query, this.materials); return { text: r.length ? JSON.stringify(r) : 'Кафедра материалында табылмады.' }; }
    return { text: `«${name}» деген құрал жоқ.`, bad: true };
  }

  async ask(a: AskInput, emit: (e: AskEvent) => void, signal: AbortSignal): Promise<AskResult> {
    const t0 = Date.now(), model = a.deep ? this.cfg.deep : this.cfg.model, usage: Usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }; let usd = 0, calls = 0, sent = 0, cur: string | null = null, first = 0, title = false, sure = false, ids = new Map<string, string>(), fixes = 0, retries = 0;
    // Өткен алмасулар мәтін күйінде беріледі: ойлану блоктары қайталанбайды, сондықтан тізімді қысқартуға болады.
    const messages: Msg[] = a.turns.slice(-10).flatMap((t): Msg[] => [{ role: 'user', content: t.q }, { role: 'assistant', content: t.a }]);
    const seen = a.seeing && this.lib.models.find((m) => m.id === a.seeing!.model), part = seen?.parts.find((p) => p.id === a.seeing!.part); messages.push({ role: 'user', content: `${a.question}${seen ? `\n\n[Экранда қазір: ${seen.id}${part ? `, оқушы «${part.name}» (${part.id}) бөлігін басты` : ''}]` : ''}${a.deep ? '\n\n[Оқушы терең түсіндіруді сұрады: 8–12 кадр, себеп-салдарымен]' : ''}` });

    for (;;) {
      if (++calls > 6) throw new BrainError('cut'); const reader = new ShotReader(); let wrong = '', from = sent, made = false;
      const stream = this.client.beta.messages.stream({
        model, max_tokens: this.cfg.maxTokens, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', tools: TOOLS, messages,
        system: [{ type: 'text', text: this.system, cache_control: { type: 'ephemeral' } }], output_config: { effort: a.deep ? this.cfg.effortDeep : this.cfg.effort, format: { type: 'json_schema', schema: this.schema } },
      }, { signal });
      const take = (list: string[]) => {
        if (list.length && !made) { made = true; const raw = reader.before()?.make; if (Array.isArray(raw) && raw.length) { const c = checkMake(raw); if (c.errors.length) { wrong = c.errors.join('; '); return; } const r = addMade(c.make); ids = new Map([...ids, ...r.ids]); emit({ type: 'make', make: r.make }); } }
        for (const raw of list) {
          if (wrong) return; const n = sent - from + 1; let shot: Shot; try { const r = ShotZ.safeParse(JSON.parse(raw)); if (!r.success) { wrong = `${n}-кадр: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`; return; } shot = r.data; const id = shot.scene && ids.get(shot.scene.model); if (id) shot = { ...shot, scene: { ...shot.scene!, model: id } }; } catch { wrong = `${n}-кадр: JSON бұзылған`; return; }
          const c = checkShot(shot, this.lib, cur); if (c.errors.length) { wrong = `${n}-кадр: ${c.errors.join('; ')}`; return; } cur = c.model; if (!first) first = Date.now() - t0; emit({ type: 'shot', shot, n: sent++ });
        }
      };
      let final: Anthropic.Beta.BetaMessage;
      try {
        for await (const e of stream) if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') {
          const got = reader.push(e.delta.text); if (!title) { const t = reader.head('title'); if (t) { title = true; emit({ type: 'title', title: t.slice(0, 120) }); } } if (!sure) { const s = SURE.safeParse(reader.head('sure')); if (s.success) { sure = true; emit({ type: 'sure', sure: s.data }); } } take(got);
        }
        final = await stream.finalMessage();
      } catch (e) { throw mapError(e, signal); }
      const u: Usage = { input: final.usage.input_tokens, output: final.usage.output_tokens, cacheRead: final.usage.cache_read_input_tokens ?? 0, cacheWrite: final.usage.cache_creation_input_tokens ?? 0 }; for (const k of Object.keys(u) as (keyof Usage)[]) usage[k] += u[k]; usd += costOf(final.model, u); this.onUsage?.(final.model, u);

      if (!final.stop_reason) throw new BrainError('network'); // ағын ортасынан үзілген
      if (final.stop_reason === 'refusal') throw new BrainError('refusal'); if (final.stop_reason === 'max_tokens' || final.stop_reason === 'model_context_window_exceeded') throw new BrainError('cut');
      if (final.stop_reason === 'schema_enforcement_failed') { if (sent === from && retries++ < 1) continue; throw new BrainError('cut'); }
      if (final.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: final.content as Anthropic.Beta.BetaContentBlockParam[] }); continue; }
      if (final.stop_reason === 'tool_use') {
        const uses = final.content.filter((b) => b.type === 'tool_use'); messages.push({ role: 'assistant', content: final.content as Anthropic.Beta.BetaContentBlockParam[] });
        messages.push({ role: 'user', content: uses.map((b) => { const r = this.tool(b.name, b.input, a); return { type: 'tool_result' as const, tool_use_id: b.id, content: r.text, ...(r.bad ? { is_error: true } : {}) }; }) }); continue;
      }
      if (wrong || !sent) { // қате кадр сахнаға шықпайды: Claude-қа қатесі айтылып, қалғаны қайта жазылады
        if (fixes++ >= 2) { if (sent) break; throw new BrainError('bad', wrong); } messages.push({ role: 'assistant', content: final.content as Anthropic.Beta.BetaContentBlockParam[] });
        messages.push({ role: 'user', content: `[Жүйе] Сахна тексеруі: ${wrong || 'бірде-бір кадр келмеді'}. Алғашқы ${sent - from} кадр көрсетіліп қойды, оларды қайталама. Қате кадрдан бастап қалған кадрларды ғана түзетіп қайта жаз. Құрылған сахна керек болса, make тізімін қайта бер.` }); from = sent; continue;
      }
      try { const all = JSON.parse(reader.raw) as { check?: unknown }, c = CheckZ.safeParse(all.check); if (c.success) { if (c.data.part && !this.lib.models.some((m) => m.id === cur && m.parts.some((p) => p.id === c.data.part))) delete c.data.part; emit({ type: 'check', check: c.data }); } } catch { /* тексеру сұрағы міндетті емес */ }
      break;
    }
    return { shots: sent, usage, usd, model, calls, firstShotMs: first, ms: Date.now() - t0 };
  }
  /** Әр шақырудың шығыны бірден есепке түседі: жауап ортасынан үзілсе де ақшасы саналады. */
  onUsage: ((model: string, u: Usage) => void) | null = null;
}

export function mapError(e: unknown, signal?: AbortSignal): BrainError {
  if (e instanceof BrainError) return e; if (signal?.aborted || e instanceof Anthropic.APIUserAbortError) return new BrainError('stopped');
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return new BrainError('key'); if (e instanceof Anthropic.PaymentRequiredError) return new BrainError('billing');
  if (e instanceof Anthropic.RateLimitError) return new BrainError('limit'); if (e instanceof Anthropic.APIConnectionError) return new BrainError('network');
  if (e instanceof Anthropic.BadRequestError) return /credit balance|billing/i.test(e.message) ? new BrainError('billing') : new BrainError('bad', e.message); if (e instanceof Anthropic.InternalServerError) return new BrainError('busy'); if (e instanceof Anthropic.APIError) return new BrainError(e.status === undefined ? 'network' : 'bad', e.message);
  return new BrainError('cut', e instanceof Error ? e.message : String(e));
}
