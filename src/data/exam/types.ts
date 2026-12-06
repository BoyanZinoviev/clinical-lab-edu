/**
 * Въпрос за изпита. Всички въпроси са само върху материала в уроците.
 * `quote` е точен откъс (без форматиране) от съдържанието на урока `lesson` – скриптът scripts/verify-exam.mjs проверява,
 * че откъсът наистина съществува, така че няма въпрос извън съдържанието на сайта.
 */
export interface ExamDraft {
  /** Въпросът. */
  q: string;
  /** Верен отговор. */
  a: string;
  /** Три неверни, но правдоподобни отговора. */
  w: [string, string, string];
  /** Кратко обяснение, показвано след отговора. */
  why: string;
  /** Точен откъс от съответния урок, на който се основава въпросът. */
  quote: string;
}

export interface ExamQuestion extends ExamDraft {
  id: string;
  /** Идентификатор на урока (id в src/data/topics.ts). */
  lesson: string;
}
