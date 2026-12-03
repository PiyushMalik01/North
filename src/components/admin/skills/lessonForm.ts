import type { AdminLesson } from '@/lib/skills/admin';
import type { LessonOrigin, LessonType } from '@/lib/skills/types';

export const EMPTY_LESSON = {
  title: '',
  type: 'article' as LessonType,
  url: '',
  body: '',
  source: '',
  minutes: 10,
  origin: 'CURATED' as LessonOrigin,
  status: 'PUBLISHED' as AdminLesson['status'],
  explainPrompt: '',
  modelAnswer: '',
  explainRubric: '',
  cpPrompt: '',
  cpOptions: ['', '', '', ''],
  cpAnswer: 0,
  cpExplanation: '',
};

export type LessonForm = typeof EMPTY_LESSON;

export const lessonToForm = (l: AdminLesson): LessonForm => ({
  title: l.title,
  type: l.type,
  url: l.url ?? '',
  body: l.body ?? '',
  source: l.source ?? '',
  minutes: l.minutes,
  origin: l.origin,
  status: l.status,
  explainPrompt: l.explainPrompt ?? '',
  modelAnswer: l.modelAnswer ?? '',
  explainRubric: l.explainRubric.join('\n'),
  cpPrompt: l.checkpoint?.prompt ?? '',
  cpOptions: l.checkpoint?.options ?? ['', '', '', ''],
  cpAnswer: l.checkpoint?.answerIndex ?? 0,
  cpExplanation: l.checkpoint?.explanation ?? '',
});

/** Empty text fields go to the server as null, so a cleared box clears the value. */
export const formToData = (f: LessonForm) => ({
  title: f.title,
  type: f.type,
  url: f.url.trim() || null,
  body: f.body.trim() || null,
  source: f.source.trim() || null,
  minutes: f.minutes,
  origin: f.origin,
  status: f.status,
  explainPrompt: f.explainPrompt.trim() || null,
  modelAnswer: f.modelAnswer.trim() || null,
  explainRubric: f.explainRubric
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean),
  // An empty question removes the checkpoint.
  checkpoint: f.cpPrompt.trim()
    ? {
        prompt: f.cpPrompt,
        options: f.cpOptions,
        answerIndex: f.cpAnswer,
        explanation: f.cpExplanation.trim() || null,
      }
    : null,
});
