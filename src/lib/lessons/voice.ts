/**
 * Mirrors EXPLAIN_MAX_TEXT and EXPLAIN_MAX_VOICE in src/lib/lessons/practice.ts,
 * which imports Prisma and cannot be bundled for the browser.
 */
export const EXPLAIN_MAX_TEXT = 200;
export const EXPLAIN_MAX_VOICE = 400;

/** `voice` when speech filled the box in this attempt, else `text`. */
export const explainVia = (spoke: boolean): 'voice' | 'text' => (spoke ? 'voice' : 'text');
export const explainMax = (spoke: boolean): number => (spoke ? EXPLAIN_MAX_VOICE : EXPLAIN_MAX_TEXT);

/** What the box shows while listening: what was there before, then the words heard so far. */
export function joinSpeech(base: string, spoken: string, max: number): string {
  return Array.from([base.trim(), spoken.trim()].filter(Boolean).join(' ')).slice(0, max).join('');
}

/** A plain sentence for a recognition error code, or null when nothing needs saying. */
export function speechErrorText(code: string): string | null {
  switch (code) {
    case 'aborted':
      return null;
    case 'not-allowed':
    case 'service-not-allowed':
      return 'The microphone is blocked for this page. You can still type your answer, or allow the microphone in your browser settings and try again.';
    case 'no-speech':
      return 'Nothing was heard. Hold the button while you speak, or type your answer.';
    case 'audio-capture':
      return 'No microphone was found. You can still type your answer.';
    case 'network':
      return 'Speech to text could not reach its service. Check your connection, or type your answer.';
    default:
      return 'Voice input stopped working. You can still type your answer.';
  }
}
