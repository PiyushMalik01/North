/** Mirrors the typed-correction limits in src/lib/play/stitch.ts (40 to 600 characters, trimmed). */
export const STITCH_MIN = 40;
export const STITCH_MAX = 600;

export interface StitchText {
  /** What would be sent. */
  text: string;
  length: number;
  ok: boolean;
  /** Plain words for the live count. */
  hint: string;
}

export function stitchText(raw: string): StitchText {
  const text = raw.trim();
  const length = text.length;
  const ok = length >= STITCH_MIN && length <= STITCH_MAX;
  const hint =
    length < STITCH_MIN
      ? `${length} characters, ${STITCH_MIN - length} more to go (${STITCH_MIN} to ${STITCH_MAX})`
      : length > STITCH_MAX
        ? `${length} characters, ${length - STITCH_MAX} too many (${STITCH_MIN} to ${STITCH_MAX})`
        : `${length} characters (${STITCH_MIN} to ${STITCH_MAX})`;
  return { text, length, ok, hint };
}
