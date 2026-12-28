/** Azure Speech: қазақша сөйлеу мен тану. Кілт пен дауыс жазбасы ешқайда сақталмайды. */
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import dict from './pronounce.json' with { type: 'json' };
import type { Config } from './config.ts';

export interface Spoken { audio: string; ms: number; words: [ms: number, from: number, len: number][]; visemes: [ms: number, id: number][] }
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LAT: Record<string, string> = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'й', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'и', z: 'з' };
/** Сөздікте жоқ латын сөзін шамалап қазақ әрпіне салады. */
export const translit = (w: string) => w.toLowerCase().replace(/ae|oe/g, 'е').replace(/ph/g, 'ф').replace(/th/g, 'т').replace(/c(?=[eiy])/g, 'ц').replace(/[a-z]/g, (c) => LAT[c]);
const TERMS = Object.entries(dict).sort((a, b) => b[0].length - a[0].length), ANY = new RegExp(`(?<![\\p{L}])(?:${TERMS.map(([k]) => k).join('|')}|[A-Za-z]{2,})(?![\\p{L}])`, 'giu'), LOOK = new Map(TERMS.map(([k, v]) => [k.toLowerCase(), v]));
/** SSML: латын термині <sub alias> арқылы дұрыс оқылады. */
export const ssml = (text: string, voice: string) => { let out = '', at = 0; for (const m of text.matchAll(ANY)) { out += esc(text.slice(at, m.index)) + `<sub alias="${esc(LOOK.get(m[0].toLowerCase()) ?? translit(m[0]))}">${esc(m[0])}</sub>`; at = m.index + m[0].length; } return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="kk-KZ"><voice name="${voice}"><prosody rate="+4%">${out + esc(text.slice(at))}</prosody></voice></speak>`; };

export interface Voice { say(text: string): Promise<Spoken>; hear(onPartial: (t: string) => void): Ear }
export interface Ear { write(pcm: ArrayBuffer): void; end(): Promise<string>; close(): void }

export function azure(cfg: Config): Voice {
  const conf = () => sdk.SpeechConfig.fromSubscription(cfg.azureKey, cfg.azureRegion);
  return {
    say: (text) => new Promise((ok, no) => {
      const c = conf(); c.speechSynthesisVoiceName = cfg.voice; c.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3; const s = new sdk.SpeechSynthesizer(c, null as unknown as sdk.AudioConfig), words: Spoken['words'] = [], visemes: Spoken['visemes'] = []; let find = 0; const timer = setTimeout(() => { s.close(); no(new Error('tts-timeout')); }, 15_000);
      s.wordBoundary = (_, e) => { if (e.boundaryType !== sdk.SpeechSynthesisBoundaryType.Word) return; const i = text.indexOf(e.text, find); if (i < 0) return; find = i + e.text.length; words.push([Math.round(e.audioOffset / 1e4), i, e.text.length]); };
      s.visemeReceived = (_, e) => { visemes.push([Math.round(e.audioOffset / 1e4), e.visemeId]); };
      s.speakSsmlAsync(ssml(text, cfg.voice), (r) => { clearTimeout(timer); s.close(); if (r.reason !== sdk.ResultReason.SynthesizingAudioCompleted) { no(new Error('tts-failed')); return; } ok({ audio: Buffer.from(r.audioData).toString('base64'), ms: Math.round(r.audioDuration / 1e4), words, visemes }); }, () => { clearTimeout(timer); s.close(); no(new Error('tts-failed')); });
    }),
    /** 16 кГц, 16 бит моно PCM ағыны. Қазақша мен орысша аралас сөз танылады. */
    hear(onPartial) {
      const push = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1)), langs = sdk.AutoDetectSourceLanguageConfig.fromLanguages(['kk-KZ', 'ru-RU']); langs.mode = sdk.LanguageIdMode.Continuous;
      const r = sdk.SpeechRecognizer.FromConfig(conf(), langs, sdk.AudioConfig.fromStreamInput(push)), done: string[] = []; let finish: (() => void) | null = null, over = false; const stop = () => { over = true; finish?.(); };
      r.recognizing = (_, e) => onPartial([...done, e.result.text].join(' ')); r.recognized = (_, e) => { if (e.result.text) { done.push(e.result.text); onPartial(done.join(' ')); } }; r.canceled = stop; r.sessionStopped = stop; r.startContinuousRecognitionAsync(() => { }, stop);
      const close = () => { try { r.close(); } catch { /* жабылып қойған */ } };
      return { write: (b) => { if (!over) push.write(b); }, end: async () => { push.close(); if (!over) await Promise.race([new Promise<void>((k) => { finish = k; }), new Promise((k) => setTimeout(k, 4000))]); close(); return done.join(' ').trim(); }, close: () => { push.close(); close(); } };
    },
  };
}
