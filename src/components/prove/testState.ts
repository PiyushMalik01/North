import type { AssessmentSummary } from '@/lib/assessments/types';
import type { NodeState } from '@/lib/skills/types';

/** What a learner can do with one skill's test right now. The same words on the list and the skill page. */
export type TestState =
  | { kind: 'locked'; blockers: string[] }
  | { kind: 'none' }
  | { kind: 'new' }
  | { kind: 'resume' }
  | { kind: 'waiting' }
  | { kind: 'passed'; score: number }
  | { kind: 'below'; score: number };

/** `blockers` are the names of the prerequisite skills that are not done yet. */
export function testState(
  nodeState: NodeState,
  summary: AssessmentSummary,
  blockers: string[]
): TestState {
  if (nodeState === 'locked') return { kind: 'locked', blockers };
  if (!summary.hasTest) return { kind: 'none' };
  if (summary.attempt?.status === 'PENDING_REVIEW') return { kind: 'waiting' };
  if (summary.attempt) return { kind: 'resume' };
  if (summary.best) {
    const score = Math.round(summary.best.scorePercent);
    return summary.best.passed ? { kind: 'passed', score } : { kind: 'below', score };
  }
  return { kind: 'new' };
}

/** The button text for a state, or null when there is nothing to press. */
export function actionLabel(state: TestState): string | null {
  switch (state.kind) {
    case 'new':
      return 'Start test';
    case 'resume':
      return 'Resume';
    case 'waiting':
      return 'View';
    case 'passed':
    case 'below':
      return 'Retake';
    default:
      return null;
  }
}

/** One plain line saying where the learner stands. */
export function stateLine(state: TestState): string {
  switch (state.kind) {
    case 'locked':
      return state.blockers.length > 0
        ? `Finish ${state.blockers.join(', ')} first`
        : 'Finish the skills before it first';
    case 'none':
      return 'No test for this skill yet';
    case 'new':
      return 'Not attempted';
    case 'resume':
      return 'In progress';
    case 'waiting':
      return 'Waiting for review';
    case 'passed':
      return `Passed with ${state.score}%`;
    case 'below':
      return `Best score ${state.score}%, below the pass mark`;
  }
}
