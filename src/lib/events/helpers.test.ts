import { describe, expect, it } from 'vitest';
import { assertTimes, eventSlug, spotsLeft } from '@/lib/events/helpers';
import { createEventSchema, updateEventSchema } from '@/lib/events/schemas';

const base = { audience: 'PUBLIC', kind: 'MEETUP', title: 'Night', host: 'Me', blurb: 'Come along tonight', startsAt: '2030-01-01T10:00:00Z' };

describe('event helpers', () => {
  it('slugs a title', () => {
    expect(eventSlug('  React 19: Deep Dive!! ')).toBe('react-19-deep-dive');
    expect(eventSlug('!!!')).toBe('event');
  });
  it('counts spots', () => {
    expect(spotsLeft(null, 5)).toBeNull();
    expect(spotsLeft(10, 4)).toBe(6);
    expect(spotsLeft(2, 5)).toBe(0);
  });
  it('rejects an end before the start', () => {
    expect(() => assertTimes(new Date(2000), new Date(1000))).toThrow();
    expect(() => assertTimes(new Date(1000), new Date(1000))).not.toThrow();
    expect(() => assertTimes(new Date(1000), null)).not.toThrow();
  });
  it('accepts only http and https urls', () => {
    expect(createEventSchema.safeParse({ ...base, url: 'https://a.example/x' }).success).toBe(true);
    for (const url of ['javascript:alert(1)', 'ftp://a.example', 'not a url']) {
      expect(createEventSchema.safeParse({ ...base, url }).success).toBe(false);
    }
  });
  it('needs a community slug for a community event and refuses an audience change', () => {
    expect(createEventSchema.safeParse({ ...base, audience: 'COMMUNITY' }).success).toBe(false);
    expect(updateEventSchema.safeParse({ audience: 'PUBLIC' }).success).toBe(false);
    expect(updateEventSchema.safeParse({}).success).toBe(false);
  });
});
