import { afterEach, describe, expect, it, vi } from 'vitest';
import { graderEnabled } from './enabled';

describe('graderEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is off when PISTON_URL is not set', () => {
    vi.stubEnv('PISTON_URL', '');
    expect(graderEnabled()).toBe(false);
  });

  it('is on when PISTON_URL is set', () => {
    vi.stubEnv('PISTON_URL', 'http://127.0.0.1:2000');
    expect(graderEnabled()).toBe(true);
  });
});
