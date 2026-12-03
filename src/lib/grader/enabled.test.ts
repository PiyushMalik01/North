import { afterEach, describe, expect, it, vi } from 'vitest';
import { graderEnabled } from './enabled';

describe('graderEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is off when the variable is not set', () => {
    vi.stubEnv('GRADER_ENABLED', '');
    expect(graderEnabled()).toBe(false);
  });

  it('is on only for the exact string "true"', () => {
    vi.stubEnv('GRADER_ENABLED', 'true');
    expect(graderEnabled()).toBe(true);
  });

  it.each(['1', 'TRUE', 'yes', ' true'])('stays off for %j', (value) => {
    vi.stubEnv('GRADER_ENABLED', value);
    expect(graderEnabled()).toBe(false);
  });
});
