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

  it('echoes: todo while one is due, done once answered, skipped when none was due', () => {
    expect(states({ echoDue: true })[0]).toBe('todo');
    expect(states({ echoDue: true, echoAnswered: true })[0]).toBe('todo');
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

  it('is done only when nothing is todo and at least two steps are done', () => {
    expect(runOf({ ...none, codePassed: true, explained: true }).done).toBe(true);
    expect(runOf({ ...none, codePassed: true }).done).toBe(false);
    expect(runOf({ ...none, echoAnswered: true, codePassed: true }).done).toBe(false);
    const all = runOf({ ...none, echoAnswered: true, materialDone: true, checkpointDone: true, codePassed: true, explained: true });
    expect(all.done).toBe(true);
    expect(all.next).toBeNull();
  });

  it('next is the first todo step', () => {
    expect(runOf({ ...none, lessonHref: '/skills/x' }).next).toBe('lesson');
    expect(runOf({ ...none, echoDue: true }).next).toBe('echoes');
    expect(runOf(none).next).toBe('code');
  });
});
