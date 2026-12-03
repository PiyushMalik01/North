/**
 * Section 13: the accents a learner can pick for the signed-in app. The colour
 * values live in globals.css as `[data-accent]` blocks for each theme; this
 * list is the vocabulary the profile, the API and the picker share. The
 * migration's CHECK repeats it.
 */
export const APP_ACCENTS = ['ink', 'blue', 'green', 'purple', 'pink', 'orange'] as const;
export type AppAccent = (typeof APP_ACCENTS)[number];

export const ACCENT_LABEL: Record<AppAccent, string> = {
  ink: 'Ink',
  blue: 'Blue',
  green: 'Green',
  purple: 'Purple',
  pink: 'Pink',
  orange: 'Orange',
};

export type AppThemeName = 'light' | 'dark';

export interface Appearance {
  theme: AppThemeName;
  accent: AppAccent;
}

export const DEFAULT_APPEARANCE: Appearance = { theme: 'light', accent: 'ink' };

/** localStorage key read by the no-flash script in the root layout. */
export const APPEARANCE_KEY = 'north-app-appearance';

export const isAccent = (v: unknown): v is AppAccent =>
  typeof v === 'string' && (APP_ACCENTS as readonly string[]).includes(v);

/** Sets the attributes the `.napp` tokens key off. On <html>, so dialogs in portals follow too. */
export function applyAppearance(a: Appearance, root: HTMLElement = document.documentElement) {
  root.dataset.appTheme = a.theme;
  root.dataset.accent = a.accent;
}
