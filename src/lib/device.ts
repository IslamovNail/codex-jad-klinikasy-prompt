/** Жүйеде «қимылды азайту» қосулы ма. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl: boolean | null = null;
/** 3D жүре ме. Бір рет тексеріледі, сынақ контексті бірден босатылады. */
export const canWebGL = () => { if (gl === null) try { const c = document.createElement('canvas').getContext('webgl2'); gl = !!c; c?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { gl = false; } return gl; };
/** iPhone не iPad: браузері қандай болса да, ішінде Safari жүреді. */
export const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** Safari: өз танушысы қазақшаны білмейді, сондықтан өз құлағымыз керек. */
export const safari = () => apple() || (/Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR|Android/.test(navigator.userAgent));
/** Дыбыс режимі: ойнату режимінде iPhone микрофонды мүлде ашпайды, сондықтан тыңдарда ауысады. */
export const audioMode = (t: 'playback' | 'play-and-record') => { try { const n = navigator as unknown as { audioSession?: { type: string } }; if (n.audioSession && n.audioSession.type !== t) n.audioSession.type = t; } catch { /* ескі браузер */ } };
