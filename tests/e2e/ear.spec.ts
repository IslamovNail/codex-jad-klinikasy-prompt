import { devices, expect, test } from '@playwright/test';
// iPhone-дағы жол: дыбыс микрофоннан өтіп, құрылғыдағы модельмен танылады. Дауыс – синтезделген «бұл бесінші класс, тістің мойнында».
test.use({ userAgent: devices['iPhone 14'].userAgent, permissions: ['microphone'], launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${process.cwd()}/tests/e2e/data/klass5.wav`] } });
test('телефонның өз құлағы қазақша естиді, қате класты табады', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.goto('http://127.0.0.1:4173/#/bilet/9'); await page.getByRole('button', { name: 'Мұғалімге айтып беру' }).click(); await expect(page.getByText('ешқайда жіберілмейді')).toBeVisible();
  await page.getByRole('button', { name: 'Дайынмын, сұра' }).click(); await expect(page.getByLabel('Айтқаныңыз')).toHaveValue(/бесінші класс/, { timeout: 70_000 }); await page.getByRole('button', { name: 'Айтып болдым, тексер' }).click(); await expect(page.locator('.bad')).toContainText('5-класс'); await expect(page.locator('.stage canvas')).toBeVisible(); expect(bad).toEqual([]);
});
test.describe('Mac Safari', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15' });
  test('«Ауызша» бөлімінің диктофоны да қазақша естиді', async ({ page }) => {
    await page.goto('http://127.0.0.1:4173/#/oral'); await page.locator('.subject-pick select').selectOption('biomat'); await page.getByLabel('Тақырып').selectOption('biomat-03'); await page.getByRole('button', { name: 'Билет тарту' }).click(); await page.getByRole('button', { name: 'Жауап беруге дайынмын' }).click();
    await page.getByRole('button', { name: 'Дауыспен айту' }).first().click(); await expect(page.locator('textarea').first()).toHaveValue(/бесінші класс/, { timeout: 60_000 }); await page.getByRole('button', { name: /Тоқтату/ }).click(); await expect(page.getByRole('button', { name: 'Дауыспен айту' }).first()).toBeVisible();
  });
});
