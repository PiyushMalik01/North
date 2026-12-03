import { describe, expect, it } from 'vitest';
import { loadDraft, saveDraft } from './draft';

function fakeStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe('exercise draft', () => {
  it('restores what was saved, per skill', () => {
    const store = fakeStore();
    saveDraft(store, 'js-modern', { 'index.ts': 'while(1){}' });
    expect(loadDraft(store, 'js-modern', ['index.ts'])).toEqual({ 'index.ts': 'while(1){}' });
    expect(loadDraft(store, 'other', ['index.ts'])).toBeNull();
  });

  it('keeps only files the exercise has, and only text', () => {
    const store = fakeStore();
    saveDraft(store, 's', { 'a.js': 'ok', 'gone.js': 'x' });
    expect(loadDraft(store, 's', ['a.js', 'b.js'])).toEqual({ 'a.js': 'ok' });
    store.setItem('north:exercise-draft:t', JSON.stringify({ 'a.js': 5 }));
    expect(loadDraft(store, 't', ['a.js'])).toBeNull();
  });

  it('survives broken storage', () => {
    expect(loadDraft(fakeStore({ 'north:exercise-draft:s': '{nope' }), 's', ['a.js'])).toBeNull();
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(() => saveDraft(throwing, 's', {})).not.toThrow();
    expect(loadDraft(throwing, 's', ['a.js'])).toBeNull();
  });
});
