/** Азу ұстаз: сүйек пен морфты қозғалтатын басқару. Қимыл – кілт кадрлар, қолдың орнын IK табады. */
import * as THREE from 'three';
import type { Part as Spoken } from '../lib/tutor.ts';
import { FRAME } from '../lib/voice.ts';
import { calm } from '../lib/device.ts';
import { disposeTree, glassy, Turnable, Viewer } from './viewer.ts';

type V3 = [number, number, number];
/** p – білек, f – саусақ бағыты, r – бас бармақ (сызғыш) бағыты, c – бүгілу, i – сұқ саусақтың бүгілуі. */
interface Hand { p: V3; f: V3; r: V3; c: number; i: number }
export interface Pose { b: V3; q: V3; s: number; up: number; R: Hand; L: Hand; brow: [number, number]; m: Record<string, number>; hide: number }
type Part = { b?: V3; q?: V3; s?: number; up?: number; R?: Partial<Hand>; L?: Partial<Hand>; brow?: [number, number]; m?: Record<string, number>; hide?: number };
interface Clip { dur: number; loop?: boolean; keys: [number, Part][]; ev?: [number, Impact][] }
export type Impact = 'table' | 'glass' | 'tap' | 'clap' | 'land';
export type Action = 'idle' | 'hi' | 'explain1' | 'explain2' | 'explain3' | 'explain4' | 'board' | 'model' | 'turn' | 'think' | 'praise' | 'clap' | 'meh' | 'wag' | 'table' | 'glass' | 'scold' | 'soften' | 'surprise' | 'wake' | 'bye' | 'listen';

const REST: Pose = {
  b: [0, 0, 0], q: [0, 0, 0], s: 1, up: 0, brow: [0, 0], m: { smile: .35, mehEyes: .24 }, hide: 0,
  R: { p: [-3.25, 2.75, 1.15], f: [.25, -.25, .95], r: [-.25, .93, .28], c: .95, i: .95 }, L: { p: [3.3, 2.35, .75], f: [-.12, -.75, .65], r: [-.75, .3, .5], c: .35, i: .25 },
};
const up: Part = { R: { p: [-3.1, 5.9, .7], f: [.2, .5, .8], r: [-.25, .75, -.6] } };
const clips: Record<Action, Clip> = {
  idle: { dur: 6, loop: true, keys: [[0, {}], [1.6, { q: [0, .05, .02], b: [.06, 0, 0] }], [3.2, { q: [.01, -.04, -.015], b: [-.05, 0, 0], L: { p: [3.25, 2.45, .85] } }], [4.8, { q: [0, .02, .01] }], [6, {}]] },
  listen: { dur: 5, loop: true, keys: [[0, { q: [.05, .06, -.05], brow: [.10, 0], m: { smile: .25 } }], [2.5, { q: [.07, .1, -.07], brow: [.16, 0], m: { smile: .3 } }], [5, { q: [.05, .06, -.05], brow: [.10, 0], m: { smile: .25 } }]] },
  hi: { dur: 2.6, keys: [[0, {}], [.3, { b: [0, -.12, 0], s: .96 }], [.6, { L: { p: [3.35, 5.2, 1], f: [.1, 1, .1], r: [-1, .1, 0], c: .05, i: .05 }, m: { smile: 1 }, brow: [.18, 0], q: [0, 0, -.05] }], [.9, { L: { p: [3.55, 5.15, 1], f: [.5, .9, .1], r: [-.9, .5, 0], c: .05, i: .05 }, m: { smile: 1 }, brow: [.18, 0], q: [0, 0, -.07] }], [1.2, { L: { p: [3.25, 5.2, 1], f: [-.25, 1, .1], r: [-1, -.2, 0], c: .05, i: .05 }, m: { smile: 1 }, brow: [.18, 0], q: [0, 0, -.03] }], [1.5, { L: { p: [3.55, 5.15, 1], f: [.5, .9, .1], r: [-.9, .5, 0], c: .05, i: .05 }, m: { smile: 1 }, brow: [.18, 0], q: [0, 0, -.07] }], [1.85, { L: { p: [3.3, 5.1, 1], f: [0, 1, .1], r: [-1, 0, 0], c: .1, i: .05 }, m: { smile: .8 } }], [2.6, {}]] },
  explain1: { dur: 3, loop: true, keys: [[0, { L: { p: [2.9, 3.5, 1.9], f: [.1, .15, 1], r: [.95, .3, 0], c: .15, i: .1 }, m: { smile: .4 }, brow: [.05, 0] }], [.8, { L: { p: [3.2, 3.8, 1.8], f: [.4, .25, .9], r: [.8, .5, -.3], c: .1, i: .05 }, q: [.02, .06, -.02], m: { smile: .4 }, brow: [.14, 0] }], [1.7, { L: { p: [2.7, 3.35, 2], f: [-.1, .05, 1], r: [.98, .2, .1], c: .25, i: .15 }, q: [.04, -.03, .02], m: { smile: .35 }, brow: [.02, 0] }], [3, { L: { p: [2.9, 3.5, 1.9], f: [.1, .15, 1], r: [.95, .3, 0], c: .15, i: .1 }, m: { smile: .4 }, brow: [.05, 0] }]] },
  explain2: { dur: 3.2, loop: true, keys: [[0, { L: { p: [3.0, 4.3, 1.7], f: [0, .95, .3], r: [-.95, 0, .2], c: .95, i: .02 }, brow: [.12, 0], m: { smile: .3 } }], [1, { L: { p: [3.0, 4.6, 1.8], f: [0, .9, .4], r: [-.95, 0, .2], c: .95, i: .02 }, q: [.05, 0, 0], brow: [.18, 0], m: { smile: .35 } }], [2, { L: { p: [2.95, 4.2, 1.8], f: [-.1, .85, .5], r: [-.95, 0, .2], c: .95, i: .02 }, q: [.02, .05, .02], brow: [.08, 0], m: { smile: .3 } }], [3.2, { L: { p: [3.0, 4.3, 1.7], f: [0, .95, .3], r: [-.95, 0, .2], c: .95, i: .02 }, brow: [.12, 0], m: { smile: .3 } }]] },
  explain3: { dur: 3.4, loop: true, keys: [[0, { L: { p: [2.2, 3.4, 2.1], f: [-.5, .1, .85], r: [.3, .9, .1], c: .2, i: .1 }, R: { p: [-2.6, 3.1, 1.7], r: [-.2, .9, .35] }, m: { smile: .4 } }], [1.1, { L: { p: [3.1, 3.5, 1.7], f: [.2, .1, .95], r: [.2, .95, 0], c: .1, i: .1 }, R: { p: [-3.2, 3.2, 1.4], r: [-.45, .85, .2] }, q: [0, 0, 0], brow: [.12, 0], m: { smile: .5 } }], [2.3, { L: { p: [2.1, 3.2, 2.1], f: [-.5, 0, .85], r: [.3, .9, .1], c: .3, i: .2 }, R: { p: [-2.6, 2.9, 1.8], r: [-.1, .9, .4] }, q: [.05, 0, 0], m: { smile: .35 } }], [3.4, { L: { p: [2.2, 3.4, 2.1], f: [-.5, .1, .85], r: [.3, .9, .1], c: .2, i: .1 }, R: { p: [-2.6, 3.1, 1.7], r: [-.2, .9, .35] }, m: { smile: .4 } }]] },
  explain4: { dur: 3, loop: true, keys: [[0, { R: { p: [-2.9, 3.3, 1.8], r: [-.1, .95, .2] }, m: { smile: .35 } }], [.7, { R: { p: [-2.9, 3.7, 1.8], r: [-.1, .97, -.1] }, q: [-.02, -.04, 0], brow: [.15, 0], m: { smile: .4 } }], [1.4, { R: { p: [-2.8, 3.1, 1.95], r: [-.05, .85, .5] }, q: [.05, .02, 0], brow: [.03, 0], m: { smile: .35 } }], [3, { R: { p: [-2.9, 3.3, 1.8], r: [-.1, .95, .2] }, m: { smile: .35 } }]] },
  board: { dur: 3, loop: true, keys: [[0, { R: { p: [-3.0, 5.3, 1.3], f: [.5, .3, .8], r: [-.15, 1, .12] }, q: [-.10, -.12, .03], brow: [.12, 0], m: { smile: .45 } }], [1.5, { R: { p: [-2.7, 5.45, 1.35], f: [.5, .3, .8], r: [.08, 1, .12] }, q: [-.11, -.06, .02], brow: [.14, 0], m: { smile: .45 } }], [3, { R: { p: [-3.0, 5.3, 1.3], f: [.5, .3, .8], r: [-.15, 1, .12] }, q: [-.10, -.12, .03], brow: [.12, 0], m: { smile: .45 } }]] },
  model: { dur: 3, loop: true, keys: [[0, { q: [.04, -.22, .02], brow: [.08, 0], m: { smile: .3 } }], [1.5, { q: [.06, -.25, .03], brow: [.12, 0], m: { smile: .35 } }], [3, { q: [.04, -.22, .02], brow: [.08, 0], m: { smile: .3 } }]] },
  turn: { dur: 1.6, keys: [[0, {}], [.35, { R: { p: [-3.4, 3.4, 1.9], f: [-.7, 0, .7], r: [.2, .97, 0], c: .5, i: .4 }, q: [.04, -.3, .02] }], [1.1, { R: { p: [-3.3, 3.2, .5], f: [-1, 0, -.1], r: [.1, .97, .2], c: .4, i: .3 }, q: [.04, -.4, .04], m: { smile: .6 } }], [1.6, {}]] },
  think: { dur: 3, loop: true, keys: [[0, { L: { p: [1.95, 2.75, 2.2], f: [-.5, .75, .25], r: [-.3, .3, .9], c: .75, i: .15 }, q: [-.03, .06, .07], brow: [.16, .12], m: { mehEyes: .4 } }], [1.5, { L: { p: [1.95, 2.85, 2.2], f: [-.5, .78, .2], r: [-.3, .3, .9], c: .75, i: .3 }, q: [-.05, .08, .09], brow: [.2, .1], m: { mehEyes: .25 } }], [3, { L: { p: [1.95, 2.75, 2.2], f: [-.5, .75, .25], r: [-.3, .3, .9], c: .75, i: .15 }, q: [-.03, .06, .07], brow: [.16, .12], m: { mehEyes: .4 } }]] },
  praise: { dur: 2.2, ev: [[.72, 'land'], [1.28, 'land']], keys: [[0, {}], [.2, { b: [0, -.42, 0], s: .92, q: [.1, 0, 0], m: { smile: .8 }, L: { p: [3.1, 2.2, .4] } }], [.42, { up: 1.35, s: 1.07, R: { p: [-3.3, 6.0, .8], f: [.2, .5, .8], r: [-.4, .9, 0] }, L: { p: [3.4, 6.0, .7], f: [.3, .95, 0], r: [-.9, .3, .2], c: .05, i: .05 }, m: { laugh: 1, happyEyes: .9 }, brow: [.25, 0] }], [.72, { up: 0, b: [0, -.3, 0], s: .93, R: { p: [-3.2, 5.4, 1], r: [-.5, .85, .1] }, L: { p: [3.4, 5.3, .9], f: [.3, .95, 0], r: [-.9, .3, .2], c: .1, i: .1 }, m: { laugh: 1, happyEyes: 1 }, brow: [.2, 0] }], [1, { up: .8, s: 1.05, R: { p: [-3.3, 5.9, .8], f: [.2, .5, .8], r: [-.3, .95, 0] }, L: { p: [3.4, 5.9, .7], f: [.3, .95, 0], r: [-.9, .3, .2], c: .9, i: .9 }, m: { laugh: 1, happyEyes: 1 }, brow: [.25, 0] }], [1.28, { up: 0, b: [0, -.22, 0], s: .95, L: { p: [3.4, 4.4, 1.2], f: [.2, .95, .2], r: [-.9, .3, .2], c: .9, i: .9 }, m: { laugh: .8, happyEyes: .8 } }], [2.2, { m: { smile: .9 } }]] },
  clap: { dur: 2, ev: [[.4, 'clap'], [.75, 'clap'], [1.1, 'clap'], [1.45, 'clap']], keys: [[0, {}], [.22, { ...cl(.5) }], [.4, { ...cl(0) }], [.57, { ...cl(.45) }], [.75, { ...cl(0) }], [.92, { ...cl(.45) }], [1.1, { ...cl(0) }], [1.27, { ...cl(.4) }], [1.45, { ...cl(0) }], [2, { m: { smile: .8 } }]] },
  meh: { dur: 2.6, ev: [[.55, 'tap'], [1.1, 'tap'], [1.65, 'tap']], keys: [[0, {}], [.32, tp(.75)], [.55, tp(0)], [.85, tp(.6)], [1.1, tp(0)], [1.4, tp(.6)], [1.65, tp(0)], [2.05, tp(.1)], [2.6, { m: { frown: .3 }, brow: [.05, -.05] }]] },
  wag: { dur: 2.4, keys: [[0, {}], [.3, wg(-.35)], [.55, wg(.35)], [.8, wg(-.35)], [1.05, wg(.35)], [1.3, wg(-.35)], [1.55, wg(.2)], [2.4, { brow: [-.05, -.1], m: { frown: .3 } }]] },
  table: { dur: 2.3, ev: [[.62, 'table'], [1.06, 'table']], keys: [[0, { m: { angry: .5 } }], [.42, { ...up, q: [-.12, .1, .03], b: [0, .06, 0], s: 1.03, m: { angry: .8, angryEyes: .8 }, brow: [-.06, -.35], L: { p: [3.1, 3.1, .4], c: .95, i: .95 } }], [.62, ht(0)], [.72, ht(.5)], [.9, { ...ht(2.2) }], [1.06, ht(0)], [1.16, ht(.35)], [1.5, { ...ht(.15), m: { angry: .7, angryEyes: .7 } }], [2.3, { m: { angry: .35, angryEyes: .25 }, brow: [-.04, -.2] }]] },
  glass: { dur: 2.2, ev: [[.62, 'glass'], [1.02, 'glass']], keys: [[0, {}], [.4, { ...up, q: [-.1, .08, 0], b: [0, 0, -.2], m: { angry: .7, angryEyes: .9 }, brow: [-.08, -.4] }], [.62, gl(1)], [.8, gl(.35)], [1.02, gl(1)], [1.25, gl(.5)], [2.2, { m: { angry: .4, angryEyes: .3 }, brow: [-.04, -.25] }]] },
  scold: { dur: 3, loop: true, keys: [[0, sc(0)], [.6, sc(1)], [1.2, sc(0)], [1.9, sc(.8)], [3, sc(0)]] },
  soften: { dur: 3, loop: true, keys: [[0, { L: { p: [2.7, 3.2, 2], f: [-.2, .2, 1], r: [.9, .4, .1], c: .2, i: .15 }, q: [.06, .02, .06], brow: [.14, .22], m: { smile: .5 } }], [1.5, { L: { p: [2.8, 3.4, 2], f: [-.1, .25, 1], r: [.9, .4, .1], c: .15, i: .1 }, q: [.09, .04, .08], brow: [.18, .24], m: { smile: .65 } }], [3, { L: { p: [2.7, 3.2, 2], f: [-.2, .2, 1], r: [.9, .4, .1], c: .2, i: .15 }, q: [.06, .02, .06], brow: [.14, .22], m: { smile: .5 } }]] },
  surprise: { dur: 3.4, keys: [[0, {}], [.22, { b: [0, -.2, 0], s: .95 }], [.42, { up: .35, s: 1.05, L: { p: [2.95, 4.3, 1.9], f: [-.5, .8, .2], r: [-.5, -.2, .8], c: .15, i: .1 }, R: { p: [-3.4, 4.6, 1.2], r: [-.7, .7, .1] }, m: { wow: 1, wideEyes: 1 }, brow: [.34, 0] }], [.65, { up: 0, L: { p: [2.95, 4.2, 1.9], f: [-.5, .8, .2], r: [-.5, -.2, .8], c: .15, i: .1 }, R: { p: [-3.4, 4.4, 1.2], r: [-.7, .7, .1] }, m: { wow: 1, wideEyes: 1 }, brow: [.3, 0] }], [1.5, { L: { p: [2.95, 4.2, 1.9], f: [-.5, .8, .2], r: [-.5, -.2, .8], c: .15, i: .1 }, R: { p: [-3.2, 3.6, .8], r: [-.6, .7, -.4] }, m: { wow: .7, wideEyes: .8 }, brow: [.26, 0] }], [2.1, { R: { p: [-3.0, 2.9, -1.2], f: [.7, 0, -.7], r: [.3, .9, -.2] }, m: { smile: 1 }, brow: [.15, 0], hide: 0 }], [2.4, { R: { p: [-2.9, 2.8, -1.3], f: [.7, 0, -.7], r: [.3, .9, -.2] }, m: { smile: 1 }, brow: [.1, 0], hide: 1 }], [3.4, { hide: 1, m: { smile: .9 } }]] },
  wake: { dur: 2.4, ev: [[.7, 'glass'], [.98, 'glass'], [1.26, 'glass']], keys: [[0, {}], [.45, kn(.3)], [.7, kn(1)], [.84, kn(.55)], [.98, kn(1)], [1.12, kn(.55)], [1.26, kn(1)], [1.6, kn(.4)], [2.4, { brow: [.12, 0], m: { smile: .3 } }]] },
  bye: { dur: 2.8, keys: [[0, {}], [.5, { q: [.22, 0, 0], b: [0, -.12, 0], m: { smile: .9 }, L: { p: [1.7, 3.0, 2.1], f: [-.8, .1, .5], r: [.1, .9, .3], c: .15, i: .1 } }], [1, { q: [0, 0, -.04], L: { p: [3.4, 5.2, 1], f: [.35, 1, .1], r: [-1, .3, 0], c: .05, i: .05 }, m: { smile: 1, happyEyes: .6 } }], [1.4, { L: { p: [3.3, 5.2, 1], f: [-.3, 1, .1], r: [-1, -.2, 0], c: .05, i: .05 }, m: { smile: 1, happyEyes: .6 } }], [1.8, { L: { p: [3.4, 5.2, 1], f: [.35, 1, .1], r: [-1, .3, 0], c: .05, i: .05 }, m: { smile: 1, happyEyes: .6 } }], [2.8, { m: { smile: .8 } }]] },
};
function cl(d: number): Part { return { R: { p: [-1.75 - d, 3.35, 2.15], f: [.75, .2, .6], r: [-.35, .9, .1], c: .9, i: .9 }, L: { p: [1.5 + d * 1.2, 3.35, 2.2], f: [-.7, .3, .6], r: [.25, .95, 0], c: .08, i: .05 }, q: [.03, 0, d * .06], m: { laugh: .55, happyEyes: .8 }, brow: [.15, 0] }; }
function tp(k: number): Part { return { R: { p: [-1.9, 3.15 + k * .55, 1.95], f: [.5, -.1, .85], r: [.93, .02 + k * .75, .34], c: .95, i: .95 }, L: { p: [2.05, 2.85, 2.05], f: [-.55, 0, .8], r: [.8, .15, .55], c: .3, i: .25 }, q: [.03, -.03, .05], brow: [.08, -.1], m: { mehEyes: .8, frown: .45 } }; }
function wg(k: number): Part { return { L: { p: [2.95 + k * .25, 4.35, 1.8], f: [k, .92, .25], r: [-.95, k * .8, .1], c: .95, i: 0 }, q: [.05, 0, k * -.06], brow: [-.03, -.22], m: { frown: .7, mehEyes: .35 } }; }
function ht(k: number): Part { return { R: { p: [-3.0, 1.95 + k * .75, 1.55], f: [.45, -.25, .85], r: [-.42, -.47 + k * .42, .78], c: .97, i: .97 }, L: { p: [3.2, 2.6, .5], f: [-.2, -.6, .7], c: .98, i: .98 }, q: [.24 - k * .05, .08, .05], b: [0, -.18, .1], s: .97, m: { angry: 1, angryEyes: 1 }, brow: [-.1, -.42] }; }
function gl(k: number): Part { return { R: { p: [-1.75, 4.3, 2.3 - (1 - k) * .8], f: [.7, .3, .5], r: [.12, .32 + (1 - k) * .8, 1], c: .97, i: .97 }, L: { p: [3.2, 2.7, .6], c: .95, i: .95 }, q: [.16 * k, .05, 0], b: [0, 0, .35 * k], m: { angry: 1, angryEyes: 1 }, brow: [-.1, -.42] }; }
function kn(k: number): Part { return { L: { p: [2.0, 4.6, 2.0 + k * .35], f: [-.3, .75, .55 + k * .2], r: [-.9, -.2, .3], c: .98, i: .8 }, q: [.05 + .12 * k, 0, .05], b: [0, 0, .5 * k], m: { wideEyes: .6, O: .4 }, brow: [.22, 0] }; }
function sc(k: number): Part { return { L: { p: [3.0, 4.2 + .3 * k, 1.8], f: [0, .8, .5 + .3 * k], r: [-.95, 0, .2], c: .95, i: 0 }, R: { p: [-3.3, 2.7, 1], r: [-.4, .85, .3] }, q: [.05 + .07 * k, .04, 0], brow: [-.09, -.38], m: { angry: .7, angryEyes: .85 } }; }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const l3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const full = (p: Part): Pose => ({ ...REST, ...p, m: p.m ?? REST.m, R: { ...REST.R, ...p.R }, L: { ...REST.L, ...p.L }, brow: p.brow ?? REST.brow } as Pose);
const mixH = (a: Hand, b: Hand, t: number): Hand => ({ p: l3(a.p, b.p, t), f: l3(a.f, b.f, t), r: l3(a.r, b.r, t), c: lerp(a.c, b.c, t), i: lerp(a.i, b.i, t) });
export function mix(a: Pose, b: Pose, t: number): Pose {
  const m: Record<string, number> = {}; for (const k of new Set([...Object.keys(a.m), ...Object.keys(b.m)])) m[k] = lerp(a.m[k] ?? 0, b.m[k] ?? 0, t);
  return { b: l3(a.b, b.b, t), q: l3(a.q, b.q, t), s: lerp(a.s, b.s, t), up: lerp(a.up, b.up, t), hide: t < .5 ? a.hide : b.hide, brow: [lerp(a.brow[0], b.brow[0], t), lerp(a.brow[1], b.brow[1], t)], R: mixH(a.R, b.R, t), L: mixH(a.L, b.L, t), m };
}
const ease = (t: number) => t * t * (3 - 2 * t);
export function sample(name: Action, t: number): Pose {
  const c = clips[name], k = c.keys; let u = c.loop ? t % c.dur : Math.min(t, c.dur), i = 0; while (i < k.length - 2 && u >= k[i + 1][0]) i++; const [t0, a] = k[i], [t1, b] = k[i + 1]; u = Math.min(1, Math.max(0, (u - t0) / (t1 - t0)));
  const hit = c.ev?.some(([e]) => Math.abs(e - t1) < .01); return mix(full(a), full(b), hit ? u * u * u : ease(u));
}
export const clipInfo = (a: Action) => ({ dur: clips[a].dur, loop: !!clips[a].loop });
export const ACTIONS = Object.keys(clips) as Action[];
const VIS: Record<string, string> = { а: 'A', ә: 'A', я: 'A', о: 'O', ө: 'O', ё: 'O', у: 'U', ұ: 'U', ү: 'U', ю: 'U', е: 'E', э: 'E', і: 'E', и: 'E', ы: 'E', й: 'E', м: 'M', б: 'M', п: 'M', в: 'F', ф: 'F' };
const v3 = (a: V3) => new THREE.Vector3(...a);
const basis = (f: THREE.Vector3, r: THREE.Vector3) => { const x = f.clone().normalize(), y = new THREE.Vector3().crossVectors(x, r).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };

export class Azu {
  turn = new Turnable('azu'); rig = new THREE.Group(); action: Action = 'idle'; look: THREE.Vector3 | null = null; pointAt: (() => THREE.Vector3 | null) | null = null; onImpact: (k: Impact) => void = () => { }; props: THREE.Object3D | null = null; ready = false; mood: Record<string, number> = {};
  private bones = new Map<string, THREE.Bone>(); private rest = new Map<string, { p: THREE.Vector3; q: THREE.Quaternion; l: THREE.Quaternion; pos: THREE.Vector3 }>(); private morph: { mesh: THREE.Mesh; d: Record<string, number> }[] = [];
  private t = 0; private cur: Pose = full({}); private from: Pose = full({}); private fade = 1; private fired = 0; private next: Action = 'idle'; private done: (() => void) | null = null;
  private blinkT = 2; private blinkV = 0; private text = ''; private say0 = -1; private rate = 13; private sync: Spoken | null = null; private vis: Record<string, number> = {}; private bend = { x: 0, v: 0 }; private tas = { x: 0, vx: 0, z: 0, vz: 0, lx: 0, lz: 0 }; private quake = 0; private gaze = new THREE.Vector2(); private saccade = new THREE.Vector2(); private sacT = 1; private clock = 0; private seg = { ru: 1.22, fo: 1.12 }; private home: { o: THREE.Object3D; p: THREE.Vector3; r: THREE.Euler; k: number }[] = [];

  viewer: Viewer;
  constructor(viewer: Viewer) { this.viewer = viewer; }
  async load(progress: (p: number) => void) {
    let a = 0, b = 0; const [g, pr] = await Promise.all([Viewer.gltf('models/azu.glb', (p) => { a = p; progress(a * .8 + b * .2); }, 4225732), Viewer.gltf('models/props.glb', (p) => { b = p; progress(a * .8 + b * .2); }, 1099772)]);
    if (this.viewer.dead) { disposeTree(g.scene); disposeTree(pr.scene); return; }
    const s = g.scene; s.updateMatrixWorld(true); s.traverse((o) => { if ((o as THREE.Bone).isBone) { this.bones.set(o.name, o as THREE.Bone); this.rest.set(o.name, { p: o.getWorldPosition(new THREE.Vector3()), q: o.getWorldQuaternion(new THREE.Quaternion()), l: o.quaternion.clone(), pos: o.position.clone() }); } });
    this.seg = { ru: this.dist('upperL', 'foreL'), fo: this.dist('foreL', 'handL') };
    const fix = (o: THREE.Object3D) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const old = m.material as THREE.MeshStandardMaterial, n = `${m.name} ${m.parent?.name ?? ''} ${old.name}`, mat = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(mat, old); m.material = mat; mat.aoMapIntensity = .85; for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 4;
      if (/cornea/.test(n)) { glassy(mat, .02); m.castShadow = false; m.renderOrder = 500; } else if (/lenses/.test(n)) { glassy(mat, .045); mat.envMapIntensity = .8; m.castShadow = false; m.renderOrder = 510; }
      else if (/body/.test(n)) Object.assign(mat, { ior: 1.6, clearcoat: .35, clearcoatRoughness: .15 }); else if (/hat|bow|band|book/.test(n)) { mat.sheen = .5; mat.sheenRoughness = .6; mat.sheenColor.copy(new THREE.Color(0x8fa0c8)); } else if (/tongue/.test(n)) mat.clearcoat = .8; else if (/shoe/.test(n)) { mat.clearcoat = .25; mat.clearcoatRoughness = .35; } else if (/pencil/.test(n)) mat.clearcoat = .4;
      if (/brow|stitch|lace|tongue|eye[LR]|hat_button|tassel_top/.test(n)) m.castShadow = false;
      if (m.morphTargetDictionary) this.morph.push({ mesh: m, d: m.morphTargetDictionary });
    };
    s.traverse(fix); pr.scene.traverse(fix); this.rig.add(s); this.rig.position.y = -.3 - 4; this.turn.pivot.add(this.rig); this.props = pr.scene; this.ready = true;
    pr.scene.children.forEach((o, i) => { if (!/desk|stand/.test(o.name)) this.home.push({ o, p: o.position.clone(), r: o.rotation.clone(), k: i }); }); this.apply(this.cur, 0);
  }
  private dist(a: string, b: string) { return this.rest.get(a)!.p.distanceTo(this.rest.get(b)!.p); }
  /** Қимылды бастау: алдыңғысынан 0,28 с ішінде жұмсақ ауысады. */
  play(a: Action, then: Action = 'idle', done?: () => void) {
    if (calm() && !clips[a].loop) { this.fireAll(a); } this.from = this.cur; this.fade = 0; this.action = a; this.t = 0; this.fired = 0; this.next = then; this.done = done ?? null; this.viewer.invalidate();
  }
  private fireAll(a: Action) { const e = clips[a].ev?.[0]; if (e) this.onImpact(e[1]); }
  speak(text: string, seconds?: number) { this.text = text.toLowerCase(); this.say0 = this.clock; this.rate = seconds ? text.length / seconds : 13; this.sync = null; }
  /** Дауыс файлымен бірге: ауыз ашылуы дыбыс деңгейіне сай. */
  voice(p: Spoken) { this.speak(p.text, p.seconds); this.sync = p; }
  hush() { this.say0 = -1; }
  get speaking() { return this.say0 >= 0; }

  update(dt: number) {
    if (!this.ready) return; const quiet = calm(); this.clock += dt; this.t += dt; const c = clips[this.action];
    if (!quiet) while (c.ev && this.fired < c.ev.length && this.t >= c.ev[this.fired][0]) { const k = c.ev[this.fired++][1]; this.onImpact(k); if (k === 'table' || k === 'glass') this.bend.v += k === 'table' ? 16 : 11; if (k === 'tap') this.bend.v += 5; if (k === 'table' || k === 'land') this.quake = k === 'table' ? 1 : .55; }
    if (!c.loop && this.t >= c.dur) { const d = this.done; this.done = null; this.play(this.next); d?.(); }
    this.fade = Math.min(1, this.fade + dt / .28); let p = sample(this.action, quiet ? (clips[this.action].loop ? 0 : clips[this.action].dur) : this.t); if (this.action === 'model') p = this.aimRuler(p); if (this.fade < 1) p = mix(this.from, p, ease(this.fade)); this.cur = p; this.apply(p, dt);
  }
  private aimRuler(p: Pose): Pose {
    const w = this.pointAt?.(); if (!w) return p; const T = this.rig.worldToLocal(w.clone()), h = T.clone().add(new THREE.Vector3(.85, -.42 + .02 * Math.sin(this.t * 3), .36).normalize().multiplyScalar(3.95)); h.x = Math.min(h.x, -1.7); h.y = THREE.MathUtils.clamp(h.y, 2.2, 3.7); const r = T.sub(h).normalize(); return { ...p, R: { p: h.toArray() as V3, f: [.6, -.25, .7], r: r.toArray() as V3, c: .96, i: .9 } };
  }
  private world(n: string, q: THREE.Quaternion, pq: THREE.Quaternion) { this.bones.get(n)!.quaternion.copy(pq.clone().invert().multiply(q)); }

  private apply(p: Pose, dt: number) {
    const B = this.bones, R = this.rest, t = this.clock, br = calm() ? 0 : Math.sin(t * 1.9);
    const root = B.get('root')!, body = B.get('body')!; root.position.copy(R.get('root')!.pos); root.position.y += p.up;
    const bq = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.q[0], p.q[1], p.q[2])), rb = R.get('body')!, hip = rb.p.clone().add(v3(p.b)).add(new THREE.Vector3(0, p.up + br * .022, 0)), sc = new THREE.Vector3(1 / Math.sqrt(p.s), p.s * (1 + br * .004), 1 / Math.sqrt(p.s));
    const rootW = new THREE.Vector3().copy(R.get('root')!.p).add(new THREE.Vector3(0, p.up, 0)), rq = R.get('root')!.q; body.position.copy(hip.clone().sub(rootW).applyQuaternion(rq.clone().invert())); const bw = bq.clone().multiply(rb.q); body.quaternion.copy(rq.clone().invert().multiply(bw)); body.scale.copy(new THREE.Vector3(sc.x, sc.y, sc.z)); if (Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(rb.q).y) < .5) body.scale.set(sc.x, sc.z, sc.y);
    const at = (n: string) => R.get(n)!.p.clone().sub(rb.p).multiply(sc).applyQuaternion(bq).add(hip);
    // аяқ: жамбастан тобыққа дейін созылып, бәтеңке жерде қалады
    for (const s of ['L', 'R']) { const r = R.get('leg' + s)!, h = at('leg' + s), foot = R.get('foot' + s)!.p.clone().add(new THREE.Vector3(0, p.up, 0)), end = foot.clone().add(new THREE.Vector3(0, .2, 0)), r0 = R.get('foot' + s)!.p.clone().add(new THREE.Vector3(0, .2, 0)).sub(r.p), d = end.sub(h), q = new THREE.Quaternion().setFromUnitVectors(r0.clone().normalize(), d.clone().normalize()).multiply(r.q); this.world('leg' + s, q, bw); B.get('leg' + s)!.scale.set(1, d.length() / r0.length(), 1); }
    const up = this.arm('R', p.R, at('upperR'), bw, bq); this.arm('L', p.L, at('upperL'), bw, bq);
    // сызғыш: серіппедей тербеліп иіледі
    this.bend.v += (-this.bend.x * 420 - this.bend.v * 9) * dt; this.bend.x = THREE.MathUtils.clamp(this.bend.x + this.bend.v * dt, -.3, .3); for (const n of ['ruler1', 'ruler2']) B.get(n)!.quaternion.copy(R.get(n)!.l).multiply(new THREE.Quaternion().setFromAxisAngle(this.axisX(n), this.bend.x * (n === 'ruler2' ? 1.3 : 1))); B.get('ruler0')!.scale.setScalar(p.hide ? .001 : 1); void up;
    this.face(p, dt, bw, at); this.sway(p, dt);
  }
  /** Сүйектің өз осіндегі сызғыш ені (x) бағыты. */
  private axisX(n: string) { return new THREE.Vector3(1, 0, 0).applyQuaternion(this.rest.get(n)!.q.clone().invert()); }
  private arm(s: 'L' | 'R', h: Hand, S: THREE.Vector3, bodyW: THREE.Quaternion, bq: THREE.Quaternion) {
    const sg = s === 'L' ? 1 : -1, R = this.rest, T = v3(h.p), { ru, fo } = this.seg, d = T.clone().sub(S); let L = d.length(); const st = Math.max(1, L / ((ru + fo) * .995)); d.divideScalar(L); const a = ru * st, b = fo * st; L = Math.max(L, Math.abs(a - b) + .15);
    const x = (a * a - b * b + L * L) / (2 * L), y = Math.sqrt(Math.max(0, a * a - x * x)), pole = new THREE.Vector3(sg * .9, -.75, -.55); pole.addScaledVector(d, -pole.dot(d)).normalize(); const E = S.clone().addScaledVector(d, x).addScaledVector(pole, y), W = S.clone().addScaledVector(d, L);
    const rest = new THREE.Vector3(sg, 0, 0), nR = new THREE.Vector3(0, 0, 1), r0 = basis(rest, nR).invert(), n = new THREE.Vector3().crossVectors(d, pole).multiplyScalar(sg).normalize();
    const uq = basis(E.clone().sub(S), n).multiply(r0), fq = basis(W.clone().sub(E), n).multiply(r0), hq = basis(v3(h.f), v3(h.r)).multiply(basis(rest, nR).invert()); // саусақ пен бас бармақ бағыты
    const rr = v3(h.r).normalize(), ff = v3(h.f); ff.addScaledVector(rr, -ff.dot(rr)).normalize(); hq.copy(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ff, new THREE.Vector3().crossVectors(rr, ff), rr)).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rest, new THREE.Vector3().crossVectors(nR, rest), nR)).invert()));
    const U = R.get('upper' + s)!.q, F = R.get('fore' + s)!.q, H = R.get('hand' + s)!.q, uw = uq.multiply(U), fw = fq.multiply(F), hw = hq.multiply(H); void bq;
    this.world('upper' + s, uw, bodyW); this.world('fore' + s, fw, uw); this.world('hand' + s, hw, fw); const ub = this.bones.get('upper' + s)!, bs = this.bones.get('body')!.scale; ub.scale.set(1 / bs.x, st / bs.y, 1 / bs.z); this.bones.get('fore' + s)!.scale.set(1, 1, 1);
    const ax = new THREE.Vector3(0, 0, -sg); for (let k = 0; k < 4; k++) { const c = k === 0 ? h.i : h.c, w = [1, 1.02, 1.05, 1.08][k]; this.curl(`f${k}a${s}`, 'hand' + s, ax, c * 1.45 * w + .08); this.curl(`f${k}b${s}`, `f${k}a${s}`, ax, c * 1.6 + .12); }
    this.curl('t0' + s, 'hand' + s, new THREE.Vector3(1, 0, 0), h.c * .75); this.curl('t1' + s, 't0' + s, new THREE.Vector3(1, 0, -sg * .6).normalize(), h.c * .8); return E;
  }
  private curl(n: string, par: string, axis: THREE.Vector3, a: number) { const r = this.rest.get(n)!, q = new THREE.Quaternion().setFromAxisAngle(axis, a).multiply(r.q); this.bones.get(n)!.quaternion.copy(this.rest.get(par)!.q.clone().invert().multiply(q)); }
  private face(p: Pose, dt: number, bodyW: THREE.Quaternion, at: (n: string) => THREE.Vector3) {
    const quiet = calm(), w: Record<string, number> = { ...p.m }; this.blinkT -= dt; if (this.blinkT < 0 && !quiet) { this.blinkV = 1; this.blinkT = 1.8 + Math.random() * 3.4; if (Math.random() < .18) this.blinkT = .28; } this.blinkV = Math.max(0, this.blinkV - dt / .17); const bl = Math.sin(Math.PI * Math.min(1, this.blinkV)) ** .7;
    for (const k of ['happyEyes', 'angryEyes', 'wideEyes', 'mehEyes', 'sadEyes']) if (w[k]) w[k] *= 1 - bl; w.blink = Math.max(w.blink ?? 0, bl * (1 - (w.happyEyes ?? 0) * .8));
    const tgt: Record<string, number> = {}; if (this.say0 >= 0) { const sy = this.sync, at = sy ? sy.time() : this.clock - this.say0, i = sy?.at ? Math.floor(sy.at(at)) : Math.floor(at * this.rate), loud = sy ? Math.min(1, +(sy.level[Math.floor(at * 1000 / FRAME)] ?? 0) / 5) : 1; if (i >= this.text.length) this.say0 = -1; else { const ch = this.text[i], v = VIS[ch]; if (v) tgt[v] = v === 'M' ? 1 : .8; else if (/[а-яәғқңһ]/.test(ch)) tgt.E = .35; if (loud < 1) for (const k in tgt) tgt[k] *= k === 'M' ? 1 : loud; } }
    let talk = 0; for (const v of ['A', 'O', 'U', 'E', 'M', 'F']) { this.vis[v] = lerp(this.vis[v] ?? 0, quiet ? 0 : tgt[v] ?? 0, 1 - Math.exp(-dt * 24)); talk += this.vis[v]; } talk = Math.min(1, talk); for (const k of ['smile', 'laugh', 'frown', 'angry', 'wow']) if (w[k]) w[k] *= 1 - talk * .7; Object.assign(w, Object.fromEntries(Object.entries(this.vis).map(([k, v]) => [k, Math.max(v, w[k] ?? 0)])));
    for (const { mesh, d } of this.morph) for (const k in d) mesh.morphTargetInfluences![d[k]] = w[k] ?? 0;
    const open = (w.laugh ?? 0) * .30 + (w.A ?? 0) * .28 + (w.wow ?? 0) * .2 + (w.O ?? 0) * .15 + (w.angry ?? 0) * .1, jaw = this.bones.get('jaw')!; jaw.position.copy(this.rest.get('jaw')!.pos); jaw.position.add(new THREE.Vector3(0, .22 - open * .75, 0).applyQuaternion(this.rest.get('body')!.q.clone().invert()));
    // көз: нысанаға қарайды, арасында ұсақ секіріс бар
    this.sacT -= dt; if (this.sacT < 0 && !quiet) { this.sacT = .6 + Math.random() * 2.2; this.saccade.set((Math.random() - .5) * .09, (Math.random() - .5) * .06); }
    const head = at('eyeL').add(at('eyeR')).multiplyScalar(.5), tw = (this.look ? this.rig.worldToLocal(this.look.clone()) : new THREE.Vector3(-3, 5.2, 34)).sub(head).applyQuaternion(bodyW.clone().multiply(this.rest.get('body')!.q.clone().invert()).invert()), yaw = Math.atan2(tw.x, Math.max(.2, tw.z)), pit = Math.atan2(-tw.y, Math.hypot(tw.x, tw.z)); this.gaze.x = lerp(this.gaze.x, THREE.MathUtils.clamp(yaw, -.55, .55), 1 - Math.exp(-dt * 14)); this.gaze.y = lerp(this.gaze.y, THREE.MathUtils.clamp(pit, -.42, .42), 1 - Math.exp(-dt * 14)); if (dt === 0) this.gaze.set(0, 0);
    const eq = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.gaze.y + this.saccade.y, this.gaze.x + this.saccade.x, 0, 'YXZ')), pb = this.rest.get('body')!.q;
    for (const s of ['L', 'R']) { const r = this.rest.get('eye' + s)!; this.bones.get('eye' + s)!.quaternion.copy(pb.clone().invert().multiply(eq).multiply(r.q)); const b = this.bones.get('brow' + s)!, rb = this.rest.get('brow' + s)!, sg = s === 'L' ? 1 : -1; b.position.copy(rb.pos).add(new THREE.Vector3(-sg * Math.max(0, -p.brow[1]) * .12, p.brow[0] + (this.speaking && !quiet ? .035 * Math.sin(this.clock * 5) : 0), .02).applyQuaternion(pb.clone().invert())); b.quaternion.copy(pb.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -sg * p.brow[1])).multiply(rb.q)); }
  }
  /** Шашақ пен қалпақтың кідіріп ілесуі, үстелдегі заттардың дірілі. */
  private sway(p: Pose, dt: number) {
    if (dt > 0) { const x = p.q[2] * -4 + p.q[1] * 1.6 + p.b[0], z = p.q[0] * 3 + p.up * .7 + p.b[1], ax = (x - this.tas.lx) / dt, az = (z - this.tas.lz) / dt; this.tas.lx = x; this.tas.lz = z; this.tas.vx += (-this.tas.x * 46 - this.tas.vx * 2.6 - THREE.MathUtils.clamp(ax, -9, 9) * 1.4) * dt; this.tas.vz += (-this.tas.z * 46 - this.tas.vz * 2.6 - THREE.MathUtils.clamp(az, -9, 9) * 1.2) * dt; this.tas.x = THREE.MathUtils.clamp(this.tas.x + this.tas.vx * dt, -.8, .8); this.tas.z = THREE.MathUtils.clamp(this.tas.z + this.tas.vz * dt, -.5, .7); }
    const pb = this.rest.get('hat')!.q, inv = new THREE.Quaternion().setFromEuler(new THREE.Euler(-p.q[0], 0, -p.q[2])); for (const [n, par, k] of [['tassel1', 'hat', 1], ['tassel2', 'tassel1', .7]] as const) { const r = this.rest.get(n)!, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.tas.z * k, 0, this.tas.x * k)); if (n === 'tassel1') q.multiply(inv); this.bones.get(n)!.quaternion.copy((n === 'tassel1' ? pb : this.rest.get(par)!.q).clone().invert().multiply(q).multiply(r.q)); }
    const h = this.rest.get('hat')!; this.bones.get('hat')!.quaternion.copy(h.l); this.bones.get('hat')!.position.copy(h.pos).add(new THREE.Vector3(0, Math.max(0, this.quake) * .06 * Math.abs(Math.sin(this.clock * 24)), 0).applyQuaternion(this.rest.get('body')!.q.clone().invert()));
    this.quake = Math.max(0, this.quake - dt * 1.9); const e = this.quake * this.quake; for (const { o, p: q, r, k } of this.home) { o.position.set(q.x, q.y + e * .09 * Math.abs(Math.sin(this.clock * 31 + k)), q.z); o.rotation.set(r.x + e * .012 * Math.sin(this.clock * 44 + k), r.y, r.z + e * .014 * Math.sin(this.clock * 39 + k * 2)); }
  }
}
