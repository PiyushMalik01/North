/** Shared class strings for the buttons and focus ring of the cream app, so a button always feels the same. */
export const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-yellow-d)]';

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[13.5px] font-bold transition-[transform,background-color,opacity] duration-150 active:scale-[0.97] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 disabled:cursor-not-allowed disabled:opacity-50';

/** The black lens: the one main action on a screen. */
export const BTN_PRIMARY = `${BASE} ${FOCUS_RING} bg-[var(--ink)] text-[var(--canvas)] hover:scale-[1.03]`;

/** A white pill with a hairline: every other action. */
export const BTN_SECONDARY = `${BASE} ${FOCUS_RING} border border-[var(--line-2)] bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--panel-2)]`;

/** A small text link that still reads as a link: underlined, ink coloured. */
export const LINK_TEXT = `${FOCUS_RING} rounded font-semibold text-[var(--ink)] underline decoration-[var(--line-2)] underline-offset-4 transition-colors hover:decoration-[var(--ink)]`;
