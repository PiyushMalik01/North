const PREFIX = 'north-play:';

export const ARCADE_KEY = `${PREFIX}arcade`;
/** The first-win round card of this tab, so a reload comes back to the same card. */
export const FIRST_WIN_KEY = `${PREFIX}firstwin`;
/** What a screen was asking a retry for, so a reload or a lost reply can pick the retry up again. */
export const retryKey = (screen: 'stack' | 'arcade') => `${PREFIX}retry:${screen}`;

/** Forget everything the play screens keep in the tab: it belongs to the account that signed out. */
export function clearPlayStored(): void {
  try {
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith(PREFIX)) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked: there is nothing stored to forget.
  }
}
