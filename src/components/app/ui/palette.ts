/**
 * The internal app's colour vocabulary.
 *
 * The cream world uses solid pastel blocks (from the reference dashboards)
 * rather than tinted glass. Each hue has a `fill` (the block), a `deco` (the
 * decorative shape / secondary bar drawn on it) and a `wash` (a very light
 * version for chips sitting on white). Ink stays near-black on every fill, so
 * a pastel block is always legible without a second text colour.
 */
export const INK = '#191A1D';

export interface Pastel {
  fill: string;
  deco: string;
  wash: string;
}

export const PASTEL = {
  gold: { fill: '#F6D869', deco: '#E7C84C', wash: '#FBF0C9' },
  pink: { fill: '#F5B8DA', deco: '#E19DC3', wash: '#FBE2EF' },
  green: { fill: '#9BAB64', deco: '#808E53', wash: '#E2E7CE' },
  blue: { fill: '#AFC0DE', deco: '#8AA2C8', wash: '#E2E8F3' },
  purple: { fill: '#CFCBFF', deco: '#B4AEF0', wash: '#EBE9FF' },
  peach: { fill: '#FADFC1', deco: '#F0C79A', wash: '#FDF0E2' },
  salmon: { fill: '#F5C6BC', deco: '#E6A99C', wash: '#FBE6E1' },
  mint: { fill: '#9FE3C4', deco: '#79C9A4', wash: '#DCF4E9' },
} as const satisfies Record<string, Pastel>;

export type PastelKey = keyof typeof PASTEL;

/** Deterministic hue from any string, so a person keeps the same colour. */
const KEYS = Object.keys(PASTEL) as PastelKey[];
export function hueOf(seed: string): PastelKey {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return KEYS[h % KEYS.length];
}

/** Ink at a given opacity — for secondary text sitting on a pastel block. */
export const inkAlpha = (alpha: number) =>
  `rgba(25, 26, 29, ${Math.round(alpha * 100) / 100})`;
