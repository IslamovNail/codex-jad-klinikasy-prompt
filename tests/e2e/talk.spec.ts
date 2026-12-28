import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/* Мұғалім экраны. Claude-тың орнына жалған /api жауап береді: ағын, қате, шығын көрінісі тексеріледі. */
type W = { __director: { phase: string; i: number; shots: unknown[]; go: (i: number) => Promise<void> }; __theatre: { model: string | null; azu: { ready: boolean }; renderer: { render: () => void } } };
const lesson = JSON.parse(readFileSync('library/answers/tis-nege-auyrady.json', 'utf8')) as { answer: { shots: object[]; check: object } };
const phase = (p: Page) => p.evaluate(() => (window as unknown as W).__director.phase), at = (p: Page) => p.evaluate(() => (window as unknown as W).__director.i);
const width = async (p: Page) => expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
async function open(page: Page) { const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.addInitScript(() => { localStorage.setItem('jad-3d-quality', 'low'); }); await page.goto('http://127.0.0.1:4173/#/tutor'); await page.waitForFunction(() => (window as unknown as W).__theatre?.model && (window as unknown as W).__theatre.azu.ready, null, { timeout: 45_000 }); await expect(page.locator('.theatre .v3-load')).toHaveCount(0); return bad; }
const day = { questions: 1, perDay: 80, input: 900, output: 700, cacheRead: 5000, cacheWrite: 0, chars: 0, usd: .012, usdPerDay: 2 };
async function fake(page: Page, reply: (q: string) => string | null) {
  await page.addInitScript(() => { const add = () => { const m = document.createElement('meta'); m.name = 'jad-server'; m.content = '1'; document.head.append(m); }; if (document.head) add(); else new MutationObserver((_, o) => { if (document.head) { o.disconnect(); add(); } }).observe(document, { childList: true, subtree: true }); });
  await page.route('**/api/status', (r) => r.fulfill({ json: { open: true, brain: true, tts: false, stt: false, usage: day, code: false } }));
  await page.route('**/api/ask', (r) => { const b = reply((r.request().postDataJSON() as { question: string }).question); return b === null ? r.abort() : r.fulfill({ headers: { 'content-type': 'text/event-stream' }, body: b }); });
}
const ev = (n: string, d: object) => `event: ${n}\ndata: ${JSON.stringify(d)}\n\n`;

test('дайын жауап: ойнайды, тоқтайды, кадрға өтеді, соңында сұрайды', async ({ page }) => {
  const bad = await open(page); await width(page); await page.getByRole('button', { name: /Тіс неге ауырады/ }).first().click(); await expect.poll(() => phase(page)).toBe('play');
  await expect(page.locator('.cue')).toContainText('Claude айтқан жоқ'); await expect(page.locator('.sub')).toContainText('Тіс көбіне'); await page.getByRole('button', { name: 'Тоқтату' }).click(); await expect.poll(() => phase(page)).toBe('pause');
  await page.getByRole('button', { name: 'Келесі кадр' }).click(); await expect.poll(() => at(page)).toBe(1); await expect(page.locator('.sub')).toContainText('тісжегі');
  const box = (await page.locator('.theatre canvas').boundingBox())!; await page.mouse.move(box.x + box.width * .4, box.y + box.height * .5); await page.mouse.down(); await page.mouse.move(box.x + box.width * .6, box.y + box.height * .5, { steps: 4 }); await page.mouse.up(); await expect.poll(() => phase(page)).toBe('pause');
  await page.locator('.deck').getByRole('button', { name: 'Жалғастыр' }).click(); await expect.poll(() => phase(page)).toBe('play');
  await page.evaluate(() => { const w = window as unknown as W; void w.__director.go(w.__director.shots.length - 1); }); await expect.poll(() => phase(page), { timeout: 30_000 }).toBe('done'); await page.getByRole('button', { name: 'Жауабын көрсет' }).click(); await expect(page.locator('.checkq p')).not.toBeEmpty(); await width(page); expect(bad).toEqual([]);
});
test('Claude сервері жоқ кезде бөтен сұраққа жалған жауап берілмейді', async ({ page }) => {
  await open(page); const q = page.getByLabel('Сұрақ', { exact: true }); await q.fill('Бүгін ауа райы қандай?'); await q.press('Enter'); await expect(page.locator('.oops')).toContainText('конспектіде жоқ', { timeout: 20_000 }); await expect(page.locator('.cue b')).toHaveCount(0);
  await q.fill('Дентин түтікшелері не үшін керек?'); await q.press('Enter'); await expect.poll(() => phase(page)).toBe('play'); await expect(page.locator('.cue')).toContainText('Claude айтқан жоқ');
});
test('Claude жауабы ағынмен келеді, үзіп жаңа сұрақ қойылады, шығыны мен тарихы көрінеді', async ({ page }) => {
  const { shots, check } = lesson.answer; let n = 0; await fake(page, (q) => { n++; return ev('title', { title: `Жауап ${n}` }) + ev('sure', { sure: n === 2 ? 'low' : 'high' }) + shots.slice(0, 2).map((s, i) => ev('shot', { shot: s, n: i })).join('') + ev('check', { check }) + ev('done', { model: 'x', usd: .021, ms: 4200, firstShotMs: 1500, usage: day, day: { ...day, questions: n + 1 }, q }); });
  const bad = await open(page), q = page.getByLabel('Сұрақ', { exact: true }); await q.fill('Ұлпа неге ісінеді?'); await q.press('Enter'); await expect(page.locator('.cue')).toContainText('Claude жауабы'); await expect.poll(() => phase(page), { timeout: 20_000 }).toBe('play');
  await q.fill('Ал эмаль ше?'); await q.press('Enter'); await expect(page.locator('.cue')).toContainText('Жауап 2'); await expect(page.locator('.cue')).toContainText('оқулықтан тексеріңіз'); await expect.poll(() => phase(page), { timeout: 20_000 }).toBe('play'); await expect(page.locator('.talk > .note').filter({ hasText: 'Бұл жауап' })).toContainText('2,10 цент');
  await page.getByText(/Соңғы сұрақтар \(2\)/).click(); await page.locator('.hist li button', { hasText: 'Ұлпа неге ісінеді?' }).click(); await expect.poll(() => phase(page)).toBe('play'); expect(n).toBe(2); await page.getByText('Баптау', { exact: true }).click(); await expect(page.locator('.cost')).toContainText('3 / 80'); await width(page); expect(bad).toEqual([]);
});
test('байланыс үзілсе, себебі мен «Қайталау» шығады', async ({ page }) => {
  let ok = false; await fake(page, () => (ok ? ev('title', { title: 'Т' }) + ev('shot', { shot: lesson.answer.shots[0], n: 0 }) + ev('done', { model: 'x', usd: .01, ms: 900, firstShotMs: 500, usage: day, day }) : null)); await open(page); const q = page.getByLabel('Сұрақ', { exact: true }); await q.fill('Сұрақ бір'); await q.press('Enter'); await expect(page.locator('.oops')).toBeVisible({ timeout: 20_000 }); ok = true; await page.getByRole('button', { name: 'Қайталау' }).click(); await expect.poll(() => phase(page), { timeout: 20_000 }).toBe('play'); await expect(page.locator('.oops')).toHaveCount(0);
});
