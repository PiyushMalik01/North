/** Pure state logic for the past-paper editor. Limits mirror `schemas.ts`. */

export type Kind = 'CHOICE' | 'WRITTEN';
export type Source = 'NORTH_PRACTICE' | 'COLLEGE_EXAM';

export interface QForm {
  /** Client-only identity, stable across moves; the server id once it exists. */
  key: string;
  id?: string;
  kind: Kind;
  prompt: string;
  marks: string;
  skillId: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  rubric: string[];
}

export interface PForm {
  title: string;
  source: Source;
  year: string;
  term: string;
  sourceUrl: string;
  minutes: string;
  published: boolean;
  questions: QForm[];
}

export interface SavedQuestion {
  id: string;
  kind: Kind;
  prompt: string;
  options: string[];
  answerIndex: number | null;
  explanation: string | null;
  rubric: string[];
  marks: number;
  skillId: string | null;
}

export interface SavedPaper {
  title: string;
  source: Source;
  year: number | null;
  term: string | null;
  sourceUrl: string | null;
  minutes: number;
  published: boolean;
  questions: SavedQuestion[];
}

export const LIMITS = { options: [2, 6], rubric: 8, questions: 100 } as const;

let counter = 0;
const nextKey = () => `new-${++counter}`;

export function emptyQuestion(): QForm {
  return {
    key: nextKey(), kind: 'CHOICE', prompt: '', marks: '1', skillId: '',
    options: ['', ''], answerIndex: 0, explanation: '', rubric: [],
  };
}

export const emptyPaper = (): PForm => ({
  title: '', source: 'NORTH_PRACTICE', year: '', term: '', sourceUrl: '', minutes: '60', published: false, questions: [],
});

export function fromPaper(p: SavedPaper): PForm {
  return {
    title: p.title, source: p.source, year: p.year == null ? '' : String(p.year), term: p.term ?? '',
    sourceUrl: p.sourceUrl ?? '', minutes: String(p.minutes), published: p.published,
    questions: p.questions.map((q) => ({
      key: q.id, id: q.id, kind: q.kind, prompt: q.prompt, marks: String(q.marks), skillId: q.skillId ?? '',
      options: q.kind === 'CHOICE' ? q.options : ['', ''], answerIndex: q.answerIndex ?? 0,
      explanation: q.explanation ?? '', rubric: q.kind === 'WRITTEN' ? q.rubric : [],
    })),
  };
}

export function addQuestion(f: PForm): PForm {
  return f.questions.length >= LIMITS.questions ? f : { ...f, questions: [...f.questions, emptyQuestion()] };
}

export const removeQuestion = (f: PForm, i: number): PForm => ({ ...f, questions: f.questions.filter((_, j) => j !== i) });

export function moveQuestion(f: PForm, i: number, by: -1 | 1): PForm {
  const j = i + by;
  if (j < 0 || j >= f.questions.length) return f;
  const questions = [...f.questions];
  [questions[i], questions[j]] = [questions[j], questions[i]];
  return { ...f, questions };
}

/** Switching kind drops the fields of the old kind, so a choice never keeps a rubric and a written never keeps a key. */
export function setKind(q: QForm, kind: Kind): QForm {
  if (q.kind === kind) return q;
  return kind === 'CHOICE'
    ? { ...q, kind, options: ['', ''], answerIndex: 0, rubric: [] }
    : { ...q, kind, options: [], answerIndex: 0, rubric: [''] };
}

/** Removing an option keeps the marked answer on the same text where possible. */
export function removeOption(q: QForm, i: number): QForm {
  if (q.options.length <= LIMITS.options[0]) return q;
  // Removing the keyed option leaves no key (-1): the author must mark one again.
  const answerIndex = i < q.answerIndex ? q.answerIndex - 1 : i === q.answerIndex ? -1 : q.answerIndex;
  return { ...q, options: q.options.filter((_, j) => j !== i), answerIndex };
}

export function toBody(f: PForm) {
  const year = f.year.trim();
  return {
    title: f.title.trim(), source: f.source,
    year: f.source === 'COLLEGE_EXAM' && year ? Number(year) : null,
    term: f.source === 'COLLEGE_EXAM' && f.term.trim() ? f.term.trim() : null,
    sourceUrl: f.sourceUrl.trim() || null, minutes: Number(f.minutes), published: f.published,
    questions: f.questions.map((q) => {
      const base = {
        ...(q.id ? { id: q.id } : {}), prompt: q.prompt.trim(), marks: Number(q.marks), skillId: q.skillId || null,
      };
      return q.kind === 'CHOICE'
        ? { ...base, kind: 'CHOICE' as const, options: q.options.map((o) => o.trim()), answerIndex: q.answerIndex, explanation: q.explanation.trim() || null }
        : { ...base, kind: 'WRITTEN' as const, explanation: q.explanation.trim(), rubric: q.rubric.map((r) => r.trim()) };
    }),
  };
}

export const isDirty = (a: PForm, b: PForm) => JSON.stringify(a) !== JSON.stringify(b);

const isInt = (s: string, min: number, max: number) => /^\d+$/.test(s.trim()) && Number(s) >= min && Number(s) <= max;

/** First problem the server would refuse, in plain words, or null. */
export function validate(f: PForm): string | null {
  if (!f.title.trim()) return 'Give the paper a title.';
  if (!isInt(f.minutes, 1, 600)) return 'Minutes must be a whole number from 1 to 600.';
  if (f.source === 'COLLEGE_EXAM' && f.year.trim() && !isInt(f.year, 1950, 2100)) return 'The year must be between 1950 and 2100.';
  if (f.sourceUrl.trim() && !/^https:\/\//i.test(f.sourceUrl.trim())) return 'The link to the original must be a full https link.';
  if (f.published && f.questions.length === 0) return 'A paper with no questions cannot be published.';
  for (const [i, q] of f.questions.entries()) {
    const at = `Question ${i + 1}: `;
    if (!q.prompt.trim()) return `${at}write the question.`;
    if (!isInt(q.marks, 1, 100)) return `${at}marks must be a whole number from 1 to 100.`;
    if (q.kind === 'CHOICE') {
      const opts = q.options.map((o) => o.trim());
      if (q.options.length < LIMITS.options[0] || q.options.length > LIMITS.options[1]) return `${at}use 2 to 6 options.`;
      if (opts.some((o) => !o)) return `${at}fill in every option or remove the empty ones.`;
      if (new Set(opts).size !== opts.length) return `${at}options must be different from each other.`;
      if (q.answerIndex < 0 || q.answerIndex >= opts.length) return `${at}mark the correct option.`;
    } else {
      if (!q.explanation.trim()) return `${at}add a model explanation.`;
      if (q.rubric.length === 0 || q.rubric.some((r) => !r.trim())) return `${at}add at least one rubric point and fill in each one.`;
    }
  }
  return null;
}

/**
 * After a save: the form keeps whatever was typed meanwhile, new questions take their server ids
 * (matched by position in what was sent), and the baseline is what the server now holds.
 */
export function applySaved(current: PForm, sent: PForm, saved: SavedPaper): { form: PForm; baseline: PForm } {
  const ids = new Map<string, string>();
  sent.questions.forEach((q, i) => {
    const id = saved.questions[i]?.id;
    if (!q.id && id) ids.set(q.key, id);
  });
  const withId = (q: QForm): QForm => (ids.has(q.key) ? { ...q, id: ids.get(q.key) } : q);
  return { form: { ...current, questions: current.questions.map(withId) }, baseline: { ...sent, questions: sent.questions.map(withId) } };
}
