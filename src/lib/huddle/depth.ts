/** Levels of nested replies: a top-level comment is level 1. */
export const MAX_REPLY_DEPTH = 4;

/** Whether a comment at this level (1-based) may be replied to. */
export function canReplyAt(level: number): boolean {
  return level < MAX_REPLY_DEPTH;
}
