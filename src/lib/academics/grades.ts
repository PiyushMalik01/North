/**
 * Grade arithmetic for the academics hub.
 *
 * Pure and shared by the server, the Chart zone and the dashboard, so every
 * surface shows the same SGPA and CGPA for the same rows.
 *
 * The scale is the 10-point letter scale most Indian universities use under
 * CBCS. Ungraded (ongoing) subjects are left out of both averages, and so are
 * their credits, because counting them would drag the average toward zero.
 */

export const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F'] as const;
export type Grade = (typeof GRADES)[number];

export const GRADE_POINTS: Record<Grade, number> = {
  O: 10,
  'A+': 9,
  A: 8,
  'B+': 7,
  B: 6,
  C: 5,
  P: 4,
  F: 0,
};

export function isGrade(value: unknown): value is Grade {
  return typeof value === 'string' && (GRADES as readonly string[]).includes(value);
}

export interface GradedRow {
  credits: number;
  grade: string | null;
}

export interface GpaSummary {
  /** Credit-weighted grade point average, or null when nothing is graded yet. */
  gpa: number | null;
  /** Credits across every row, graded or not. */
  totalCredits: number;
  /** Credits that count toward the average. */
  gradedCredits: number;
  /** Credits passed (graded above F). */
  earnedCredits: number;
  gradedCount: number;
}

/** Round to two decimals the way a marksheet prints it. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function summarize(rows: readonly GradedRow[]): GpaSummary {
  let totalCredits = 0;
  let gradedCredits = 0;
  let earnedCredits = 0;
  let weighted = 0;
  let gradedCount = 0;

  for (const row of rows) {
    totalCredits += row.credits;
    if (!isGrade(row.grade)) continue;
    const points = GRADE_POINTS[row.grade];
    gradedCredits += row.credits;
    weighted += points * row.credits;
    gradedCount += 1;
    if (points > 0) earnedCredits += row.credits;
  }

  return {
    gpa: gradedCredits > 0 ? round2(weighted / gradedCredits) : null,
    totalCredits: round2(totalCredits),
    gradedCredits: round2(gradedCredits),
    earnedCredits: round2(earnedCredits),
    gradedCount,
  };
}

/** SGPA for one semester's subjects. */
export const sgpa = summarize;

/** CGPA across every semester's subjects. */
export function cgpa(rows: readonly GradedRow[]): GpaSummary {
  return summarize(rows);
}

/** "9.25", or "-" when there is nothing to average yet. */
export function formatGpa(gpa: number | null): string {
  return gpa === null ? '-' : gpa.toFixed(2);
}
