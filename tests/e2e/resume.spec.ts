import { expect, test, type Page } from '@playwright/test';

/* Сақтау мен жалғастыру. claude.ai ортасы (Claude, дерекқор) жалған нысанмен алмастырылған: байланыс коды тексеріледі, Claude-тың өзі емес. */
type W = { __director: { phase: string; i: number }; __theatre: { model: string | null; azu: { ready: boolean } }; __docs: Record<string, object> };
const U = 'http://127.0.0.1:4173/', ready = (p: Page) => p.waitForFunction(() => (window as unknown as W).__theatre?.model && (window as unknown as W).__theatre.azu.ready, null, { timeout: 45_000 });
const quiet = (p: Page) => p.addInitScript(() => { localStorage.setItem('jad-3d-quality', 'low'); localStorage.setItem('azu-sound', '0'); });
async function claude(page: Page, docs: Record<string, object>, fail = '') {
  await page.addInitScript(({ docs, fail }) => {
    const w = window as unknown as Record<string, unknown>, all: Record<string, object> = { ...docs }, subs: ((s: object) => void)[] = [], snap = () => ({ docs: Object.entries(all).map(([id, d]) => ({ id, exists: true, data: () => d })), metadata: { fromCache: false } }), T = { pose: 'talk', face: 'calm' };
    const text = JSON.stringify({ title: 'Глюкоза жолы', sure: 'high', make: [{ id: 'g', kind: 'molecule', title: 'Глюкоза', about: 'Қант', smiles: 'OCC1OC(O)C(O)C(O)C1O' }], shots: [{ say: 'Глюкоза деген осы.', scene: { model: 'g', enter: 'fade' }, teacher: T }, { say: 'Ол ішекте сіңеді.', scene: { model: 'digestive', enter: 'fade' }, teacher: T }, { say: 'Соңы.', teacher: T }] });
    const sample = async (_: unknown, o: { onText(x: object): void }) => { if (fail) throw Object.assign(new Error(fail), { code: fail }); for (let i = 0; i < text.length; i += 50) { await new Promise((r) => setTimeout(r, 10)); o.onText({ text: text.slice(0, i + 50), delta: text.slice(i, i + 50) }); } return { text, truncated: false }; };
    const col = { doc: (id: string) => ({ set: async (d: object) => { all[id] = JSON.parse(JSON.stringify(d)) as object; subs.forEach((f) => f(snap())); }, delete: async () => { delete all[id]; } }), onSnapshot: (f: (s: object) => void) => { subs.push(f); setTimeout(() => f(snap()), 50); return () => { }; } };
    w.__docs = all; w.claude = { use: async (n: string) => (n === 'sample' ? sample : n === 'db' ? { collection: () => col } : n === 'user' ? { id: async () => 'u1' } : null) };
  }, { docs, fail });
}
const answer = async (page: Page) => { await page.locator('.quiz button, .options button').first().click(); };

test('тест жарты жолда қалса, қайта ашқанда сол сұрақтан жалғасады', async ({ page }) => {
  await quiet(page); await page.goto(`${U}#/test`); await page.getByLabel('Деңгей').selectOption('1'); await page.getByRole('button', { name: /сұрақ: бастау/ }).click(); const at = page.locator('.bar > span');
  await expect(at).toHaveText(/^1\//); for (let n = 1; n < 3; n++) { await answer(page); const go = page.getByRole('button', { name: /Тексеру/ }); if (await go.isVisible()) await go.click(); await page.getByRole('button', { name: /Келесі/ }).click(); await expect(at).toHaveText(new RegExp(`^${n + 1}/`)); }
  const q = await page.locator('main .q').first().innerText(); await page.goto('about:blank'); await page.goto(U); await expect(at).toHaveText(/^3\//); expect(await page.locator('main .q').first().innerText()).toBe(q);
  await page.getByRole('button', { name: 'Шығу' }).click(); await expect(page.locator('.again-card')).toContainText('2/'); await page.goto(`${U}#/today`); await page.locator('.later .again-card').click(); await expect(at).toHaveText(/^3\//);
});
test('Claude кез келген сұраққа жауап беріп, молекуланы 3D құрады, екінші құрылғыда жалғасады', async ({ page, browser }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await quiet(page); await claude(page, {}); await page.goto(`${U}#/tutor`); await ready(page); const q = page.getByLabel('Сұрақ', { exact: true }); await q.fill('Глюкоза қайда барады?'); await q.press('Enter');
  await expect(page.locator('.cue')).toContainText('Claude жауабы', { timeout: 20_000 }); await expect.poll(() => page.evaluate(() => (window as unknown as W).__theatre.model), { timeout: 20_000 }).toMatch(/^x-/); await expect.poll(() => page.evaluate(() => (window as unknown as W).__theatre.model), { timeout: 25_000 }).toBe('digestive');
  await page.locator('.deck').getByRole('button', { name: 'Тоқтату' }).click(); await expect.poll(() => page.evaluate(() => Object.keys((window as unknown as W).__docs).join()), { timeout: 15_000 }).toMatch(/resume.*talk_|talk_.*resume/); const docs = await page.evaluate(() => (window as unknown as W).__docs); expect(bad).toEqual([]); await page.close();
  const two = await browser.newPage(); await quiet(two); await claude(two, docs as Record<string, object>); await two.goto(`${U}#/today`); const card = two.locator('.again-card').filter({ hasText: 'Глюкоза жолы' }); await expect(card).toBeVisible(); await card.click(); await ready(two); await expect.poll(() => two.evaluate(() => (window as unknown as W).__director.i), { timeout: 25_000 }).toBeGreaterThanOrEqual(1); await expect(two.locator('.asked')).toContainText('Глюкоза қайда барады?'); await two.close();
});
test('Claude-қа рұқсат берілмесе, себебі айтылып, конспектіден жауап шығады', async ({ page }) => {
  await quiet(page); await claude(page, {}, 'not_granted'); await page.goto(`${U}#/tutor`); await ready(page); const q = page.getByLabel('Сұрақ', { exact: true }); await q.fill('Фагоцитоз қалай өтеді?'); await q.press('Enter');
  await expect(page.locator('.oops')).toContainText('рұқсат берілмеді', { timeout: 20_000 }); await expect(page.locator('.cue')).toContainText('Claude айтқан жоқ'); await expect.poll(() => page.evaluate(() => (window as unknown as W).__theatre.model), { timeout: 20_000 }).toBe('p_phago');
});
test('3D сөреден модель табылып, сахнаға шығады', async ({ page }) => {
  await quiet(page); await page.goto(`${U}#/tutor`); await ready(page); await page.locator('.shelf summary').click(); await page.getByLabel('Модельді іздеу').fill('бүйрек'); await page.locator('.shelf .chips button').first().click(); await expect.poll(() => page.evaluate(() => (window as unknown as W).__theatre.model), { timeout: 20_000 }).toBe('kidneys'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
test('ұстаз конспект мәтінін өз даусымен айтады: дауыс осы бетте жасалады', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('jad-3d-quality', 'low')); await page.goto(`${U}#/tutor`); await ready(page); await expect(page.getByText(/даусы жүктеліп жатыр/)).toHaveCount(0, { timeout: 40_000 }); const q = page.getByLabel('Сұрақ', { exact: true }); await q.fill('Фагоцитоз қалай өтеді?'); await q.press('Enter');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __director: { v: { now: { from: string } | null } } }).__director.v.now?.from), { timeout: 30_000 }).toBe('live');
});
