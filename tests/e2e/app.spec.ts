import { readFileSync } from 'node:fs';
import { expect, test as base, type Page } from '@playwright/test';

const URL0 = 'http://127.0.0.1:4173/';
const read = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('jad-klinikasy') ?? '{}'));
const width = async (p: Page) => expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'көлденең айналдыру').toBeLessThanOrEqual(0);
const nav = (p: Page, name: string) => p.getByRole('navigation').getByRole('button', { name }).click();
const day = (n: number) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Консоль қатесі не желі сұранысы болса, кез келген тест құлайды. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, run) => {
    const bad: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) bad.push(`console: ${m.text()}`); });
    page.on('pageerror', (e) => bad.push(`pageerror: ${e.message}`));
    page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:4173\/|data:|blob:)/.test(r.url())) bad.push(`желі: ${r.url()}`); });
    await page.goto(URL0);
    await run(page);
    expect(bad).toEqual([]);
  },
});

/** Кез келген түрдегі тест сұрағына жауап береді. */
async function answer(p: Page) {
  const quiz = p.locator('article.quiz');
  if (await quiz.locator('.match').count()) {
    const sel = quiz.locator('select');
    for (let i = 0; i < await sel.count(); i++) await sel.nth(i).selectOption({ index: i + 1 });
    await quiz.getByRole('button', { name: 'Тексеру', exact: true }).click();
  } else if (await quiz.locator('ol.seq').count()) {
    const pool = quiz.locator('.options button');
    while (await pool.count()) await pool.first().click();
    await quiz.getByRole('button', { name: 'Тексеру', exact: true }).click();
  } else if (await quiz.locator('.options button').count()) await quiz.locator('.options button').first().click();
  else await quiz.locator('.apin').first().press('Enter');
}

test('алты бет, ешбірінде көлденең айналдыру жоқ', async ({ page }) => {
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(6);
  for (const [n, h = n] of [['Бүгін'], ['Мұғалім'], ['Билет', '15 билет'], ['Тест'], ['Ауызша'], ['Атлас']]) { await nav(page, n); await expect(page.getByRole('heading', { level: 1, name: h })).toBeVisible(); await width(page); }
});

test('емтихан күні қойылады, сессия өтеді, нәтиже қайта ашқанда сақталады', async ({ page }) => {
  await page.locator('.subjects [data-subject=biomat] input[type=date]').fill(day(12));
  await page.locator('.subjects [data-subject=biomat] button').click();
  await expect(page.locator('.plan')).toContainText('Емтиханға 12 күн қалды');
  await page.getByRole('button', { name: 'Бастау', exact: true }).click();
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('main.session')).toBeVisible();
    if (await page.locator('article.quiz').count()) { await answer(page); await width(page); await page.getByRole('button', { name: 'Келесі', exact: true }).click(); continue; }
    for (const n of ['Жасырып, тексеру', 'Ашу', 'Айтып болдым']) { const b = page.getByRole('button', { name: n }); if (await b.count()) await b.click(); }
    await width(page);
    await page.locator('.grades button').last().click();
  }
  await page.getByRole('button', { name: 'Шығу', exact: true }).click();
  const before = await read(page); expect(Object.keys(before.recs).length).toBeGreaterThanOrEqual(5);
  await page.reload();
  await expect(page.locator('.plan')).toContainText('Емтиханға 12 күн қалды');
  expect(await read(page)).toEqual(before);
});

test('бөлме: 10 орын, серуен және ашу', async ({ page }) => {
  await nav(page, 'Атлас'); await page.getByRole('button', { name: 'Жад сарайы' }).click();
  await page.locator('.topic-list button').first().click();
  await expect(page.locator('svg.room')).toBeVisible(); await width(page);
  await page.getByRole('button', { name: 'Жасыру', exact: true }).click();
  await page.getByRole('button', { name: 'Бірінші орыннан бастау' }).click();
  for (let i = 0; i < 10; i++) { await page.getByRole('button', { name: 'Ашу', exact: true }).click(); await width(page); await page.locator('.grades button').nth(2).click(); }
  expect(Object.keys((await read(page)).recs)).toHaveLength(10);
  await expect(page.getByRole('button', { name: 'Бірінші орыннан бастау' })).toBeVisible();
});

test('атлас: «Көру» мен «Атын тап» жұмыс істейді', async ({ page }) => {
  await page.goto(`${URL0}#/atlas/schemes/anat-skull-side`);
  await expect(page.locator('.legend li')).toHaveCount(15);
  await page.getByRole('button', { name: 'Атын тап' }).click();
  await expect(page.locator('.a-cover').first()).toBeAttached();
  await page.locator('.apin').nth(2).press('Enter');
  await expect(page.locator('.apin.ok')).toHaveCount(1); await width(page);
  await page.goto(`${URL0}#/atlas/schemes/biochem-krebs`);
  await page.getByRole('button', { name: 'Атын тап' }).click();
  await page.locator('.options button').first().click();
  await expect(page.locator('.options button.ok')).toHaveCount(1);
});

test('атлас: тізімде әр схеманың суреті көрінеді, қадам ауысқанда сурет ауысады', async ({ page }) => {
  await page.goto(`${URL0}#/atlas/schemes`); await page.locator('select').first().selectOption('biomat');
  await expect(page.locator('.plates .thumb')).toHaveCount(8); await width(page);
  await page.goto(`${URL0}#/atlas/schemes/biomat-steps`);
  const img = page.locator('img.atlas'), wide = () => img.evaluate((e: HTMLImageElement) => e.decode().then(() => e.naturalWidth)), src = await img.getAttribute('src');
  expect(await wide()).toBeGreaterThan(1000);
  await page.getByRole('button', { name: 'Келесі қадам' }).click();
  await expect(img).not.toHaveAttribute('src', src!); expect(await wide()).toBeGreaterThan(1000); await width(page);
});

test('жаттығу тесті: жауаптан кейін түсіндірме шығады, қате «Қателерім» ішіне түседі', async ({ page }) => {
  await nav(page, 'Тест');
  await page.getByRole('button', { name: /сұрақ: бастау/ }).click();
  for (let i = 0; i < 8; i++) { await answer(page); await expect(page.locator('.feedback')).toBeVisible(); await width(page); await page.getByRole('button', { name: 'Келесі', exact: true }).click(); }
  await page.getByRole('button', { name: 'Шығу', exact: true }).click();
  const wrong = Object.values((await read(page)).recs as Record<string, { ok: boolean }>).filter((r) => !r.ok).length;
  await page.getByRole('button', { name: 'Қателерім', exact: true }).click();
  if (wrong) await expect(page.getByRole('button', { name: `${wrong} сұрақ: бастау` })).toBeVisible();
  else await expect(page.getByText('Қате жауаптар жоқ')).toBeVisible();
});

test('сынақ: таймер жүреді, дұрыс жауап көрсетілмейді, соңында қорытынды шығады', async ({ page }) => {
  await nav(page, 'Тест');
  await page.getByRole('button', { name: 'Сынақ' }).click();
  await page.getByLabel('Сұрақ саны').fill('6');
  await page.getByRole('button', { name: /6 сұрақ, \d+ минут: бастау/ }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  for (let i = 0; i < 6; i++) { await answer(page); await expect(page.locator('.feedback')).toHaveCount(0); }
  await expect(page.getByRole('heading', { name: 'Сынақ нәтижесі' })).toBeVisible();
  await expect(page.locator('.big')).toHaveText(/^\d+%$/); await width(page);
});

test('ауызша билет: 3 сұрақ, автотексеру, қолмен түзету, 100 балдық парақ', async ({ page }) => {
  await nav(page, 'Ауызша');
  await page.getByRole('button', { name: 'Билет тарту' }).click();
  await expect(page.locator('.tq')).toHaveCount(3);
  await page.getByRole('button', { name: 'Жауап беруге дайынмын' }).click();
  await page.getByLabel('1-сұраққа жауап').fill('Бұл жерде мен кариес, эмаль, дентин және пломба туралы толық жауап жаздым.');
  await page.getByRole('button', { name: 'Тексеру', exact: true }).click();
  const v = page.locator('.verdicts button').first(), was = await v.getAttribute('class');
  await v.click(); expect(await v.getAttribute('class')).not.toBe(was);
  const r = page.locator('.rubric input[type=range]');
  await expect(r).toHaveCount(7);
  for (let i = 0; i < 7; i++) await r.nth(i).fill('10');
  await expect(page.locator('.total')).toHaveText('Барлығы: 70 / 100'); await width(page);
});

test('жазбаша билет: мәтін бетті қайта ашқанда да тұрады, содан кейін тексеріледі', async ({ page }) => {
  await nav(page, 'Ауызша'); await page.getByRole('button', { name: 'Жазбаша', exact: true }).click();
  await page.getByRole('button', { name: 'Билет тарту' }).click();
  await page.getByLabel('1-сұраққа жауап').fill('Сақталуы тиіс жауап');
  await page.reload();
  await expect(page.getByLabel('1-сұраққа жауап')).toHaveValue('Сақталуы тиіс жауап'); // бет сол билеттің өзіне қайтады
  await page.getByRole('button', { name: 'Шығу' }).click(); await page.locator('.again-card').click();
  await expect(page.getByLabel('1-сұраққа жауап')).toHaveValue('Сақталуы тиіс жауап');
  await page.getByRole('button', { name: 'Тексеру', exact: true }).click();
  await expect(page.locator('.rubric')).toBeVisible(); await width(page);
});

test('жазбаша: термин, кесте, есеп', async ({ page }) => {
  await nav(page, 'Ауызша'); await page.getByRole('button', { name: 'Жазбаша', exact: true }).click();
  await page.getByRole('button', { name: 'Термин', exact: true }).click();
  await page.getByRole('button', { name: 'Бастау', exact: true }).click();
  await page.getByLabel('Термин').fill('әлдене'); await page.getByRole('button', { name: 'Тексеру', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Келесі', exact: true })).toBeVisible(); await width(page);
  for (const m of ['Кесте', 'Есеп']) {
    await page.reload(); await page.getByRole('button', { name: m, exact: true }).click();
    await page.getByRole('button', { name: 'Бастау', exact: true }).click();
    await page.locator('main.session button.primary').last().click(); await width(page);
  }
});

test('нәтиже файлға сақталып, тазаланған соң қалпына келеді; бөтен файл қабылданбайды', async ({ page }) => {
  await page.locator('.subjects [data-subject=anat] input[type=date]').fill(day(20));
  await page.getByText('Нәтижені сақтау және баптау').click();
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Файлға сақтау' }).click()]);
  const path = await d.path(), before = await read(page);
  expect(JSON.parse(readFileSync(path, 'utf8')).exams.anat).toBe(day(20));
  await page.getByRole('button', { name: 'Барлық нәтижені өшіру' }).click(); await page.getByRole('button', { name: 'Иә, бәрін өшір' }).click();
  await expect(page.locator('.subjects [data-subject=anat] input[type=date]')).toHaveValue('');
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText('Бұл файл осы қолданбаның нәтижесі емес.')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: readFileSync(path) });
  await expect(page.getByText('Нәтиже қалпына келді.')).toBeVisible();
  expect((await read(page)).exams).toEqual(before.exams);
});

test('әр тақырыптың бөлмесі, конспектісі және атлас беттері ашылады, ені сыяды', async ({ page }) => {
  const list: { id: string; topics: { id: string }[] }[] = JSON.parse(readFileSync('content/topics.json', 'utf8')), ids = list.flatMap((s) => s.topics.map((t) => t.id)); expect(ids).toHaveLength(109);
  const bad = await page.evaluate(async (list) => {
    const out: string[] = [], frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    for (const id of list) for (const tab of ['room', 'notes', 'atlas']) {
      location.hash = `#/memo/${id}/${tab}`; await frame(); await frame(); for (let k = 0; k < 60 && !document.querySelector('header.head .back'); k++) await new Promise((r) => setTimeout(r, 50));
      if (!document.querySelector('header.head .back')) out.push(`${id}/${tab}: ашылмады`);
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push(`${id}/${tab}: асып тұр`);
    }
    return out;
  }, ids);
  expect(bad).toEqual([]);
});
