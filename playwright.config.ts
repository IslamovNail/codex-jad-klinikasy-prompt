import { defineConfig } from '@playwright/test';

// dist қалтасы жергілікті серверден ашылады. 3D тексеру бағдарламалық WebGL арқылы жүреді.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 90_000,
  reporter: 'list',
  webServer: { command: 'npx vite preview --port 4173 --strictPort --host 127.0.0.1', url: 'http://127.0.0.1:4173/', reuseExistingServer: true },
  use: { actionTimeout: 12_000, acceptDownloads: true, locale: 'kk-KZ', launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
});
