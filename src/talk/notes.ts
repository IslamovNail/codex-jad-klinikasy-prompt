/** Claude жоқ кездегі жауап: конспект мәтіні мен кітапхана сипаттамасынан құралады. Ештеңе ойдан қосылмайды, экранда солай жазылады. */
import { findModels, findPart, keyWords } from './find.ts';
import { library } from './library.ts';
import { lecture, simpler, SURE, TOPICS, topicFor, type TopicRef } from './lecture.ts';
import { rank, type Passage } from './materials.ts';
import { partAnswer, sampleFor } from './ready.ts';
import type { Answer, ModelInfo, Shot } from './script.ts';
import { cueAt } from './cue.ts';

export interface Found { answer: Answer; from: 'ready' | 'notes'; sources?: { title: string; url: string }[]; topicId?: string; topic?: string; /** Дәл сұрақтың өзі емес, ең жақын тақырып. */ near?: boolean }
const cap = (s: string) => { const t = s.trim().replace(/\s+/g, ' ').replace(/[;,]$/, ''); return t ? t[0].toUpperCase() + t.slice(1) + (/[.!?…]$/.test(t) ? '' : '.') : ''; };
/** Ұзын мәтінді бір кадрда айтуға ыңғайлы бөліктерге бөлу. */
export function pieces(list: string[], max = 260): string[] {
  const out: string[] = []; for (const s of list.flatMap((x) => cap(x).match(/[^.!?…]+(?:[.!?…]+(?=\s|$)|[.!?…]\S+[^.!?…]*)*[.!?…]*/g) ?? [])) { let t = s.trim(); if (!t) continue; while (t.length > 400) { const k = Math.max(t.lastIndexOf(', ', 390), t.lastIndexOf('; ', 390), 200); out.push(t.slice(0, k + 1).trim()); t = t.slice(k + 1).trim(); } const last = out.at(-1); if (last && last.length + t.length < max) out[out.length - 1] = `${last} ${t}`; else out.push(t); } return out;
}
const WHERE: Record<string, string> = { biomat: 'tooth_section', odonto: 'tooth_section', anat: 'skull', biochem: 'p_enzyme', immuno: 'immune_organs' };
/** Айтылған сөйлемде бөліктің аты болса, сол бөлік жанады. */
function light(say: string, m: ModelInfo, first: boolean): Shot {
  const hit = m.parts.filter((p) => cueAt(say, p.name) !== null).slice(0, 3); return { say, ...(first ? { scene: { model: m.id, enter: 'fade' as const } } : {}), ...(hit.length ? { highlight: hit.map((p) => ({ part: p.id, label: p.name })), show: hit.map((p) => p.id), camera: { target: hit.length === 1 ? hit[0].id : 'whole', view: 'front' as const, move: 'fly' as const } } : { camera: { target: 'whole', view: 'front' as const, move: first ? 'fly' as const : 'orbit' as const } }), teacher: { pose: hit.length ? 'point' : 'talk', face: 'calm' } };
}
/** Модельдің өзін таныстыру: үдеріс болса, қадамдарымен. */
export function tour(m: ModelInfo): Shot[] {
  const steps = m.clips.filter((c) => /^step\d+$/.test(c.id)), first = { ...light(pieces([m.about])[0] ?? `${m.names.kk}.`, m, true) }; if (steps.length) return [{ ...first, highlight: undefined, show: undefined, camera: { target: 'whole', view: 'front' as const, move: 'fly' as const }, teacher: { pose: 'talk' as const, face: 'calm' as const } }, ...steps.map((c): Shot => ({ ...light(cap(c.name), m, false), camera: { target: 'whole', view: 'front', move: 'fly' }, action: { clip: c.id } }))];
  const clip = m.clips.find((c) => c.id !== 'apart') ?? m.clips[0], main = m.parts.filter((p) => !p.off && p.about && p.id !== 'chain').slice(0, 4); return [{ ...first, highlight: undefined, show: undefined, camera: { target: 'whole', view: 'front' as const, move: 'fly' as const }, ...(clip ? { action: { clip: clip.id } } : {}) }, ...main.map((p): Shot => ({ say: pieces([p.about])[0], highlight: [{ part: p.id, label: p.name }], camera: { target: p.id, view: 'close', move: 'fly' }, teacher: { pose: 'point', face: 'calm' } }))];
}
const tidy = (s: Shot): Shot => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) as Shot;
/** Силлабус тақырыбын толық түсіндіру. */
export function fromTopic(t: TopicRef, all: Passage[], easy = false): Found | null {
  const say = (easy ? simpler(t.id, all) : lecture(t.id, all)).flatMap((x) => (x.length <= 400 ? [x] : pieces([x]))); if (!say.length) return null; const n0 = findModels(t.title, library, 1)[0], m = (n0?.score >= 4 ? n0.model : null) ?? library.models.find((x) => x.id === WHERE[t.subject]) ?? library.models[0];
  return { answer: { title: t.title.slice(0, 120), sure: 'high', shots: say.slice(0, 16).map((x, i) => tidy(light(x, m, i === 0))) }, from: 'notes', topicId: t.id, topic: t.title };
}
export function fromNotes(q: string, all: Passage[], seeing?: { model: string; part?: string }): Found | null {
  if (seeing?.part) { const m = library.models.find((x) => x.id === seeing.model), p = m?.parts.find((x) => x.id === seeing.part); if (m && p) return { answer: partAnswer(m, p), from: 'ready' }; }
  const s = sampleFor(q); if (s) return { answer: s.answer, from: 'ready', sources: s.sources };
  const whole = topicFor(q); if (whole && whole.score >= SURE) { const a = fromTopic(whole.t, all); if (a) return a; }
  const found = findModels(q, library, 4), top = rank(q, all, 3).filter((x) => x.cover >= .7 && x.exact), keys = keyWords(q), knows = (m: ModelInfo) => { const has = keyWords([...Object.values(m.names), ...m.synonyms, m.about, ...m.parts.map((p) => `${p.name} ${p.latin}`)].join(' ')); return keys.filter((k) => has.includes(k)).length / Math.max(1, keys.length); }, how = /қалай|механизм|үдеріс|\bкак\b/iu.test(q) ? found.find((x) => x.model.id.startsWith('p_') && x.score >= 2 && x.score >= found[0].score * .7)?.model : undefined, best = how ?? found.find((x) => x.score >= 3 || (x.score >= 2.2 && knows(x.model) >= .5))?.model ?? null, hit = findPart(q, library, seeing?.model), part = hit && (!top.length || keys.every((w) => keyWords(`${hit.part.name} ${hit.part.latin} ${hit.model.names.kk}`).includes(w))) ? hit : null, p0 = top[0]?.p, text = p0 ? pieces(p0.say).slice(0, 5) : [];
  // «коффердам деген не»: тақырыптың өз аты сұралса, толық сабағы шығады
  if (p0 && !how && !best && keys.length && keys.every((k) => p0.head.has(k))) { const t = TOPICS.find((x) => x.id === p0.topicId), a = t && fromTopic(t, all); if (a) return a; }
  let shots: Shot[] = [], title = ''; if (best) { shots = tour(best); title = best.names.kk; } else if (part) { shots = partAnswer(part.model, part.part).shots; title = part.part.name; }
  if (shots.length && text.length) { const m = best ?? part!.model; shots = [...(best && !/^p_/.test(best.id) ? shots.slice(0, 3) : shots), ...text.map((t) => light(t, m, false))]; }
  if (!shots.length && text.length) { const n0 = findModels(p0.ask, library, 1)[0], near = (n0?.score >= 4 ? n0.model : null) ?? library.models.find((m) => m.id === WHERE[p0.subject]) ?? library.models[0]; shots = text.map((t, i) => light(t, near, i === 0)); title = p0.topic; }
  // дәл жауабы табылмаса, ең жақын тақырыпты түсіндіреді: «жоқ» деп тоқтамайды
  if (!shots.length) { const near = rank(q, all, 1).find((x) => x.cover >= .55 && x.exact), t = near ? TOPICS.find((x) => x.id === near.p.topicId) : whole && whole.score >= .3 ? whole.t : undefined, a = t && fromTopic(t, all); return a ? { ...a, near: true } : null; } return { answer: { title: title.slice(0, 120), sure: 'high', shots: shots.slice(0, 14).map(tidy) }, from: text.length ? 'notes' : 'ready', ...(p0 && text.length ? { topicId: p0.topicId, topic: p0.topic } : {}) };
}
