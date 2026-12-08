/**
 * Проверка на включените реклами през http (както на живия сайт): отвежда заявките към Google (в тази среда няма мрежа),
 * и проверява, че се зарежда скриптът на AdSense, че има <ins class="adsbygoogle"> с правилните идентификатори,
 * че НЯМА реклама по време на въпросите в изпита, и че няма хоризонтално превъртане.
 */
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire('/home/claude/.npm-global/lib/node_modules/x.js');
const { chromium } = require('playwright');

const server = http.createServer((req, res) => {
  const file = path.join(root, 'dist-offline', 'index.html');
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const problems = [];
let checks = 0;
const ok = (c, m) => { checks++; if (!c) problems.push('ПРОВАЛ: ' + m); };
const SLOTS = { home: '6997304448', lessonMiddle: '5113377130', lessonEnd: '1873678117', exam: '9683564578' };

async function open(route, viewport = { width: 1360, height: 1000 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.google = [];
  await ctx.route(/googlesyndication|doubleclick|google\.com\/pagead/, (r) => { page.google.push(r.request().url()); r.abort(); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  await page.goto(`${base}#${route}`);
  await page.waitForSelector('h1');
  await page.waitForTimeout(300);
  return page;
}
const ins = (p) => p.locator('ins.adsbygoogle');
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

{
  const p = await open('/');
  ok(p.google.some((u) => u.includes('adsbygoogle.js?client=ca-pub-6446785177131569')), 'скриптът на AdSense се иска с правилния издател');
  ok((await p.locator('script#adsense-js').count()) === 1, 'скриптът е добавен точно веднъж');
  ok((await ins(p).count()) === 1, 'начало: един рекламен блок');
  ok((await ins(p).first().getAttribute('data-ad-slot')) === SLOTS.home, 'начало: правилен data-ad-slot');
  ok((await ins(p).first().getAttribute('data-ad-client')) === 'ca-pub-6446785177131569', 'начало: правилен data-ad-client');
  ok((await p.locator('footer').innerText()).includes('рекламите се зареждат от Google'), 'footer казва, че рекламите се зареждат от Google');
  ok((await p.locator('footer a[href="/poveritelnost/"]').count()) === 1, 'footer води към /poveritelnost/');
  await p.context().close();
}
for (const r of ['/metodi/magnezii', '/metodi/hplc']) {
  const p = await open(r);
  const slots = await ins(p).evaluateAll((els) => els.map((e) => e.getAttribute('data-ad-slot')));
  ok(slots.length === 2 && slots.includes(SLOTS.lessonMiddle) && slots.includes(SLOTS.lessonEnd), `урок ${r}: два блока (${slots.join(',')})`);
  ok((await p.locator('figure ins.adsbygoogle').count()) === 0, `урок ${r}: няма реклама във визуализация`);
  await p.context().close();
}
{
  const p = await open('/izpit');
  ok((await ins(p).count()) === 1 && (await ins(p).first().getAttribute('data-ad-slot')) === SLOTS.exam, 'изпит (настройки): блок с правилен слот');
  await p.getByRole('button', { name: /Започни изпита/ }).click();
  await p.waitForSelector('[data-testid=question]');
  ok((await ins(p).count()) === 0, 'по време на въпросите няма реклама');
  for (let i = 0; i < 20; i++) {
    await p.getByRole('radio').first().click();
    ok((await ins(p).count()) === 0, `въпрос ${i + 1}: няма реклама`);
    await p.getByRole('button', { name: i === 19 ? /Покажи резултата/ : /Следващ въпрос/ }).click();
  }
  await p.waitForSelector('[data-testid=score]');
  ok((await ins(p).count()) === 1, 'резултат: един рекламен блок');
  await p.context().close();
}
{
  const p = await open('/poveritelnost');
  const t = await p.locator('main').innerText();
  ok(t.includes('Google AdSense') && !t.includes('не показва реклами'), 'поверителност (в приложението): текст за включени реклами');
  await p.context().close();
}
for (const r of ['/', '/metodi/fosfor', '/izpit']) {
  const p = await open(r, { width: 360, height: 780 });
  ok((await overflow(p)) <= 1, `мобилен ${r}: без хоризонтално превъртане`);
  await p.context().close();
}

await browser.close();
server.close();
console.log(`Проверки: ${checks}, проблеми: ${problems.length}`);
problems.forEach((x) => console.log(' ', x));
process.exit(problems.length ? 1 : 0);
