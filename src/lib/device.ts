/** Жүйеде «қимылды азайту» қосулы ма. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl: boolean | null = null;
/** 3D жүре ме. Бір рет тексеріледі, сынақ контексті бірден босатылады. */
export const canWebGL = () => { if (gl === null) try { const c = document.createElement('canvas').getContext('webgl2'); gl = !!c; c?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { gl = false; } return gl; };
