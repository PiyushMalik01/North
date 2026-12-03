/** How far this device's clock is from the server's, from the server time in a response that just arrived. */
export function clockOffsetMs(serverNow: string, deviceNow: number): number {
  return Date.parse(serverNow) - deviceNow;
}

/**
 * Whole seconds left on a timed section, on the server's clock.
 * `offsetMs` is the server time minus the device time when the section opened.
 */
export function secondsLeft(
  startedAt: string,
  limitSec: number,
  offsetMs: number,
  deviceNow: number
): number {
  const deadline = Date.parse(startedAt) + limitSec * 1000;
  return Math.max(0, Math.ceil((deadline - (deviceNow + offsetMs)) / 1000));
}

/** Hand in a second early, so the answers reach the server before it closes the section. */
export const SUBMIT_AHEAD_SEC = 1;

export function isTimeUp(left: number): boolean {
  return left <= SUBMIT_AHEAD_SEC;
}
