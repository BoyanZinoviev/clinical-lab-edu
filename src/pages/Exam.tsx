import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/ui/Icon';
import { Link } from '../components/ui/Link';
import { Segmented, Toggle } from '../components/ui/Controls';
import { AdSlot } from '../components/ui/AdSlot';
import { examQuestions, type ExamQuestion } from '../data/exam';
import { topics } from '../data/topics';

/* ───────── Помощни функции ───────── */
type Mode = 'mixed' | 'lessons';
type Phase = 'setup' | 'quiz' | 'result';

interface Item {
  q: ExamQuestion;
  /** Подредба на отговорите за този опит. */
  options: string[];
  correct: number;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildItems(pool: ExamQuestion[]): Item[] {
  return shuffle(pool).map((q) => {
    const options = shuffle([q.a, ...q.w]);
    return { q, options, correct: options.indexOf(q.a) };
  });
}

const topicById = new Map(topics.map((t) => [t.id, t]));
const lessonCounts = new Map<string, number>();
for (const q of examQuestions) lessonCounts.set(q.lesson, (lessonCounts.get(q.lesson) ?? 0) + 1);

const LETTERS = ['А', 'Б', 'В', 'Г'];
const LENGTHS = [10, 20, 30] as const;

function verdict(pct: number): { title: string; text: string } {
  if (pct >= 90) return { title: 'Отлично познаване на материала', text: 'Почти всичко е усвоено. Прегледай внимателно единичните грешки по-долу.' };
  if (pct >= 75) return { title: 'Много добър резултат', text: 'Основните идеи са ясни. Върни се към уроците на въпросите, на които сгреши.' };
  if (pct >= 60) return { title: 'Добра основа', text: 'Част от материала има нужда от преговор. Обясненията по-долу и връзките към уроците ще помогнат.' };
  return { title: 'Препоръчваме да преговориш уроците', text: 'Прочети отново уроците, на които имаш най-много грешки, и опитай пак – въпросите се разбъркват при всеки опит.' };
}

/* ───────── Страница ───────── */
export default function Exam() {
  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<Mode>('mixed');
  const [length, setLength] = useState<number>(20);
  const [selected, setSelected] = useState<string[]>([]);
  const [instant, setInstant] = useState(true);

  const [items, setItems] = useState<Item[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);

  const pool = useMemo(
    () => (mode === 'mixed' ? examQuestions : examQuestions.filter((q) => selected.includes(q.lesson))),
    [mode, selected],
  );
  const total = mode === 'mixed' ? Math.min(length, pool.length) : pool.length;

  /* При смяна на етап – връщане в началото и фокус върху заглавието (за екранни четци); не и при първото показване */
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    headingRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const start = useCallback(
    (source: ExamQuestion[], count?: number) => {
      const built = buildItems(source);
      const chosen = count ? built.slice(0, count) : built;
      setItems(chosen);
      setAnswers(chosen.map(() => null));
      setIndex(0);
      setConfirmLeave(false);
      setShowAll(false);
      setPhase('quiz');
    },
    [],
  );

  const answer = useCallback(
    (choice: number) => {
      setAnswers((prev) => {
        if (instant && prev[index] !== null) return prev; // при веднага обратна връзка отговорът е окончателен
        const next = [...prev];
        next[index] = choice;
        return next;
      });
    },
    [index, instant],
  );

  const goNext = useCallback(() => {
    if (answers[index] === null) return;
    if (index + 1 >= items.length) setPhase('result');
    else setIndex(index + 1);
  }, [answers, index, items.length]);

  /* Клавиши 1–4 избират отговор; Enter в областта на въпроса отива напред */
  useEffect(() => {
    if (phase !== 'quiz') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (/^[1-4]$/.test(e.key)) {
        const n = Number(e.key) - 1;
        if (n < (items[index]?.options.length ?? 0)) answer(n);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, items, index, answer]);

  const toggleLesson = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  /* ───────── Резултат ───────── */
  const correctCount = items.reduce((n, it, i) => n + (answers[i] === it.correct ? 1 : 0), 0);
  const pct = items.length ? Math.round((correctCount / items.length) * 100) : 0;
  const wrongItems = items.filter((it, i) => answers[i] !== it.correct);

  const byLesson = useMemo(() => {
    const m = new Map<string, { ok: number; all: number }>();
    items.forEach((it, i) => {
      const e = m.get(it.q.lesson) ?? { ok: 0, all: 0 };
      e.all += 1;
      if (answers[i] === it.correct) e.ok += 1;
      m.set(it.q.lesson, e);
    });
    return [...m.entries()].sort((a, b) => a[1].ok / a[1].all - b[1].ok / b[1].all);
  }, [items, answers]);

  /* ───────── Изглед ───────── */
  return (
    <div className="fade-up space-y-6">
      <header className="card p-6 sm:p-8">
        <p className="eyebrow !m-0">Проверка на знанията</p>
        <h1 ref={headingRef} tabIndex={-1} className="!mb-2 !mt-1 text-[1.9rem] font-extrabold text-ink outline-none">
          Изпит
        </h1>
        <p className="!m-0 max-w-3xl text-[1rem] leading-relaxed text-muted">
          Провери какво си научил. Всички въпроси са с по един верен отговор от четири и са{' '}
          <strong className="text-ink">само върху материала от уроците в този сайт</strong> – няма нищо извън него. След всеки
          отговор виждаш обяснение и връзка към урока, откъдето е въпросът.
        </p>
      </header>

      {phase === 'setup' && (
        <>
          <section className="card flex flex-col gap-6 p-6 sm:p-8" aria-labelledby="setup-h">
            <h2 id="setup-h" className="!m-0 text-[1.25rem] font-extrabold text-ink">
              Настройки на изпита
            </h2>

            <div className="space-y-2">
              <p className="!m-0 text-sm font-semibold text-ink">Вид изпит</p>
              <Segmented<Mode>
                label="Вид изпит"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'mixed', label: 'Смесен', sub: 'въпроси от всички уроци' },
                  { value: 'lessons', label: 'По уроци', sub: 'избираш един или повече' },
                ]}
              />
            </div>

            {mode === 'mixed' ? (
              <div className="space-y-2">
                <p className="!m-0 text-sm font-semibold text-ink">Брой въпроси</p>
                <Segmented<string>
                  label="Брой въпроси"
                  size="sm"
                  value={String(length)}
                  onChange={(v) => setLength(Number(v))}
                  options={[
                    ...LENGTHS.map((n) => ({ value: String(n), label: `${n} въпроса` })),
                    { value: String(examQuestions.length), label: `Всички (${examQuestions.length})` },
                  ]}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="!m-0 text-sm font-semibold text-ink">Уроци в изпита</p>
                  <div className="flex gap-2">
                    <button type="button" className="btn !min-h-0 !py-1 text-sm" onClick={() => setSelected(topics.map((t) => t.id))}>
                      Избери всички
                    </button>
                    <button type="button" className="btn btn-ghost !min-h-0 !py-1 text-sm" onClick={() => setSelected([])}>
                      Изчисти
                    </button>
                  </div>
                </div>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {topics.map((t) => {
                    const on = selected.includes(t.id);
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleLesson(t.id)}
                          className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                            on ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-surface text-muted hover:border-accent/50 hover:text-ink'
                          }`}
                        >
                          <span
                            aria-hidden
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${on ? 'border-accent bg-accent text-white' : 'border-line'}`}
                          >
                            {on && <Icon name="check" size={14} />}
                          </span>
                          <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{t.shortTitle}</span>
                          <span className="shrink-0 text-xs opacity-80">{lessonCounts.get(t.id) ?? 0} въпр.</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="space-y-1.5">
              <Toggle id="instant" label="Показвай верния отговор веднага след избора" checked={instant} onChange={setInstant} />
              <p className="!m-0 pl-[3.4rem] text-sm text-muted">
                {instant
                  ? 'Режим за учене: след всеки отговор виждаш обяснение. Отговорът не може да се променя.'
                  : 'Режим за проверка: обясненията се показват накрая. До преминаване към следващия въпрос можеш да смениш избора си.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <button
                type="button"
                className="btn btn-primary"
                disabled={pool.length === 0}
                onClick={() => start(pool, mode === 'mixed' ? total : undefined)}
              >
                <Icon name="play" size={18} /> Започни изпита
              </button>
              <span className="text-sm text-muted" aria-live="polite">
                {pool.length === 0 ? 'Избери поне един урок.' : `${total} ${total === 1 ? 'въпрос' : 'въпроса'}`}
              </span>
            </div>
          </section>

          <section className="card p-5 sm:p-6" aria-labelledby="how-h">
            <h2 id="how-h" className="!m-0 text-[1.1rem] font-bold text-ink">
              Как работи
            </h2>
            <ul className="!mb-0 !mt-2 list-disc space-y-1.5 pl-5 text-[0.95rem] leading-relaxed text-muted">
              <li>Въпросите и отговорите се разбъркват при всеки опит.</li>
              <li>С клавишите 1–4 можеш да избираш отговор.</li>
              <li>Резултатът не се записва никъде – няма регистрация и данни за потребителя.</li>
            </ul>
          </section>

          <AdSlot name="exam" />
        </>
      )}

      {phase === 'quiz' && items[index] && (
        <QuizCard
          item={items[index]}
          index={index}
          count={items.length}
          picked={answers[index]}
          instant={instant}
          onPick={answer}
          onNext={goNext}
          confirmLeave={confirmLeave}
          setConfirmLeave={setConfirmLeave}
          onLeave={() => setPhase('setup')}
          answeredCount={answers.filter((a) => a !== null).length}
        />
      )}

      {phase === 'result' && (
        <>
          <section className="card p-6 sm:p-8" aria-labelledby="res-h">
            <p className="eyebrow !m-0">Резултат</p>
            <h2 id="res-h" className="!mb-1 !mt-1 text-[1.4rem] font-extrabold text-ink">
              {verdict(pct).title}
            </h2>
            <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
              <p className="!m-0 text-[2.6rem] font-extrabold leading-none text-ink" data-testid="score">
                {correctCount}
                <span className="text-[1.5rem] font-bold text-muted"> / {items.length}</span>
              </p>
              <p className="!m-0 pb-1 text-[1.25rem] font-bold text-accent">{pct} %</p>
            </div>
            <div
              className="mt-4 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-surface2"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label="Процент верни отговори"
            >
              <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
            <p className="!mb-0 !mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{verdict(pct).text}</p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary" onClick={() => start(items.map((i) => i.q))}>
                <Icon name="restart" size={18} /> Повтори същите въпроси
              </button>
              {wrongItems.length > 0 && (
                <button type="button" className="btn" onClick={() => start(wrongItems.map((i) => i.q))}>
                  <Icon name="target" size={18} /> Само грешните ({wrongItems.length})
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => setPhase('setup')}>
                Нов изпит
              </button>
            </div>
          </section>

          <section className="card p-6 sm:p-8" aria-labelledby="by-h">
            <h2 id="by-h" className="!m-0 text-[1.15rem] font-extrabold text-ink">
              Резултат по уроци
            </h2>
            <ul className="!mb-0 !mt-3 space-y-3">
              {byLesson.map(([id, r]) => {
                const t = topicById.get(id);
                const p = Math.round((r.ok / r.all) * 100);
                return (
                  <li key={id} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_9rem_4.5rem]">
                    <span className="min-w-0 text-sm font-semibold text-ink">
                      {t ? (
                        <Link to={t.path} className="text-ink underline decoration-line underline-offset-2 hover:text-accent">
                          {t.shortTitle}
                        </Link>
                      ) : (
                        id
                      )}
                    </span>
                    <span className="h-2 overflow-hidden rounded-full bg-surface2" aria-hidden>
                      <span className={`block h-full rounded-full ${p === 100 ? 'bg-ok' : p >= 50 ? 'bg-accent' : 'bg-bad'}`} style={{ width: `${p}%` }} />
                    </span>
                    <span className="text-sm tabular-nums text-muted">
                      {r.ok} / {r.all}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <AdSlot name="exam" />

          <section className="space-y-4" aria-labelledby="rev-h">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="rev-h" className="!m-0 text-[1.15rem] font-extrabold text-ink">
                {showAll ? 'Преглед на всички въпроси' : wrongItems.length ? 'Преглед на грешните отговори' : 'Всички отговори са верни'}
              </h2>
              {items.length > 0 && wrongItems.length > 0 && (
                <Toggle id="show-all" label="Покажи и верните" checked={showAll} onChange={setShowAll} />
              )}
            </div>
            {items.map((it, i) => {
              const ok = answers[i] === it.correct;
              if (ok && !showAll) return null;
              return <ReviewCard key={it.q.id} n={i + 1} item={it} picked={answers[i]} />;
            })}
          </section>
        </>
      )}
    </div>
  );
}

/* ───────── Карта на въпроса ───────── */
function QuizCard({
  item,
  index,
  count,
  picked,
  instant,
  onPick,
  onNext,
  confirmLeave,
  setConfirmLeave,
  onLeave,
  answeredCount,
}: {
  item: Item;
  index: number;
  count: number;
  picked: number | null;
  instant: boolean;
  onPick: (i: number) => void;
  onNext: () => void;
  confirmLeave: boolean;
  setConfirmLeave: (v: boolean) => void;
  onLeave: () => void;
  answeredCount: number;
}) {
  const topic = topicById.get(item.q.lesson);
  const locked = instant && picked !== null;
  const last = index + 1 >= count;
  const pctDone = Math.round((answeredCount / count) * 100);

  return (
    <section className="card p-6 sm:p-8" aria-labelledby="q-h">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="!m-0 text-sm font-semibold text-muted" id="q-h">
          Въпрос <span className="text-ink">{index + 1}</span> от {count}
        </p>
        {topic && (
          <span className="chip" title={topic.title}>
            <Icon name={topic.icon} size={14} /> {topic.shortTitle}
          </span>
        )}
      </div>
      <div
        className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-surface2"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuenow={answeredCount}
        aria-label="Напредък в изпита"
      >
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pctDone}%` }} />
      </div>

      <h2 className="!mb-4 !mt-0 text-[1.2rem] font-bold leading-snug text-ink" data-testid="question">
        {item.q.q}
      </h2>

      <div role="radiogroup" aria-label="Отговори" className="space-y-2.5">
        {item.options.map((opt, i) => {
          const isPicked = picked === i;
          const isCorrect = i === item.correct;
          let cls = 'border-line bg-surface text-ink hover:border-accent/60 hover:bg-surface2';
          if (locked) {
            if (isCorrect) cls = 'border-ok bg-ok/10 text-ink';
            else if (isPicked) cls = 'border-bad bg-bad/10 text-ink';
            else cls = 'border-line bg-surface text-muted opacity-80';
          } else if (isPicked) cls = 'border-accent bg-accent-soft text-ink shadow-sm';
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={locked}
              onClick={() => onPick(i)}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors disabled:cursor-default ${cls}`}
            >
              <span
                aria-hidden
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-surface2 text-xs font-bold text-muted"
              >
                {LETTERS[i]}
              </span>
              <span className="min-w-0 flex-1 text-[0.98rem] leading-relaxed">{opt}</span>
              {locked && isCorrect && (
                <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-ok">
                  <Icon name="check" size={16} /> Верен
                </span>
              )}
              {locked && isPicked && !isCorrect && (
                <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-bad">
                  <Icon name="alert" size={16} /> Грешен
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div aria-live="polite">
        {locked && (
          <div className="mt-4 rounded-xl border border-line bg-surface2 p-4">
            <p className="!m-0 text-sm font-bold text-ink">{picked === item.correct ? 'Вярно!' : 'Не съвсем.'}</p>
            <p className="!mb-0 !mt-1 text-[0.95rem] leading-relaxed text-muted">{item.q.why}</p>
            {topic && (
              <p className="!mb-0 !mt-2 text-sm">
                <Link to={topic.path} className="inline-flex items-center gap-1.5 font-semibold text-accent underline underline-offset-2">
                  <Icon name="book" size={15} /> Към урока: {topic.shortTitle}
                </Link>
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        {confirmLeave ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Да прекратя ли изпита? Резултатът няма да се запази.</span>
            <button type="button" className="btn !min-h-0 !py-1" onClick={onLeave}>
              Да, към настройките
            </button>
            <button type="button" className="btn btn-ghost !min-h-0 !py-1" onClick={() => setConfirmLeave(false)}>
              Продължи
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmLeave(true)}>
            Прекрати
          </button>
        )}
        <button type="button" className="btn btn-primary" disabled={picked === null} onClick={onNext}>
          {last ? 'Покажи резултата' : 'Следващ въпрос'} <Icon name="arrowRight" size={18} />
        </button>
      </div>
    </section>
  );
}

/* ───────── Преглед на отговор ───────── */
function ReviewCard({ n, item, picked }: { n: number; item: Item; picked: number | null }) {
  const topic = topicById.get(item.q.lesson);
  const ok = picked === item.correct;
  return (
    <article className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`!m-0 flex items-center gap-1.5 text-sm font-bold ${ok ? 'text-ok' : 'text-bad'}`}>
          <Icon name={ok ? 'check' : 'alert'} size={16} /> Въпрос {n} – {ok ? 'верен отговор' : 'грешен отговор'}
        </p>
        {topic && <span className="chip">{topic.shortTitle}</span>}
      </div>
      <h3 className="!mb-3 !mt-2 text-[1.05rem] font-bold leading-snug text-ink">{item.q.q}</h3>
      <dl className="!m-0 space-y-2 text-[0.95rem] leading-relaxed">
        {!ok && (
          <div className="rounded-lg border border-bad/40 bg-bad/10 px-3 py-2">
            <dt className="text-xs font-bold uppercase tracking-wide text-bad">Твоят отговор</dt>
            <dd className="!m-0 text-ink">{picked === null ? 'Няма отговор' : item.options[picked]}</dd>
          </div>
        )}
        <div className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2">
          <dt className="text-xs font-bold uppercase tracking-wide text-ok">Верен отговор</dt>
          <dd className="!m-0 text-ink">{item.q.a}</dd>
        </div>
      </dl>
      <p className="!mb-0 !mt-3 text-[0.95rem] leading-relaxed text-muted">{item.q.why}</p>
      {topic && (
        <p className="!mb-0 !mt-2 text-sm">
          <Link to={topic.path} className="inline-flex items-center gap-1.5 font-semibold text-accent underline underline-offset-2">
            <Icon name="book" size={15} /> Към урока: {topic.shortTitle}
          </Link>
        </p>
      )}
    </article>
  );
}
