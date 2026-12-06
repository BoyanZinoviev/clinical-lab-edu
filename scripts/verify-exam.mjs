/**
 * Проверка на банката с въпроси за изпита.
 * 1) Структура: 4 различни отговора, верният не се повтаря, непразни полета.
 * 2) Покритие: всеки урок има въпроси.
 * 3) Основно правило: всеки въпрос има точен откъс (`quote`) от съдържанието на своя урок – така няма въпрос извън сайта.
 * Аргумент --suggest показва най-близките изречения от урока за откъси, които не са намерени.
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const suggest = process.argv.includes('--suggest');
const esbuild = (await import(pathToFileURL('/opt/npm-tools/node_modules/esbuild/lib/main.js').href)).default;
await mkdir('/tmp/ve', { recursive: true });
await writeFile(
  '/tmp/ve/entry.ts',
  `export { contentById } from '${root}/src/data/content/index';\nexport { examQuestions } from '${root}/src/data/exam/index';\nexport { topics } from '${root}/src/data/topics';\n`,
);
await esbuild.build({ entryPoints: ['/tmp/ve/entry.ts'], bundle: true, outfile: '/tmp/ve/bundle.mjs', format: 'esm', platform: 'node', logLevel: 'error' });
const { contentById, examQuestions, topics } = await import('file:///tmp/ve/bundle.mjs?' + Date.now());

let bad = 0;
const fail = (m) => { bad++; console.log('ГРЕШКА:', m); };

const strip = (s) =>
  s
    .replace(/\{\{([^|{}]+)\|([^{}]*)\}\}/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
/** Версия, в която обяснението от {{термин|обяснение}} също е част от текста. */
const stripFull = (s) =>
  s
    .replace(/\{\{([^|{}]+)\|([^{}]*)\}\}/g, '$1 ($2)')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function strings(node, out = []) {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach((n) => strings(n, out));
  else if (node && typeof node === 'object') Object.values(node).forEach((n) => strings(n, out));
  return out;
}

const corpus = {};
for (const [id, c] of Object.entries(contentById)) {
  const all = strings(c);
  corpus[id] = {
    plain: all.map(strip),
    full: all.map(stripFull),
  };
}
const norm = (s) => s.replace(/\s+/g, ' ').trim();

const lessonIds = topics.map((t) => t.id);
const perLesson = {};
for (const q of examQuestions) {
  perLesson[q.lesson] = (perLesson[q.lesson] ?? 0) + 1;
  if (!lessonIds.includes(q.lesson)) fail(`${q.id}: непознат урок ${q.lesson}`);
  const opts = [q.a, ...q.w];
  if (opts.some((o) => !o || !o.trim())) fail(`${q.id}: празен отговор`);
  if (new Set(opts.map((o) => o.trim().toLowerCase())).size !== 4) fail(`${q.id}: отговорите не са 4 различни`);
  if (!q.q?.trim() || !q.why?.trim() || !q.quote?.trim()) fail(`${q.id}: липсва въпрос/обяснение/откъс`);
  if (/\*\*|\{\{/.test([q.q, q.why, ...opts].join(' '))) fail(`${q.id}: форматиране в текст на въпроса`);
  const c = corpus[q.lesson];
  if (!c) { fail(`${q.id}: няма съдържание за ${q.lesson}`); continue; }
  const quote = norm(q.quote);
  const found = c.plain.some((s) => s.includes(quote)) || c.full.some((s) => s.includes(quote));
  if (!found) {
    fail(`${q.id}: откъсът не е в урока „${q.lesson}“: «${quote}»`);
    if (suggest) {
      const words = new Set(quote.toLowerCase().split(/[^\p{L}\p{N}₀-₉⁰-⁹⁺⁻]+/u).filter((w) => w.length > 2));
      const scored = [];
      for (const s of c.plain) {
        for (const sent of s.split(/(?<=[.;:!?])\s+/)) {
          const sw = new Set(sent.toLowerCase().split(/[^\p{L}\p{N}₀-₉⁰-⁹⁺⁻]+/u));
          let hit = 0; words.forEach((w) => sw.has(w) && hit++);
          if (hit) scored.push([hit / (words.size + 1), sent]);
        }
      }
      scored.sort((a, b) => b[0] - a[0]);
      scored.slice(0, 3).forEach(([sc, t]) => console.log(`    ~${sc.toFixed(2)} ${t.slice(0, 220)}`));
    }
  }
}
for (const id of lessonIds) {
  const n = perLesson[id] ?? 0;
  console.log(`${n >= 6 ? 'ok    ' : 'ГРЕШКА'} ${id}: ${n} въпроса`);
  if (n < 6) bad++;
}
const ids = examQuestions.map((q) => q.id);
if (new Set(ids).size !== ids.length) fail('повтарящи се идентификатори');
console.log(`\nОбщо въпроси: ${examQuestions.length}; грешки: ${bad}`);
process.exit(bad ? 1 : 0);
