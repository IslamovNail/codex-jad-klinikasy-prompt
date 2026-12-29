import { expect, test } from '@playwright/test';
const U = 'http://127.0.0.1:4173/';
test('15 билет: сынау, қатенің қайталануы, жалғастыру және толық жауап', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.goto(`${U}#/today`); await page.getByRole('navigation').getByRole('button', { name: 'Билет' }).click(); await page.getByRole('button', { name: '15 билетті өзім сынаймын' }).click();
  const at = page.locator('.bar > span'), show = page.getByRole('button', { name: /жауапты ашу/ }); await expect(at).toHaveText('1/15');
  await show.click(); await expect(page.getByRole('heading', { name: /1-сұрақ/ })).toBeVisible(); await page.getByRole('button', { name: 'Ұмыттым' }).click();
  await show.click(); await expect(page.getByRole('heading', { name: /2-сұрақ/ })).toBeVisible(); await page.getByRole('button', { name: 'Білдім' }).click(); await expect(at).toHaveText('2/16');
  await page.goto('about:blank'); await page.goto(U); await expect(at).toHaveText('2/16'); await page.getByRole('button', { name: 'Шығу' }).click(); await expect(page.getByRole('button', { name: 'Білмеген билеттерім: 1' })).toBeVisible();
  for (const [t, h] of [['', '6-класс. Temp-it'], ['base', 'Экскаватор'], ['plan', 'Бес отбасы']]) { await page.goto(`${U}#/bilet/${t}`); await expect(page.getByText(h).first()).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
  for (let n = 1; n <= 15; n++) { await page.goto(`${U}#/bilet/${n}`); await expect(page.getByRole('heading', { name: `${n}-билет`, exact: true })).toBeVisible(); await expect(page.locator('img.bart')).toHaveCount(2); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
  expect(bad).toEqual([]);
});
test('барлық билетті білсе, қорытынды шығады', async ({ page }) => {
  await page.goto(`${U}#/bilet`); await page.getByRole('button', { name: '15 билетті өзім сынаймын' }).click();
  for (let i = 0; i < 30; i++) { await page.getByRole('button', { name: /жауапты ашу/ }).click(); await page.getByRole('button', { name: 'Білдім' }).click(); }
  await expect(page.getByText('15 билет бекіді')).toBeVisible();
});
