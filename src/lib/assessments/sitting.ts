import type { AttemptDTO, BossEntry } from '@/lib/assessments/types';

/** Whole seconds to the server's deadline, on the server's clock (`offsetMs` is server time minus device time). */
export function sittingSecondsLeft(deadlineAt: string, offsetMs: number, deviceNow: number): number {
  return Math.max(0, Math.ceil((Date.parse(deadlineAt) - (deviceNow + offsetMs)) / 1000));
}

/** Whole seconds the sitting lasts, for the width of the bar. At least 1, so a division is safe. */
export function sittingLengthSec(startedAt: string, deadlineAt: string): number {
  return Math.max(1, Math.round((Date.parse(deadlineAt) - Date.parse(startedAt)) / 1000));
}

/** `m:ss`, or `h:mm:ss` from an hour up. */
export function clockText(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(sec % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** A moment in the learner's own time zone, for "next try opens" and "defeated on". */
export function whenText(iso: string, withTime: boolean): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return 'later';
  return at.toLocaleString(undefined, {
    weekday: withTime ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : { year: 'numeric' }),
  });
}

/** What a sitting is called on its result screen. */
export const SITTING_LABEL = { MOCK: 'Mock exam', SPRINT: 'Exam-eve sprint', BOSS: 'Branch boss' } as const;

/** Which of the two screens a fetched attempt belongs on, or null when it is not a timed sitting at all. */
export function sittingPhase(a: AttemptDTO): 'run' | 'result' | null {
  if (!a.type) return null;
  return a.status === 'IN_PROGRESS' && a.deadlineAt ? 'run' : a.status === 'IN_PROGRESS' ? null : 'result';
}

export type BossRow = {
  text: string;
  action: 'start' | 'resume' | null;
  tone: 'quiet' | 'ready' | 'done';
};

/** The one line and the one button a branch's boss row shows. Every sentence comes from the entry. */
export function bossRow(e: BossEntry, now: number): BossRow {
  switch (e.state) {
    case 'locked':
      return {
        text: `Prove ${e.remaining} more skill${e.remaining === 1 ? '' : 's'} to unlock the boss`,
        action: null,
        tone: 'quiet',
      };
    case 'running':
      return { text: 'Boss fight in progress', action: 'resume', tone: 'ready' };
    case 'cooling':
      if (e.nextAt && Date.parse(e.nextAt) <= now) return { text: 'Boss ready for another try', action: 'start', tone: 'ready' };
      return {
        text: e.nextAt ? `Next try opens ${whenText(e.nextAt, true)}` : 'Next try opens later',
        action: null,
        tone: 'quiet',
      };
    case 'defeated':
      return {
        text: `Boss defeated${e.best !== null ? ` with ${Math.round(e.best)}%` : ''}${e.defeatedAt ? ` on ${whenText(e.defeatedAt, false)}` : ''}`,
        action: null,
        tone: 'done',
      };
    default:
      return { text: 'Boss ready', action: 'start', tone: 'ready' };
  }
}

/** The kicker over the score on a finished sitting. Pass or fail only where the type has a pass mark. */
export function resultKicker(a: AttemptDTO): { text: string; tone: 'mint' | 'salmon' | 'gold' } {
  if (a.status !== 'GRADED') return { text: 'Being marked', tone: 'gold' };
  if (a.type === 'BOSS') return a.passed ? { text: 'Boss defeated', tone: 'mint' } : { text: 'Boss not beaten this time', tone: 'salmon' };
  if (a.passed === null) return { text: 'Finished', tone: 'gold' };
  return a.passed ? { text: 'Passed', tone: 'mint' } : { text: 'Not passed this time', tone: 'salmon' };
}
