/**
 * Проверка на страницата „Изпит“ в безглав Chromium: настройки, режим с веднага обратна връзка, режим с проверка накрая,
 * резултат, преглед на грешките, повторение на грешните, избор по уроци, клавиши 1–4, прекратяване, липса на грешки в конзолата.
 * Верните отговори се взимат от банката с въпроси (същата, която използва страницата).
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire('/home/claude/.npm-global/lib/node_modules/x.js');
const { chromium } = require('playwright');
const esbuild = (await import(pathToFileURL('/opt/npm-tools/node_modules/esbuild/lib/main.js').href)).default;
await mkdir('/tmp/ec', { recursive: true });
await writeFile('/tmp/ec/entry.ts', `export { examQuestions } from '${root}/src/data/exam/index';\n`);
await esbuild.build({ entryPoints: ['/tmp/ec/entry.ts'], bundle: true, outfile: '/tmp/ec/bundle.mjs', format: 'esm', platform: 'node', logLevel: 'error' });
const { examQuestions } = await import('file:///tmp/ec/bundle.mjs?' + Date.now());
const byText = new Map(examQuestions.map((q) => [q.q, q]));

const file = pathToFileURL(path.join(root, 'dist-offline/index.html')).href;
const shots = path.join(root, 'shots');
await mkdir(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const problems = [];
let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) problems.push('ПРОВАЛ: ' + msg); };

async function openExam(viewport = { width: 1360, height: 1000 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && problems.push(`console.${m.type()}: ${m.text().slice(0, 250)}`));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  await page.goto(`${file}#/izpit`);
  await page.waitForSelector('h1');
  await page.waitForTimeout(150);
  return page;
}
const questionText = (page) => page.getByTestId('question').innerText();
const optionTexts = async (page) => (await page.getByRole('radio').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
/** Избира верен/грешен отговор. Връща true, ако е избран верният. */
async function answer(page, wantCorrect) {
  const q = byText.get(await questionText(page));
  ok(!!q, 'въпросът е от банката');
  const opts = await page.getByRole('radio').all();
  const texts = await optionTexts(page);
  const idxCorrect = texts.findIndex((t) => t.includes(q.a));
  ok(idxCorrect >= 0, `верният отговор е сред опциите (${q.id})`);
  const idx = wantCorrect ? idxCorrect : texts.findIndex((_, i) => i !== idxCorrect);
  await opts[idx].click();
  return q;
}

/* 1) Настройки */
{
  const page = await openExam();
  ok((await page.locator('main h1').innerText()).trim() === 'Изпит', 'h1 = Изпит');
  ok(await page.getByRole('button', { name: /Започни изпита/ }).isEnabled(), 'старт е активен в смесен режим');
  await page.screenshot({ path: path.join(shots, 'exam-setup.png'), fullPage: true });
  // режим по уроци: без избор – старт е забранен
  await page.getByRole('radio', { name: /По уроци/ }).click();
  ok(await page.getByRole('button', { name: /Започни изпита/ }).isDisabled(), 'старт е забранен без избран урок');
  await page.getByRole('button', { name: /Избери всички/ }).click();
  ok((await page.locator('main').innerText()).includes(`${examQuestions.length} въпроса`), 'всички уроци = всички въпроси');
  await page.getByRole('button', { name: /Изчисти/ }).click();
  await page.getByRole('button', { name: /Магнезий/ }).first().click();
  ok((await page.locator('main').innerText()).includes('6 въпроса'), 'един урок = 6 въпроса');
  await page.screenshot({ path: path.join(shots, 'exam-setup-lessons.png'), fullPage: true });
  await page.context().close();
}

/* 2) Смесен, 10 въпроса, веднага обратна връзка: 7 верни, 3 грешни */
{
  const page = await openExam();
  await page.getByRole('radio', { name: /10 въпроса/ }).click();
  await page.getByRole('button', { name: /Започни изпита/ }).click();
  await page.waitForSelector('[data-testid=question]');
  const seen = new Set();
  const plan = [true, true, false, true, true, false, true, true, false, true];
  for (let i = 0; i < 10; i++) {
    ok((await page.locator('main').innerText()).includes(`Въпрос ${i + 1} от 10`), `брояч ${i + 1}/10`);
    const opts = await optionTexts(page);
    ok(opts.length === 4 && new Set(opts).size === 4, 'четири различни отговора');
    const q = await answer(page, plan[i]);
    seen.add(q.id);
    const txt = await page.locator('main').innerText();
    ok(txt.includes(plan[i] ? 'Вярно!' : 'Не съвсем.'), `обратна връзка на въпрос ${i + 1}`);
    ok(txt.includes(q.why.slice(0, 40)), 'обяснението е показано');
    ok((await page.getByRole('link', { name: /Към урока/ }).count()) === 1, 'има връзка към урока');
    // заключен отговор: втори клик не променя нищо
    const r = await page.getByRole('radio').first();
    ok(await r.isDisabled(), 'отговорите са заключени след избор');
    if (i === 0) await page.screenshot({ path: path.join(shots, 'exam-feedback.png'), fullPage: true });
    await page.getByRole('button', { name: i === 9 ? /Покажи резултата/ : /Следващ въпрос/ }).click();
  }
  ok(seen.size === 10, '10 различни въпроса');
  await page.waitForSelector('[data-testid=score]');
  const score = (await page.getByTestId('score').innerText()).replace(/\s+/g, '');
  ok(score === '7/10', `резултат 7/10 (получен ${score})`);
  const body = await page.locator('main').innerText();
  ok(body.includes('70 %'), '70 %');
  ok((await page.locator('article').count()) === 3, 'прегледът показва 3 грешни');
  await page.screenshot({ path: path.join(shots, 'exam-result.png'), fullPage: true });
  await page.getByText('Покажи и верните').click();
  ok((await page.locator('article').count()) === 10, 'с „Покажи и верните“ – 10 карти');
  await page.getByText('Покажи и верните').click();
  // само грешните
  await page.getByRole('button', { name: /Само грешните \(3\)/ }).click();
  await page.waitForSelector('[data-testid=question]');
  ok((await page.locator('main').innerText()).includes('Въпрос 1 от 3'), 'повторение само на 3-те грешни');
  for (let i = 0; i < 3; i++) {
    await answer(page, true);
    await page.getByRole('button', { name: i === 2 ? /Покажи резултата/ : /Следващ въпрос/ }).click();
  }
  ok((await page.getByTestId('score').innerText()).replace(/\s+/g, '') === '3/3', 'повторените грешни – 3/3');
  ok((await page.locator('main').innerText()).includes('Всички отговори са верни'), 'съобщение при 100 %');
  ok((await page.locator('article').count()) === 0, 'няма карти при 100 %');
  await page.getByRole('button', { name: /Нов изпит/ }).click();
  ok(await page.getByRole('button', { name: /Започни изпита/ }).isVisible(), 'връщане към настройките');
  await page.context().close();
}

/* 3) По уроци (Магнезий): режим „проверка накрая“, смяна на избор, клавиши 1–4 */
{
  const page = await openExam();
  await page.getByRole('radio', { name: /По уроци/ }).click();
  await page.getByRole('button', { name: /Магнезий/ }).first().click();
  await page.getByText('Показвай верния отговор веднага').click();
  await page.getByRole('button', { name: /Започни изпита/ }).click();
  await page.waitForSelector('[data-testid=question]');
  for (let i = 0; i < 6; i++) {
    const q = byText.get(await questionText(page));
    ok(q.lesson === 'magnezii', 'само въпроси от избрания урок');
    ok(await page.getByRole('button', { name: /Следващ въпрос|Покажи резултата/ }).isDisabled(), 'следващ е забранен без отговор');
    const texts = await optionTexts(page);
    const correct = texts.findIndex((t) => t.includes(q.a));
    const wrong = texts.findIndex((_, k) => k !== correct);
    // първо грешен с клавиш, после поправка към верния – проверява смяната на избор
    await page.keyboard.press(String(wrong + 1));
    ok(!(await page.locator('main').innerText()).includes('Вярно!'), 'няма обратна връзка в режим на проверка');
    const radios = await page.getByRole('radio').all();
    ok((await radios[wrong].getAttribute('aria-checked')) === 'true', 'клавиш избира отговор');
    if (i < 5) { await radios[correct].click(); ok((await radios[correct].getAttribute('aria-checked')) === 'true', 'смяна на избора'); }
    else { /* последният остава грешен */ }
    await page.getByRole('button', { name: i === 5 ? /Покажи резултата/ : /Следващ въпрос/ }).click();
  }
  await page.waitForSelector('[data-testid=score]');
  ok((await page.getByTestId('score').innerText()).replace(/\s+/g, '') === '5/6', 'резултат 5/6 след смяна на избори');
  ok((await page.locator('article').count()) === 1, 'един грешен в прегледа');
  await page.context().close();
}

/* 4) Прекратяване */
{
  const page = await openExam();
  await page.getByRole('button', { name: /Започни изпита/ }).click();
  await page.waitForSelector('[data-testid=question]');
  await page.getByRole('button', { name: /^Прекрати$/ }).click();
  ok(await page.getByText('Да прекратя ли изпита').isVisible(), 'иска потвърждение');
  await page.getByRole('button', { name: /^Продължи$/ }).click();
  ok(await page.getByTestId('question').isVisible(), '„Продължи“ връща към въпроса');
  await page.getByRole('button', { name: /^Прекрати$/ }).click();
  await page.getByRole('button', { name: /Да, към настройките/ }).click();
  ok(await page.getByRole('button', { name: /Започни изпита/ }).isVisible(), 'прекратяване води към настройките');
  await page.context().close();
}

/* 5) Мобилен изглед: без хоризонтално превъртане + снимки */
{
  const page = await openExam({ width: 375, height: 800 });
  const over = async (m) => ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, `няма хоризонтално превъртане – ${m}`);
  await over('настройки');
  await page.getByRole('radio', { name: /По уроци/ }).click();
  await over('настройки по уроци');
  await page.getByRole('radio', { name: /Смесен/ }).click();
  await page.getByRole('button', { name: /Започни изпита/ }).click();
  await page.waitForSelector('[data-testid=question]');
  await over('въпрос');
  await answer(page, false);
  await over('въпрос с обратна връзка');
  await page.screenshot({ path: path.join(shots, 'exam-mobile-feedback.png'), fullPage: true });
  for (let i = 0; i < 20; i++) {
    if (i > 0) await answer(page, i % 4 !== 0);
    await page.getByRole('button', { name: i === 19 ? /Покажи резултата/ : /Следващ въпрос/ }).click();
  }
  await page.waitForSelector('[data-testid=score]');
  await over('резултат');
  await page.screenshot({ path: path.join(shots, 'exam-mobile-result.png'), fullPage: true });
  await page.context().close();
}

/* 6) Тъмна тема */
{
  const page = await openExam();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByRole('button', { name: /Започни изпита/ }).click();
  await page.waitForSelector('[data-testid=question]');
  await answer(page, false);
  await page.screenshot({ path: path.join(shots, 'exam-dark-feedback.png'), fullPage: false });
  await page.context().close();
}

await browser.close();
console.log(`Проверки: ${checks}, проблеми: ${problems.length}`);
problems.forEach((p) => console.log(' ', p));
process.exit(problems.length ? 1 : 0);
