export interface SeedChoiceQuestion {
  /** Stable key, unique across the whole bank: `<skill-slug>:q01` ... */
  key: string;
  /** QUIZ = think it through. RAPID_FIRE = one-glance recall, answerable in about 10 seconds. */
  kind: 'QUIZ' | 'RAPID_FIRE';
  prompt: string;
  /** Exactly four options. */
  options: [string, string, string, string];
  /** Index of the correct option. */
  answer: 0 | 1 | 2 | 3;
  /** One sentence shown after grading: why the answer is right. */
  explanation: string;
}

export interface SeedReasoningQuestion {
  /** `<skill-slug>:r01` ... */
  key: string;
  /** An open task the student answers in their own words, in 80 to 250 words. */
  prompt: string;
  /** 3 to 5 things a strong answer must show. Used by a grader, never shown before grading. */
  rubric: string[];
}

export interface SkillQuestionSet {
  /** SkillNode slug from the curriculum. */
  skill: string;
  choice: SeedChoiceQuestion[];
  reasoning: SeedReasoningQuestion[];
}

/** Practice-only questions for daily cards. Never part of the graded test bank. */
export interface PracticeQuestionSet {
  /** SkillNode slug from the curriculum. */
  skill: string;
  /** Keys are `<skill-slug>:p01` ... `p06`: three QUIZ and three RAPID_FIRE. */
  choice: SeedChoiceQuestion[];
}
