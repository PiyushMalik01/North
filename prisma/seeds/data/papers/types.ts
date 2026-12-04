/** One multiple-choice question of a seeded practice paper. */
export interface SeedPaperChoice {
  kind: 'CHOICE';
  /** Slug of a topic in the paper's subject tree. */
  topic: string;
  prompt: string;
  /** Exactly four. */
  options: string[];
  /** Index of the correct option, from 0. */
  answer: number;
  /** Why the answer is right, one or two sentences. */
  explanation: string;
  marks: number;
}

/** One written question: the learner writes an answer, then marks it against the rubric. */
export interface SeedPaperWritten {
  kind: 'WRITTEN';
  /** Slug of a topic in the paper's subject tree. */
  topic: string;
  prompt: string;
  /** A full answer a student could compare theirs with. */
  modelAnswer: string;
  /** 3 to 5 marking points. */
  rubric: string[];
  marks: number;
}

export type SeedPaperQuestion = SeedPaperChoice | SeedPaperWritten;

/**
 * A North practice paper for one subject. It is seeded with source
 * NORTH_PRACTICE and is never presented as a real exam paper.
 */
export interface SeedPaper {
  /** Unique across all papers, for example `dsa-practice-1`. */
  slug: string;
  /** The subject tree slug, for example `dsa`. */
  subject: string;
  title: string;
  /** Time allowed for an online attempt. */
  minutes: number;
  /** In paper order: section A (choice) first, then section B (written). */
  questions: SeedPaperQuestion[];
}

/** The shape every seeded practice paper must have. The data test enforces it. */
export const PAPER_SHAPE = { choice: 12, choiceMarks: 1, written: 4, writtenMarks: 7, minutes: 60 } as const;
