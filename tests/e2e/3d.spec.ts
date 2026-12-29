import { lessons } from '../../src/lib/lesson.ts';
import { rings } from '../../src/lib/burs.ts';
import { SAY } from '../../src/lib/tutor.ts';
import { voiceKey } from '../../src/lib/voice.ts';
import { expect, test as base, type Page } from '@playwright/test';

type V3 = [number, number, number];
interface Hook { v: { look: (t: unknown, d: V3, u: V3, now: boolean) => void; zoom: number; zoomTo: number; frames: number; renderer: { render: (a: unknown, b: unknown) => void; getContext: () => WebGL2RenderingContext; info: { memory: { geometries: number; textures: number } } }; scene: { updateMatrixWorld: () => void }; camera: unknown }; t: { q: { x: number; y: number; z: number; w: number }; pivot: { quaternion: { copy: (q: unknown) => void } } }; m: { clipOn: boolean; parts: Map<string, { mode: string }> } }
interface StageHook { azu: { action: string; speaking: boolean; ready: boolean }; v: { renderer: { info: { memory: { geometries: number; textures: number } } } } }
declare global { interface Window { __v3d: Hook; __stage: StageHook } }
const STEPS = lessons[0].steps;
const test = base.extend<{ page: Page }>({
  page: async ({ page }, run) => {
    const bad: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) bad.push(m.text()); }); page.on('pageerror', (e) => bad.push(e.message));
    await run(page); expect(bad).toEqual([]);
  },
});
const open = async (p: Page, hash: string) => { await p.goto(`http://127.0.0.1:4173/#/${hash}`); await expect(p.locator('.v3-load')).toHaveCount(0, { timeout: 60_000 }); await p.waitForFunction(() => window.__v3d ?? window.__stage?.azu.ready, null, { timeout: 60_000 }); };
const noScroll = async (p: Page) => expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const DIRS: V3[] = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) DIRS.push([x, y, z]);

for (const id of ['molar', 'handpiece']) test(`${id}: 26 бағыттан бос кадр, қара бет, жоғалған бөлік жоқ`, async ({ page }) => {
  await open(page, `atlas/3d/${id}`);
  const r = await page.evaluate((dirs) => {
    const { v, t } = window.__v3d, gl = v.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4);
    return dirs.map((d) => { const up: V3 = Math.abs(d[1]) === 1 && !d[0] && !d[2] ? [0, 0, 1] : [0, 1, 0]; v.look(t, d, up, true); t.pivot.quaternion.copy(t.q); v.scene.updateMatrixWorld(); v.renderer.render(v.scene, v.camera); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); let full = 0, black = 0, edge = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i + 3] > 128) { full++; if (buf[i] + buf[i + 1] + buf[i + 2] < 24) black++; const px = (i / 4) % W, py = Math.floor(i / 4 / W); if (px < 1 || py < 1 || px > W - 2 || py > H - 2) edge++; } return { d: d.join(), full: full / (W * H), black: black / Math.max(1, full), edge }; });
  }, DIRS);
  for (const x of r) { expect(x.full, `${x.d} бос`).toBeGreaterThan(id === 'molar' ? .05 : .004); expect(x.black, `${x.d} қара`).toBeLessThan(.06); expect(x.edge, `${x.d} кадрдан шықты`).toBe(0); }
});

test('басқару: сүйреу, доңғалақ, пернетақта, көрініс, кесу, қабат, «Атын тап», бастапқы қалып', async ({ page }) => {
  await open(page, 'atlas/3d/molar'); await noScroll(page); const cv = page.locator('.v3-stage canvas'), b = (await cv.boundingBox())!, cx = b.x + b.width / 2, cy = b.y + b.height / 2, q = () => page.evaluate(() => { const { x, y, z, w } = window.__v3d.t.q; return [x, y, z, w]; });
  const q0 = await q(); for (let k = 0; k < 6; k++) { await page.mouse.move(cx, cy - 120); await page.mouse.down(); await page.mouse.move(cx, cy + 120, { steps: 6 }); await page.mouse.up(); } const q1 = await q(); expect(q1).not.toEqual(q0); expect(Math.hypot(...q1)).toBeCloseTo(1, 4);
  await cv.focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('+'); await expect.poll(() => page.evaluate(() => window.__v3d.v.zoom)).toBeGreaterThan(1.15); await page.getByRole('button', { name: 'Бастапқы қалып' }).click(); await expect.poll(() => page.evaluate(() => window.__v3d.v.zoom)).toBeCloseTo(1, 1);
  await page.getByRole('button', { name: 'Көрініс' }).click(); for (const n of ['Вестибулярлы', 'Тілдік', 'Медиальды', 'Дистальды', 'Шайнау беті', 'Апикальды']) await page.getByRole('button', { name: n, exact: true }).click();
  await page.getByRole('button', { name: 'Кесу' }).click(); await page.getByRole('button', { name: 'Ұзына бойы' }).click(); expect(await page.evaluate(() => window.__v3d.m.clipOn)).toBe(true); await page.getByLabel('Қима орны').fill('0.4'); await page.getByRole('button', { name: 'Бүтін' }).click(); expect(await page.evaluate(() => window.__v3d.m.clipOn)).toBe(false);
  await page.getByRole('button', { name: 'Қабаттар' }).click(); await page.locator('.v3-parts li').first().getByRole('button').first().click(); await page.locator('.v3-parts li').first().getByRole('button').first().click(); expect(await page.evaluate(() => window.__v3d.m.parts.get('enamel')!.mode)).toBe('hide'); await page.getByLabel('Бөлшектеу').fill('0.8'); await page.getByRole('button', { name: 'Кариес', exact: true }).click(); expect(await page.evaluate(() => window.__v3d.m.parts.get('caries')!.mode)).toBe('show'); await page.getByRole('button', { name: 'Сау тіс' }).click(); await page.getByRole('button', { name: 'Бастапқы қалып' }).click();
  await page.getByRole('button', { name: 'Атын тап' }).click(); await expect(page.getByText('осыны модельден түртіңіз')).toBeVisible(); await expect(page.locator('.v3-label')).toHaveCount(0); await page.waitForTimeout(900); await cv.scrollIntoViewIfNeeded(); const b2 = (await cv.boundingBox())!; /* панель ашылғанда бет жылжиды */ await page.mouse.click(b2.x + b2.width / 2, b2.y + b2.height * .42); await expect(page.locator('.v3-panel .good, .v3-panel .bad')).toHaveCount(1); await noScroll(page);
});

test('екі саусақ: үлкейту, бұрау; қос түрту', async ({ page }) => {
  await open(page, 'atlas/3d/molar'); const r = await page.evaluate(async () => {
    const c = document.querySelector<HTMLCanvasElement>('.v3-stage canvas')!, b = c.getBoundingClientRect(), X = b.left + b.width / 2, Y = b.top + b.height / 2, ev = (t: string, id: number, x: number, y: number) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, buttons: 1, pointerType: 'touch', bubbles: true })), wait = (n: number) => new Promise((f) => setTimeout(f, n)), v = window.__v3d.v;
    ev('pointerdown', 1, X - 40, Y); ev('pointerdown', 2, X + 40, Y); for (let i = 1; i <= 10; i++) { ev('pointermove', 1, X - 40 - i * 6, Y - i * 3); ev('pointermove', 2, X + 40 + i * 6, Y + i * 3); } ev('pointerup', 1, 0, 0); ev('pointerup', 2, 0, 0); const pinch = v.zoomTo; for (let i = 0; i < 40; i++) c.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, ctrlKey: true, clientX: X, clientY: Y, cancelable: true })); const max = v.zoomTo; await wait(400); for (let i = 0; i < 2; i++) { ev('pointerdown', 3, X, Y); ev('pointerup', 3, X, Y); } return { pinch, max, tap: v.zoomTo };
  }); expect(r.pinch).toBeGreaterThan(1.8); expect(r.max).toBe(8); expect(r.tap).toBe(1);
});

test('қозғалыс болмаса, рендер тоқтайды', async ({ page }) => { await open(page, 'atlas/3d/molar'); await page.waitForTimeout(2500); const a = await page.evaluate(() => window.__v3d.v.frames); await page.waitForTimeout(1200); expect(await page.evaluate(() => window.__v3d.v.frames) - a).toBeLessThanOrEqual(1); });

test('жады: модельдерді 20 рет ашып-жапқанда өспейді', async ({ page }) => {
  test.setTimeout(240_000); const mem: string[] = []; for (let i = 0; i < 20; i++) { await open(page, `atlas/3d/${i % 2 ? 'handpiece' : 'molar'}`); await page.waitForFunction(() => window.__v3d); mem.push(await page.evaluate(() => JSON.stringify(window.__v3d.v.renderer.info.memory))); await page.evaluate(() => { location.hash = '#/atlas'; delete (window as Partial<Window>).__v3d; }); await expect(page.locator('.models')).toBeVisible(); }
  expect(new Set(mem.filter((_, i) => i > 3 && i % 2 === 0)).size).toBe(1); expect(new Set(mem.filter((_, i) => i > 3 && i % 2 === 1)).size).toBe(1);
});

test('сабақ: үш қате, дұрыс жауап, үнсіздік – әрқайсысының өз қимылы бар', async ({ page }) => {
  test.setTimeout(75_000); await page.addInitScript(([a, b]) => { localStorage.setItem('azu-sound', '0'); localStorage.setItem('jad-seen', JSON.stringify({ n: 1, at: Object.fromEntries([...a, ...b].map((k) => [k, 1])) })); }, [0, 1].map((k) => STEPS[k].asks.slice(1).map((x) => `t-${voiceKey(x.q)}`))); await page.clock.install(); await open(page, 'tutor/klass1'); await page.evaluate(() => { (window.__stage.v.renderer as unknown as { render: () => void }).render = () => { }; }); /* мінез логикасы тексеріледі, сурет керек емес */ await noScroll(page); const act = () => page.evaluate(() => window.__stage.azu.action), step = () => page.clock.runFor(700);
  await page.getByRole('button', { name: 'Бастау' }).click(); await expect(page.locator('.board h2')).toHaveText('1-класс деген не?'); expect(await act()).toBe('board'); await page.getByRole('button', { name: 'Түсінбедім' }).click(); expect(await act()).toBe('soften'); await page.getByRole('button', { name: 'Түсінбедім' }).click(); expect(await act()).toBe('turn');
  // модельдегі сұрақ: шеткері жерді түрту – қате, фиссура – дұрыс
  await page.getByRole('button', { name: 'Түсіндім, сұра' }).click(); await expect(page.locator('.board')).not.toContainText('фиссура'); await step(); await step(); const cv = page.locator('.stage canvas'), b = (await cv.boundingBox())!;
  const pt = (id: string) => page.evaluate((l) => { const s = window.__stage as unknown as { model: { def: { labels: { id: string }[] } }; v: { labelWorld: (m: unknown, l: unknown) => { project: (c: unknown) => { x: number; y: number } }; camera: unknown } }; const p = s.v.labelWorld(s.model, s.model.def.labels.find((x) => x.id === l)).project(s.v.camera); return [p.x * .5 + .5, -p.y * .5 + .5]; }, id);
  const tap = async (id: string) => { const [x, y] = await pt(id); await page.mouse.click(b.x + x * b.width, b.y + y * b.height); }; await tap('groove'); expect(await act()).toBe('table'); await step(); await tap('fissure'); expect(['praise', 'clap']).toContain(await act()); await page.getByRole('button', { name: 'Келесі қадам' }).click();
  await page.getByRole('button', { name: 'Түсіндім, сұра' }).click(); const wrong = (n: number) => page.getByRole('button', { name: (STEPS[1].asks[0] as { options: string[] }).options[n], exact: true }).click(); await wrong(1); expect(await act()).toBe('table'); await wrong(2); expect(await act()).toBe('glass'); await expect(page.locator('.hint-box')).toBeVisible(); await wrong(3); expect(await act()).toBe('table'); for (let i = 0; i < 3; i++) await page.clock.fastForward(12_000); expect(['soften', 'model', 'scold', 'listen']).toContain(await act());
  await expect(page.getByRole('button', { name: 'Түсіндім, сұра' })).toBeVisible({ timeout: 30_000 }); await page.clock.fastForward(20_000); await page.clock.fastForward(46_000); await expect(page.locator('.bubble')).toHaveText(new RegExp(SAY.idle.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'))); await noScroll(page);
});

type SH = { model: { def: { labels: { id: string }[] } }; v: { labelWorld: (m: unknown, l: unknown) => { project: (c: unknown) => { x: number; y: number } }; camera: unknown } };
/** Экрандағы сұрақты мәтінінен тауып, дұрыс жауап береді. Сұрақтың мәтінін қайтарады. */
async function solve(page: Page, k: number, STEPS = lessons[0].steps): Promise<string> {
  await page.getByRole('button', { name: 'Түсіндім, сұра' }).click(); await expect(page.locator('.board small')).toHaveText(`${k + 1}-сұрақ`); const q = (await page.locator('.board h2').textContent())!, a = STEPS[k].asks.find((x) => x.q === q)!;
  if (a.kind === 'choice') await page.getByRole('button', { name: a.options[a.answer], exact: true }).click();
  else if (a.kind === 'ring') await page.getByRole('button', { name: `${rings.find((r) => r.id === a.label)!.name} сақиналы бор` }).click();
  else if (a.kind === 'order') for (const r of a.label === 'down' ? rings : [...rings].reverse()) await page.getByRole('button', { name: `${r.name} сақиналы бор` }).click();
  else { const at = () => page.evaluate((l) => { const s = window.__stage as unknown as SH, w = s.v.labelWorld(s.model, s.model.def.labels.find((x) => x.id === l)).project(s.v.camera); return [w.x * .5 + .5, -w.y * .5 + .5]; }, a.label); let p = await at(), still = 0; /* модель орнына келгенше */ for (let n = 0; n < 40 && still < 3; n++) { await page.waitForTimeout(250); const q2 = await at(); still = Math.hypot(q2[0] - p[0], q2[1] - p[1]) < .002 ? still + 1 : 0; p = q2; } const b = (await page.locator('.stage canvas').boundingBox())!; await page.mouse.click(b.x + p[0] * b.width, b.y + p[1] * b.height); }
  await page.getByRole('button', { name: k < 4 ? 'Келесі қадам' : 'Ауызша билет' }).click(); return q;
}
test('сабақ соңына дейін өтеді: билет, балл; қайта өткенде бәрі басқа сұрақ', async ({ page }) => {
  test.setTimeout(150_000); await open(page, 'tutor/klass1'); await page.evaluate(() => { const r = window.__stage.v.renderer as unknown as { render: () => void }; r.render = () => { }; }); await page.getByRole('button', { name: 'Бастау' }).click(); const rounds: string[][] = [];
  for (let r = 0; r < 3; r++) {
    const qs: string[] = []; for (let k = 0; k < 5; k++) qs.push(await solve(page, k)); qs.push((await page.locator('.board h2').textContent())!); rounds.push(qs);
    await page.getByRole('button', { name: 'Айтып болдым' }).click(); const k = page.locator('.verdicts button'); for (let i = 0; i < await k.count(); i++) await k.nth(i).click(); await page.getByRole('button', { name: 'Балды көру' }).click(); await expect(page.locator('.board h2')).toHaveText('100 балл'); await noScroll(page); if (r < 2) await page.getByRole('button', { name: 'Қайта өту' }).click();
  }
  expect(new Set(rounds.flat()).size).toBe(18);
});

test('бор сақиналары: кесте, борды түрту, барлық сұрақ, қате реті', async ({ page }) => {
  test.setTimeout(150_000); const B = lessons[1].steps; await open(page, 'tutor/bur'); await expect(page.locator('.rings li')).toHaveCount(6); await noScroll(page); await page.evaluate(() => { const r = window.__stage.v.renderer as unknown as { render: () => void }; r.render = () => { }; });
  await page.getByRole('button', { name: 'Бастау' }).click(); await page.getByRole('button', { name: 'Көк сақиналы бор' }).click(); await expect(page.locator('.board .cap')).toContainText('ISO 524, 107 мкм'); await expect(page.locator('.bubble')).toHaveText(rings[2].about); await expect(page.getByRole('button', { name: 'Түсіндім, сұра' })).toBeInViewport({ ratio: 1 }); const seen: string[] = [];
  for (let r = 0; r < 6; r++) {
    for (let k = 0; k < 5; k++) { seen.push(await solve(page, k, B)); } await page.getByRole('button', { name: 'Айтып болдым' }).click(); await page.getByRole('button', { name: 'Балды көру' }).click(); await expect(page.locator('.board h2')).toHaveText('60 балл'); await expect(page.locator('.rings li')).toHaveCount(6); await noScroll(page); if (r < 5) await page.getByRole('button', { name: 'Қайта өту' }).click();
  }
  expect(new Set(seen).size).toBe(B.flatMap((s) => s.asks).length);
});
test('бор ретін бұзса, басынан басталады', async ({ page }) => {
  const S2 = lessons[1].steps, keep = S2[1].asks[0].q; await page.addInitScript((ids) => { localStorage.setItem('azu-sound', '0'); localStorage.setItem('jad-seen', JSON.stringify({ n: 1, at: Object.fromEntries(ids.map((i) => [i, 1])) })); }, S2[1].asks.filter((a) => a.q !== keep).map((a) => `t-${voiceKey(a.q)}`));
  await open(page, 'tutor/bur'); await page.getByRole('button', { name: 'Бастау' }).click(); await solve(page, 0, S2); await page.getByRole('button', { name: 'Түсіндім, сұра' }).click(); const tap = (n: string) => page.getByRole('button', { name: `${n} сақиналы бор` }).click();
  await tap('Қара'); await tap('Жасыл'); await expect(page.locator('.tutor .note').last()).toContainText('2/6'); await tap('Ақ'); await expect(page.locator('.tutor .note').last()).toContainText('0/6'); await expect(page.locator('.bubble')).toContainText('Реті бұзылды'); for (const r of rings) await tap(r.name); await expect(page.getByRole('button', { name: 'Келесі қадам' })).toBeVisible();
});

test('дауыс: ұстаз дыбыспен сөйлейді, аузы қозғалады, өшіруге болады', async ({ page }) => {
  await page.addInitScript(() => { const P = window.Audio; (window as unknown as { __a: HTMLAudioElement[] }).__a = []; window.Audio = function (s?: string) { const a = new P(s); (window as unknown as { __a: HTMLAudioElement[] }).__a.push(a); return a; } as unknown as typeof Audio; });
  await open(page, 'tutor/klass1'); await page.evaluate(() => { (window.__stage.v.renderer as unknown as { render: () => void }).render = () => { }; }); await page.getByRole('button', { name: 'Бастау' }).click(); const st = () => page.evaluate(() => { const a = (window as unknown as { __a: HTMLAudioElement[] }).__a[0]; return { src: a.src, t: a.currentTime, p: a.paused, m: a.muted, err: a.error?.code ?? 0, sp: window.__stage.azu.speaking }; });
  await expect.poll(async () => (await st()).src).toContain(`voice/${voiceKey(STEPS[0].say[0])}.mp3`); await expect.poll(async () => { const s = await st(); return s.t > .2 && !s.p && s.sp && !s.err; }).toBe(true);
  await expect.poll(async () => (await st()).src, { timeout: 15_000 }).toContain(voiceKey(STEPS[0].say[1])); await expect(page.locator('.bubble')).toHaveText(STEPS[0].say[1]); await page.getByRole('button', { name: 'Қайта тыңдау' }).click(); await expect(page.locator('.bubble')).toHaveText(STEPS[0].say[1]);
  await expect(page.locator('.bubble')).toHaveText(STEPS[0].say[2], { timeout: 15_000 });
  await page.getByRole('button', { name: 'Дыбыс қосулы' }).click(); expect((await st()).m).toBe(true); await expect(page.getByRole('button', { name: 'Дыбысты қосу' })).toBeVisible();
});
