import { describe, expect, it } from 'vitest';
import { faultText } from './RoastPanel';

describe('roast faultText', () => {
  it('shows the server sentence for a 409', () => {
    expect(faultText(409, 'Roasts are for JavaScript only.')).toBe('Roasts are for JavaScript only.');
    expect(faultText(409, 'http')).not.toBe('http');
  });
  it('words each other status', () => {
    expect(faultText(404)).toMatch(/gone/);
    expect(faultText(429)).toMatch(/Wait/);
    expect(faultText(0)).toMatch(/connection/);
    expect(faultText(500)).toMatch(/later/);
  });
});
