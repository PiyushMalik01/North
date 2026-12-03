import { describe, expect, it } from 'vitest';
import { clockOffsetMs, isTimeUp, secondsLeft } from './deadline';

const started = '2026-12-03T10:00:00.000Z';
const at = (sec: number) => Date.parse(started) + sec * 1000;

describe('secondsLeft', () => {
  it('counts down from the limit on a correct clock', () => {
    expect(secondsLeft(started, 60, 0, at(0))).toBe(60);
    expect(secondsLeft(started, 60, 0, at(45.2))).toBe(15);
    expect(secondsLeft(started, 60, 0, at(90))).toBe(0);
  });

  it('is not fooled by a device clock that is minutes fast or slow', () => {
    // The section opened 10 s ago by the server's clock.
    const serverNow = new Date(at(10)).toISOString();
    for (const skewMs of [5 * 60_000, -5 * 60_000]) {
      const device = at(10) + skewMs;
      const offset = clockOffsetMs(serverNow, device);
      expect(secondsLeft(started, 60, offset, device)).toBe(50);
      expect(secondsLeft(started, 60, offset, device + 20_000)).toBe(30);
    }
  });

  it('asks for the submit one second before the limit', () => {
    expect(isTimeUp(2)).toBe(false);
    expect(isTimeUp(1)).toBe(true);
    expect(isTimeUp(0)).toBe(true);
  });
});
