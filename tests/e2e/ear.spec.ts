import { devices, expect, test } from '@playwright/test';
// iPhone-дағы жол: дыбыс микрофоннан өтіп, құрылғыдағы модельмен танылады. Дауыс – синтезделген «бұл бесінші класс, тістің мойнында».
test.use({ userAgent: devices['iPhone 14'].userAgent, permissions: ['microphone'], launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${process.cwd()}/tests/e2e/data/klass5.wav`] } });
test('телефонның өз құлағы қазақша естиді, қате класты табады', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.goto('http://127.0.0.1:4173/#/bilet/9'); await page.getByRole('button', { name: 'Мұғалімге айтып беру' }).click(); await expect(page.getByText('ешқайда жіберілмейді')).toBeVisible();
  await page.getByRole('button', { name: 'Дайынмын, сұра' }).click(); await expect(page.getByLabel('Айтқаныңыз')).toHaveValue(/бесінші класс/, { timeout: 70_000 }); await page.getByRole('button', { name: 'Айтып болдым, тексер' }).click(); await expect(page.locator('.bad')).toContainText('5-класс'); await expect(page.locator('.stage canvas')).toBeVisible(); expect(bad).toEqual([]);
});
