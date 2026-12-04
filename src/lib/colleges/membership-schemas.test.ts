import { describe, expect, it } from 'vitest';
import { applySchema, memberActionSchema } from './membership-schemas';

describe('membership schemas', () => {
  it('accepts each member action and refuses unknown ones', () => {
    expect(memberActionSchema.parse({ action: 'approve', userId: 'u' })).toEqual({ action: 'approve', userId: 'u' });
    expect(memberActionSchema.safeParse({ action: 'setRole', userId: 'u', role: 'TEACHER' }).success).toBe(true);
    expect(memberActionSchema.safeParse({ action: 'setRole', userId: 'u' }).success).toBe(false);
    expect(memberActionSchema.safeParse({ action: 'promote', userId: 'u' }).success).toBe(false);
  });

  it('trims the note and needs one', () => {
    expect(applySchema.parse({ note: '  hi ' }).note).toBe('hi');
    expect(applySchema.safeParse({ note: '   ' }).success).toBe(false);
  });
});
