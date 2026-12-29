import { expect, test, type Page } from '@playwright/test';
const U = 'http://127.0.0.1:4173/';
/** Жалған микрофон: window.__say(мәтін, соңы ма) дауыс танушының орнына сөйлейді. */
const fake = () => {
  class R { lang = ''; continuous = false; interimResults = false; onresult: ((e: unknown) => void) | null = null; onend: (() => void) | null = null; onerror: ((e: unknown) => void) | null = null;
    start() { (window as unknown as { __rec: R | null }).__rec = this; } stop() { this.end(); } abort() { this.end(); } end() { const w = window as unknown as { __rec: R | null }; if (w.__rec === this) w.__rec = null; this.onend?.(); } }
  const w = window as unknown as Record<string, unknown>; w.SpeechRecognition = w.webkitSpeechRecognition = R; w.__say = (t: string, final = true) => (w.__rec as R).onresult?.({ resultIndex: 0, results: [{ isFinal: final, 0: { transcript: t } }] }); w.__err = (error: string) => (w.__rec as R).onerror?.({ error });
};
const say = (p: Page, t: string, final = true) => p.evaluate(([a, b]) => (window as unknown as { __say(t: string, f: boolean): void }).__say(a as string, b as boolean), [t, final]);
const listening = (p: Page) => expect(p.getByText('Тыңдап тұрмын')).toBeVisible({ timeout: 30_000 });

test('айтқанын жазады, қатесін табады, қайта сұрайды, дәптерге түседі', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.addInitScript(fake); await page.goto(`${U}#/bilet/9`);
  await page.getByRole('button', { name: 'Мұғалімге айтып беру' }).click(); await page.getByRole('button', { name: 'Дайынмын, сұра' }).click(); await listening(page);
  const box = page.getByLabel('Айтқаныңыз'); await say(page, 'бұл бесінші', false); await expect(box).toHaveValue('бұл бесінші'); await say(page, 'бұл бесінші класс ұрт бетінде'); await expect(box).toHaveValue('бұл бесінші класс ұрт бетінде'); await say(page, 'болдым');
  await expect(page.locator('.bad')).toContainText('5-класс'); await expect(page.locator('.bad')).toContainText('1-класс'); await expect(page.locator('.heard')).toContainText('бұл бесінші класс'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: /қайта айтамын/ }).click(); await listening(page); await say(page, 'бұл бірінші класс кішкентай қара нүкте ұрт бетіндегі табиғи соқыр шұңқырда жағдайы ең жеңіл барлық қабырғасы бар матрица керек емес'); await page.getByRole('button', { name: 'Айтып болдым, тексер' }).click();
  await expect(page.getByRole('heading', { name: 'Бәрі айтылды' })).toBeVisible(); await page.getByRole('button', { name: 'Келесі сұрақ' }).click(); await expect(page.locator('.board small')).toContainText('2/'); await page.goto('about:blank'); await page.goto(`${U}#/bilet`);
  await expect(page.locator('.board small')).toContainText('2/'); await page.getByRole('button', { name: 'Шығу' }).click(); await expect(page.getByRole('button', { name: /Қате дәптері: [23] қатемен/ })).toBeVisible();
  await page.getByRole('button', { name: /Қате дәптері/ }).click(); await page.getByRole('button', { name: 'Дайынмын, сұра' }).click(); await listening(page); await say(page, 'бірінші класс кішкентай қара нүкте ұрт бетіндегі табиғи соқыр шұңқырда жағдайы жеңіл барлық қабырғасы бар матрица керек емес болдым'); await page.getByRole('button', { name: 'Айтып болдым, тексер' }).click();
  await page.getByRole('button', { name: 'Аяқтау' }).click(); await expect(page.getByText('Қате жоқ.')).toBeVisible(); await page.getByRole('button', { name: 'Билеттерге қайту' }).click(); await expect(page.getByRole('button', { name: /Қате дәптері/ })).toHaveCount(0); expect(bad).toEqual([]);
});
test('микрофон ашылмаса, жазып жауап береді; тыңдау режимі оқиды', async ({ page }) => {
  await page.addInitScript(fake); await page.goto(`${U}#/bilet/1`); await page.getByRole('button', { name: 'Мұғалімге айтып беру' }).click(); await page.getByRole('button', { name: 'Дайынмын, сұра' }).click(); await listening(page);
  await page.evaluate(() => (window as unknown as { __err(e: string): void }).__err('not-allowed')); await expect(page.getByText('Микрофонға рұқсат берілмеді')).toBeVisible(); await page.getByLabel('Айтқаныңыз').fill('бірінші класс'); await page.getByRole('button', { name: 'Айтып болдым, тексер' }).click(); await expect(page.getByRole('heading', { name: /Айтылмағаны/ })).toBeVisible();
  await page.getByRole('button', { name: 'Шығу' }).click(); await page.goto(`${U}#/bilet/1`); await page.getByRole('button', { name: /тыңдаймын/ }).click(); await expect(page.locator('.readout .now')).toHaveCount(1); await expect(page.locator('.readout button').nth(1)).toHaveClass('now', { timeout: 20_000 }); await page.getByRole('button', { name: 'Тоқтату' }).click(); await expect(page.locator('.readout .now')).toHaveCount(0);
  await page.locator('.bzoom').first().click(); await expect(page.locator('dialog[open] img')).toBeVisible();
});
test('сұрақ-жауап: ұстаз сұрайды, даулы кілт түсіндіріледі, қосымша материал ашылады', async ({ page }) => {
  await page.addInitScript(fake); await page.goto(`${U}#/bilet`); await page.getByRole('tab', { name: 'Сұрақ-жауап' }).or(page.getByRole('button', { name: 'Сұрақ-жауап' })).first().click(); await expect(page.getByRole('heading', { name: '30 сұрақ-жауап' })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByText('Уницем: Мырыш-фосфат').click(); await expect(page.getByText('Файлдарда үш түрлі жазылған')).toBeVisible(); await page.getByRole('button', { name: 'Мұғалім сұрасын' }).click(); await page.getByRole('button', { name: 'Дайынмын, сұра' }).click(); await listening(page);
  await say(page, 'білмеймін'); await page.getByRole('button', { name: 'Айтып болдым, тексер' }).click(); await expect(page.getByRole('heading', { name: 'Айтылмағаны: 1' })).toBeVisible();
  await page.goto(`${U}#/bilet/11`); await page.getByRole('button', { name: 'Шығу' }).click().catch(() => {}); await page.goto(`${U}#/bilet/11`); await expect(page.getByText('Сіздің файлдан қосымша')).toBeVisible(); await expect(page.getByText('2 тамшы сұйық, 2 қасық ұнтақ')).toBeVisible();
});
test('алдымен оңай түсіндіреді, қысқа жауап жетеді', async ({ page }) => {
  await page.addInitScript(fake); await page.goto(`${U}#/bilet/9`); await expect(page.getByText('Тістің табиғи шұңқыры', { exact: false }).or(page.getByText('табиғи шұңқыры')).first()).toBeVisible(); await page.getByRole('button', { name: 'Мұғалім түсіндірсін, сосын сұрасын' }).click(); await page.getByRole('button', { name: 'Дайынмын, түсіндір' }).click();
  await expect(page.locator('.mnemo')).toContainText('матрица керек емес'); await expect(page.locator('.bubble')).toContainText('табиғи шұңқыры'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await page.getByRole('button', { name: 'Түсіндім, енді сұра' }).click(); await listening(page);
  await say(page, 'бұл бірінші класс табиғи шұңқырда барлық қабырғасы бар матрица керек емес'); await page.getByRole('button', { name: 'Айтып болдым, тексер' }).click(); await expect(page.getByRole('heading', { name: 'Негізгісі айтылды' })).toBeVisible(); await expect(page.locator('.bubble')).toContainText('осының өзі жетеді');
  await page.getByRole('button', { name: 'Келесі сұрақ' }).click(); await expect(page.getByRole('button', { name: 'Түсіндім, енді сұра' })).toBeVisible();
});
