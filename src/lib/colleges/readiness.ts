/**
 * Placement readiness, 0 to 100, from the five profile attributes North
 * already derives from real signals (src/lib/progress/attributes.ts).
 *
 * Weights favour what interviews test: proven depth and the ability to ship
 * working code, then showing up consistently, then explaining clearly and
 * working with others. A learner whose attributes were never derived has no
 * score, rather than the neutral 50 the defaults would give.
 */
export const READINESS_WEIGHTS = {
  depth: 0.35,
  execution: 0.3,
  consistency: 0.2,
  clarity: 0.1,
  collaboration: 0.05,
} as const;

export interface AttributeRow {
  depth: number;
  execution: number;
  consistency: number;
  clarity: number;
  collaboration: number;
  attributesAt: Date | null;
}

export function readiness(a: AttributeRow | null | undefined): number | null {
  if (!a?.attributesAt) return null;
  const sum = (Object.keys(READINESS_WEIGHTS) as (keyof typeof READINESS_WEIGHTS)[]).reduce(
    (n, k) => n + READINESS_WEIGHTS[k] * a[k],
    0
  );
  return Math.round(Math.min(100, Math.max(0, sum)));
}

export const READINESS_BANDS = [
  { label: 'Getting started', min: 0, max: 39 },
  { label: 'Building', min: 40, max: 59 },
  { label: 'Interview-ready soon', min: 60, max: 79 },
  { label: 'Ready', min: 80, max: 100 },
] as const;

export function band(score: number): number {
  return READINESS_BANDS.findIndex((b) => score >= b.min && score <= b.max);
}
