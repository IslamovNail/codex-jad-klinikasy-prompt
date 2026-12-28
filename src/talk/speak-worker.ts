/** Дауыс жасайтын жұмысшы: модель осы құрылғының өзінде жұмыс істейді, мәтін ешқайда жіберілмейді. */
import * as ort from 'onnxruntime-web/wasm';
import mjs from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';
import wasm from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';

import { decode, encoded, VOICE_PARTS } from '../lib/asset.ts';

const post = (m: unknown, t: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, t), RATE = 16000;
let run: Promise<ort.InferenceSession> | null = null;
/** Файлды жүктеу: қанша бөлігі келгені хабарланады, екінші рет құрылғы жадынан алынады. */
async function grab(url: string, part: number): Promise<ArrayBuffer> {
  const box = await caches.open('jad-voice-1').catch(() => null), old = await box?.match(url).catch(() => undefined); if (old) { const b = await old.arrayBuffer(); post({ type: 'load', part, p: 1 }); return b; }
  const list: Uint8Array[] = []; let n = 0; if (encoded && !part) for (let i = 0; i < VOICE_PARTS; i++) { const r = await fetch(`${url}.${i}.json`); if (!r.ok) throw new Error(`жүктелмеді: ${r.status}`); for (const x of decode(await r.text())) { list.push(x); n += x.length; } post({ type: 'load', part, p: Math.min(.99, (i + 1) / VOICE_PARTS) }); }
  else { const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`жүктелмеді: ${r.status}`); const guess = part ? 14_850_000 : 28_130_000, rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; list.push(value); n += value.length; post({ type: 'load', part, p: Math.min(.99, n / guess) }); } }
  const all = new Uint8Array(n); let o = 0; for (const x of list) { all.set(x, o); o += x.length; } await box?.put(url, new Response(all.slice().buffer)).catch(() => { }); post({ type: 'load', part, p: 1 }); return all.buffer;
}
async function start(model: string) { ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; const [m, w] = await Promise.all([grab(model, 0), grab(new URL(wasm, self.location.href).href, 1)]); ort.env.wasm.wasmBinary = w; ort.env.wasm.wasmPaths = { mjs: new URL(mjs, self.location.href).href }; const s = await ort.InferenceSession.create(m, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }); post({ type: 'ready' }); return s; }
async function say(id: number, pieces: { from: number; ids: number[] }[]) {
  const s = await run!, parts: Float32Array[] = [], marks: [number, number][] = []; let n = 0; for (const p of pieces) {
    marks.push([Math.round((n / RATE) * 1000), p.from]); const r = await s.run({ input: new ort.Tensor('int64', BigInt64Array.from(p.ids.map(BigInt)), [1, p.ids.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(p.ids.length)]), [1]), scales: new ort.Tensor('float32', Float32Array.from([.5, 1, .7]), [3]) });
    const y = r[s.outputNames[0]].data as Float32Array, gap = new Float32Array(Math.round(RATE * .16)); parts.push(y, gap); n += y.length + gap.length;
  }
  const wav = new Int16Array(n), level: number[] = []; let o = 0, sum = 0, c = 0; for (const y of parts) for (const v of y) if (Math.abs(v) > .02) { sum += v * v; c++; } const k = c ? .14 / Math.sqrt(sum / c) : 1; for (const y of parts) for (const v of y) wav[o++] = Math.max(-1, Math.min(1, Math.tanh(v * k))) * 32767;
  const f = Math.round(RATE * .08); for (let i = 0; i < n; i += f) { let q = 0; const e = Math.min(n, i + f); for (let j = i; j < e; j++) q += (wav[j] / 32767) ** 2; level.push(Math.min(9, Math.floor((Math.sqrt(q / (e - i)) / .2) * 9))); }
  post({ type: 'said', id, wav: wav.buffer, ms: Math.round((n / RATE) * 1000), level: level.join(''), marks }, [wav.buffer]);
}
let line = Promise.resolve();
self.onmessage = (e: MessageEvent<{ model?: string; id?: number; pieces?: { from: number; ids: number[] }[] }>) => { const d = e.data; if (d.model) { run = start(d.model); run.catch((x: unknown) => post({ type: 'fail', why: String(x) })); return; } line = line.then(() => say(d.id!, d.pieces!)).catch((x: unknown) => post({ type: 'said', id: d.id, why: String(x) })); };
