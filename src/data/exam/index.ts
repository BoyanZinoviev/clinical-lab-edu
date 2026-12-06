import { bank1 } from './bank1';
import { bank2 } from './bank2';
import { bank3 } from './bank3';
import type { ExamDraft, ExamQuestion } from './types';

export type { ExamQuestion } from './types';

const banks: Record<string, ExamDraft[]> = { ...bank1, ...bank2, ...bank3 };

/** Всички въпроси на изпита, с идентификатор и урок. Редът следва реда на уроците в банките. */
export const examQuestions: ExamQuestion[] = Object.entries(banks).flatMap(([lesson, list]) =>
  list.map((d, i) => ({ ...d, id: `${lesson}-${i + 1}`, lesson })),
);

export function questionsOf(lesson: string): ExamQuestion[] {
  return examQuestions.filter((q) => q.lesson === lesson);
}
