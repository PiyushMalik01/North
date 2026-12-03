import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { AVATAR_PARTS, DEFAULT_AVATAR, avatarSchema, randomAvatar, resolveAvatar } from './parts';

describe('avatar schema', () => {
  it('accepts partial and random descriptions, rejects unknown parts and options', () => {
    expect(avatarSchema.safeParse({ hair: AVATAR_PARTS.hair[1].id }).success).toBe(true);
    expect(avatarSchema.safeParse(randomAvatar()).success).toBe(true);
    expect(avatarSchema.safeParse({ hair: 'mohawk' }).success).toBe(false);
    expect(avatarSchema.safeParse({ cape: 'red' }).success).toBe(false);
  });
});

describe('BuiltAvatar fallback', () => {
  it.each([null, undefined, 'x', 7, [], { hair: 'mohawk', cape: 1 }])('renders %j', (v) => {
    const html = renderToStaticMarkup(BuiltAvatar({ value: v }));
    expect(html).toContain('aria-label="Your avatar"');
  });

  it('resolves invalid parts to defaults and keeps valid ones', () => {
    const id = AVATAR_PARTS.eyes[2].id;
    expect(resolveAvatar({ eyes: id, hair: 'nope' })).toEqual({ ...DEFAULT_AVATAR, eyes: id });
  });
});
