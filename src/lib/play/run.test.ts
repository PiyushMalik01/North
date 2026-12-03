import { describe, expect, it } from 'vitest';
import { runOf, type RunSignals } from './run';

const none: RunSignals = {
  echoDue: false,
  echoAnswered: false,
  materialDone: false,
  checkpointDone: false,
  codePassed: false,
  explained: false,
  lessonHref: null,
};
const states = (s: Partial<RunSignals>) => runOf({ ...none, ...s }).steps.map((x) => x.state);

describe('runOf', () => {
  it('skips echoes and the lesson when there is nothing to do there', () => {
    expect(states({})).toEqual(['skipped', 'skipped', 'todo', 'todo']);
  });

  it('echoes: done once answered, todo while one is due, skipped when none was due', () => {
    expect(states({ echoDue: true })[0]).toBe('todo');
    expect(states({ echoDue: true, echoAnswered: true })[0]).toBe('done');
    expect(states({ echoAnswered: true })[0]).toBe('done');
  });

  it('lesson: needs finished material and a checkpoint, and points at the recommendation', () => {
    const href = '/skills/css';
    expect(states({ lessonHref: href })[1]).toBe('todo');
    expect(states({ lessonHref: href, materialDone: true })[1]).toBe('todo');
    expect(states({ lessonHref: href, checkpointDone: true })[1]).toBe('todo');
    expect(states({ materialDone: true, checkpointDone: true })[1]).toBe('done');
    expect(runOf({ ...none, lessonHref: href }).steps[1].href).toBe(href);
  });

  it('code and explain tick from their own signal only', () => {
    expect(states({ codePassed: true })).toEqual(['skipped', 'skipped', 'done', 'todo']);
    expect(states({ explained: true })).toEqual(['skipped', 'skipped', 'todo', 'done']);
  });

  it('is done at three done steps; skipped steps never count', () => {
    const three = { ...none, echoAnswered: true, codePassed: true, explained: true };
    expect(runOf(three).done).toBe(true);
    expect(runOf({ ...none, codePassed: true, explained: true }).done).toBe(false); // 2 done + 2 skipped
    expect(runOf({ ...none, echoAnswered: true, codePassed: true }).done).toBe(false);
    const all = runOf({ ...three, materialDone: true, checkpointDone: true });
    expect([all.done, all.next]).toEqual([true, null]);
  });

  it('does not depend on the recommendation', () => {
    const base = { ...none, echoAnswered: true, codePassed: true, explained: true };
    expect(runOf({ ...base, lessonHref: '/skills/x' }).done).toBe(true);
    expect(runOf(base).done).toBe(true);
  });

  it('next is the first todo step', () => {
    expect(runOf({ ...none, lessonHref: '/skills/x' }).next).toBe('lesson');
    expect(runOf({ ...none, echoDue: true }).next).toBe('echoes');
    expect(runOf(none).next).toBe('code');
  });
});
