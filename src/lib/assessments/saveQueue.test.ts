import { describe, expect, it } from 'vitest';
import { backoffMs, dropKinds, queueSave, requeue, takeNext } from './saveQueue';

describe('save queue', () => {
  it('keeps only the newest choices per section and takes them in turn', () => {
    let q = queueSave({}, 'QUIZ', [1, null]);
    q = queueSave(q, 'QUIZ', [1, 2]);
    q = queueSave(q, 'RAPID_FIRE', [0]);
    const first = takeNext(q);
    expect(first).toMatchObject({ kind: 'QUIZ', answers: [1, 2] });
    expect(takeNext(first!.rest)?.kind).toBe('RAPID_FIRE');
    expect(takeNext({})).toBeNull();
  });
  it('drops a section that was handed in', () => {
    const q = queueSave(queueSave({}, 'QUIZ', [1]), 'RAPID_FIRE', [2]);
    expect(Object.keys(dropKinds(q, ['QUIZ']))).toEqual(['RAPID_FIRE']);
  });
  it('requeues a failed job but never over a newer one', () => {
    expect(requeue({}, 'QUIZ', [1])).toEqual({ QUIZ: [1] });
    expect(requeue({ QUIZ: [2] }, 'QUIZ', [1])).toEqual({ QUIZ: [2] });
  });
  it('backs off 2, 4, 8 s then stays at 8', () => {
    expect([1, 2, 3, 4, 9].map(backoffMs)).toEqual([2000, 4000, 8000, 8000, 8000]);
  });
});
