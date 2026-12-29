import { expect, test } from '@playwright/test';
const U = 'http://127.0.0.1:4173/';
test('силлабус сұрағы: көшіріп қойса да, тізімнен басса да, толық жауап шығады', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.goto(`${U}#/tutor`); await expect(page.getByRole('heading', { name: 'Барлық сұрақ: 109' })).toBeVisible();
  await page.getByLabel('Сұрақ', { exact: true }).fill('Уақытша пломбаларға арналған материалдар. Систематика, құрамы, қасиеттері, қолдану көрсеткіштері, пломбалау техникасы. Прак'); await page.getByRole('button', { name: 'Сұрау', exact: true }).click();
  await expect(page.locator('.told li')).toHaveCount(9, { timeout: 20_000 }); await expect(page.locator('.told')).toContainText('қысқа мерзімге қойылатын қақпақ'); await expect(page.locator('.told')).toContainText('Емтиханда қысқаша'); await expect(page.locator('.oops')).toHaveCount(0);
  await page.getByRole('group', { name: 'Пән' }).getByRole('button').nth(1).click(); await page.getByRole('button', { name: /сұрақты көрсету/ }).click(); await page.locator('.syl ol button').last().click(); await expect(page.locator('.told li').first()).toBeVisible(); await expect(page.locator('.told')).not.toContainText('қақпақ');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect(bad).toEqual([]);
});
test('«түсінбедім» десе басқаша айтады, бөтен сұрақ Claude мұғалімге сұрағымен бірге кетеді, сілтемемен келген сұраққа бірден жауап береді', async ({ page }) => {
  await page.goto(`${U}#/tutor`); const q = page.getByLabel('Сұрақ', { exact: true }), send = async (t: string) => { await q.fill(t); await page.getByRole('button', { name: 'Сұрау', exact: true }).click(); };
  await send('мен мына сабақты түсінбедім, толық түсіндір'); await expect(page.locator('.nearby button')).toHaveCount(8, { timeout: 15_000 }); await page.locator('.nearby button').first().click(); await expect(page.locator('.told')).toContainText('асханадағы', { timeout: 15_000 });
  await send('түсінбедім'); await expect(page.locator('.told')).toContainText('басқаша айтайын', { timeout: 15_000 }); await page.getByRole('button', { name: 'Келесі тақырып' }).click(); await expect(page.locator('.told')).toContainText('Турбина', { timeout: 15_000 });
  await send('Аспан неге көк?'); await expect(page.locator('.oops a')).toHaveAttribute('href', /^https:\/\/claude\.ai\/artifact\/7EYG4XT728iTMXx7xCYT59#ask-[\w-]{10,20}$/, { timeout: 15_000 });
  const link = await page.locator('.oops a').getAttribute('href'); await page.goto('about:blank'); await page.goto(`${U}#${link!.split('#')[1]}`); await expect(page.locator('.oops a')).toBeVisible({ timeout: 40_000 }); await expect(page).toHaveURL(/#\/tutor$/); await page.goto('about:blank'); await page.goto(`${U}#/tutor/ask/${encodeURIComponent('коффердам деген не')}`); await expect(page.locator('.told')).toContainText('резеңке плащ', { timeout: 40_000 }); await expect(page).toHaveURL(/#\/tutor$/);
});
