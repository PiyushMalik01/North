/**
 * Solid pastel card fills for the dashboard, cloned from the reference stat
 * cards. These read the same in light and dark (like the reference), keyed to
 * North's pop hues. Ink is always near-black so the cards stay legible.
 */
export const INK = '#191A1D';

export const PASTEL = {
  gold: { fill: '#F6D869', deco: '#E7C84C' },
  pink: { fill: '#F5B8DA', deco: '#E19DC3' },
  green: { fill: '#9BAB64', deco: '#808E53' },
  blue: { fill: '#AFC0DE', deco: '#8AA2C8' },
  purple: { fill: '#CFCBFF', deco: '#B4AEF0' },
  peach: { fill: '#FADFC1', deco: '#F0C79A' },
  salmon: { fill: '#F5C6BC', deco: '#E6A99C' },
  mint: { fill: '#9FE3C4', deco: '#79C9A4' },
} as const;

export type PastelKey = keyof typeof PASTEL;
