/**
 * Проверка на рекламните места (без истински реклами – идентификаторът на издателя е празен):
 *  1) без ?adpreview няма никакви рекламни елементи и никакви външни заявки;
 *  2) с ?adpreview=1 рамки има на началната страница, в уроците (2), в изпита (настройки и резултат), но НЕ по време на въпросите;
 *  3) няма хоризонтално превъртане на мобилен екран; 4) страницата „Поверителност“ работи; 5) няма грешки в конзолата.
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire('/home/claude/.npm-global/lib/node_modules/x.js');
const { chromium } = require('playwright');
const base = pathToFileURL(path.join(root, 'dist-offline/index.html')).href;
const shots = path.join(root, 'shots');
await mkdir(shots, { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const problems = [];
let checks = 0;
const ok = (c, m) => { checks++; if (!c) problems.push('ПРОВАЛ: ' + m); };

async function open(query, route, viewport = { width: 1360, height: 1000 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && problems.push(`console.${m.type()}: ${m.text().slice(0, 200)}`));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.external = [];
  page.on('request', (r) => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) page.external.push(u); });
  await page.goto(`${base}${query}#${route}`);
  await page.waitForSelector('h1');
  await page.waitForTimeout(150);
  return page;
}
const count = (page) => page.locator('[data-ad-preview], .adsbygoogle').count();
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/* 1) без преглед */
for (const r of ['/', '/metodi/magnezii', '/izpit', '/poveritelnost']) {
  const p = await open('', r);
  ok((await count(p)) === 0, `без преглед няма рекламни места: ${r}`);
  ok(p.external.length === 0, `без външни заявки: ${r} ${p.external[0] ?? ''}`);
  await p.context().close();
}

/* 2) с преглед */
{
  const p = await open('?adpreview=1', '/');
  ok((await p.locator('[data-ad-preview="home"]').count()) === 1, 'начало: 1 рекламно място');
  await p.screenshot({ path: path.join(shots, 'ad-home.png'), fullPage: true });
  await p.context().close();
}
for (const r of ['/metodi/magnezii', '/metodi/kravno-gazov-analiz', '/metodi/hplc']) {
  const p = await open('?adpreview=1', r);
  ok((await p.locator('[data-ad-preview="lessonMiddle"]').count()) === 1, `урок ${r}: средно място`);
  ok((await p.locator('[data-ad-preview="lessonEnd"]').count()) === 1, `урок ${r}: крайно място`);
  // рекламата не трябва да е вътре във визуализация
  ok((await p.locator('figure [data-ad-preview]').count()) === 0, `урок ${r}: няма реклама във визуализация`);
  if (r === '/metodi/magnezii') await p.screenshot({ path: path.join(shots, 'ad-lesson.png'), fullPage: true });
  await p.context().close();
}
{
  const p = await open('?adpreview=1', '/izpit');
  ok((await p.locator('[data-ad-preview="exam"]').count()) === 1, 'изпит: място на настройките');
  await p.screenshot({ path: path.join(shots, 'ad-exam-setup.png'), fullPage: true });
  await p.getByRole('button', { name: /Започни изпита/ }).click();
  await p.waitForSelector('[data-testid=question]');
  ok((await p.locator('[data-ad-preview]').count()) === 0, 'по време на въпросите НЯМА реклама');
  for (let i = 0; i < 20; i++) {
    await p.getByRole('radio').first().click();
    ok((await p.locator('[data-ad-preview]').count()) === 0, `въпрос ${i + 1}: няма реклама`);
    await p.getByRole('button', { name: i === 19 ? /Покажи резултата/ : /Следващ въпрос/ }).click();
  }
  await p.waitForSelector('[data-testid=score]');
  ok((await p.locator('[data-ad-preview="exam"]').count()) === 1, 'изпит: място в резултата');
  await p.screenshot({ path: path.join(shots, 'ad-exam-result.png'), fullPage: false });
  await p.context().close();
}

/* 3) мобилен */
for (const r of ['/', '/metodi/fosfor', '/izpit', '/poveritelnost']) {
  const p = await open('?adpreview=1', r, { width: 360, height: 780 });
  ok((await overflow(p)) <= 1, `мобилен ${r}: без хоризонтално превъртане`);
  if (r === '/metodi/fosfor') await p.screenshot({ path: path.join(shots, 'ad-mobile-lesson.png'), fullPage: false });
  await p.context().close();
}

/* 4) поверителност */
{
  const p = await open('', '/poveritelnost');
  ok((await p.locator('main h1').innerText()).includes('Поверителност'), 'страница „Поверителност“');
  ok((await p.locator('main').innerText()).includes('не показва реклами'), 'казва, че рекламите са изключени');
  await p.screenshot({ path: path.join(shots, 'privacy.png'), fullPage: true });
  await p.goto(`${base}#/`);
  await p.waitForSelector('h1');
  await p.getByRole('link', { name: 'Поверителност и реклами' }).click();
  await p.waitForTimeout(150);
  ok((await p.locator('main h1').innerText()).includes('Поверителност'), 'връзката във footer води към страницата');
  await p.context().close();
}

await browser.close();
console.log(`Проверки: ${checks}, проблеми: ${problems.length}`);
problems.forEach((x) => console.log(' ', x));
process.exit(problems.length ? 1 : 0);
