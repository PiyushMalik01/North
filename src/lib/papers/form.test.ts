import { describe, expect, it } from 'vitest';
import { paperUpdateBody } from '@/lib/papers/schemas';
import {
  addQuestion, applySaved, emptyPaper, fromPaper, isDirty, moveQuestion, removeOption, setKind, toBody, validate,
  type PForm, type SavedPaper,
} from '@/lib/papers/form';

const saved: SavedPaper = {
  title: 'T', source: 'COLLEGE_EXAM', year: 2023, term: 'May', sourceUrl: null, minutes: 90, published: false,
  questions: [
    { id: 'a', kind: 'CHOICE', prompt: 'Q1', options: ['x', 'y'], answerIndex: 1, explanation: null, rubric: [], marks: 2, skillId: 's1' },
    { id: 'b', kind: 'WRITTEN', prompt: 'Q2', options: [], answerIndex: null, explanation: 'Model', rubric: ['p'], marks: 5, skillId: null },
  ],
};

describe('paper form', () => {
  it('round-trips a saved paper into a body the server schema accepts', () => {
    const f = fromPaper(saved);
    expect(validate(f)).toBeNull();
    expect(paperUpdateBody.safeParse(toBody(f)).success).toBe(true);
  });

  it('keeps ids when moving and sends new questions without one', () => {
    const f = addQuestion(moveQuestion(fromPaper(saved), 0, 1));
    f.questions[2].prompt = 'new';
    const body = toBody(f);
    expect(body.questions.map((q) => q.id)).toEqual(['b', 'a', undefined]);
  });

  it('drops the fields of the old kind when the kind changes', () => {
    const w = toBody({ ...fromPaper(saved), questions: [setKind(fromPaper(saved).questions[0], 'WRITTEN')] }).questions[0];
    expect(w).not.toHaveProperty('answerIndex');
    const c = setKind(fromPaper(saved).questions[1], 'CHOICE');
    expect(c.rubric).toEqual([]);
  });

  it('drops the year for a practice paper', () => {
    const f: PForm = { ...fromPaper(saved), source: 'NORTH_PRACTICE' };
    expect(toBody(f).year).toBeNull();
  });

  it('reports client-side problems', () => {
    const f = fromPaper(saved);
    f.questions[0].options = ['x', 'x'];
    expect(validate(f)).toMatch(/different/);
    expect(validate({ ...emptyPaper(), title: 'a', published: true })).toMatch(/no questions/);
  });

  it('keeps the answer on its text when an option is removed', () => {
    const q = { ...fromPaper(saved).questions[0], options: ['a', 'b', 'c'], answerIndex: 2 };
    expect(removeOption(q, 0).answerIndex).toBe(1);
  });

  it('keeps edits typed during a save and gives new questions their ids', () => {
    const sent = addQuestion(fromPaper(saved));
    const current: PForm = { ...sent, title: 'typed later' };
    const reply: SavedPaper = { ...saved, questions: [...saved.questions, { ...saved.questions[0], id: 'c' }] };
    const out = applySaved(current, sent, reply);
    expect(out.form.title).toBe('typed later');
    expect(out.form.questions[2].id).toBe('c');
    expect(isDirty(out.form, out.baseline)).toBe(true);
    expect(isDirty(applySaved(sent, sent, reply).form, applySaved(sent, sent, reply).baseline)).toBe(false);
  });

  it('leaves no key when the keyed option is removed, and blocks the save', () => {
    const f = fromPaper(saved);
    f.questions[0] = removeOption({ ...f.questions[0], options: ['a', 'b', 'c'], answerIndex: 1 }, 1);
    expect(f.questions[0].answerIndex).toBe(-1);
    expect(validate(f)).toMatch(/mark the correct option/);
  });

  it('shifts the key down when an earlier option is removed', () => {
    const q = removeOption({ ...fromPaper(saved).questions[0], options: ['a', 'b', 'c'], answerIndex: 2 }, 0);
    expect(q.answerIndex).toBe(1);
  });

  it('applies ids by position when the list was reordered during the save', () => {
    const sent = addQuestion(fromPaper(saved));
    const reply: SavedPaper = { ...saved, questions: [...saved.questions, { ...saved.questions[0], id: 'c' }] };
    const current = moveQuestion(sent, 2, -1);
    const out = applySaved(current, sent, reply);
    expect(out.form.questions.map((q) => q.id)).toEqual(['a', 'c', 'b']);
  });

  it('keeps the form consistent when a new question was removed during the save', () => {
    const sent = addQuestion(fromPaper(saved));
    const reply: SavedPaper = { ...saved, questions: [...saved.questions, { ...saved.questions[0], id: 'c' }] };
    const current = { ...sent, questions: sent.questions.slice(0, 2) };
    const out = applySaved(current, sent, reply);
    expect(out.form.questions.map((q) => q.id)).toEqual(['a', 'b']);
    expect(out.baseline.questions[2].id).toBe('c');
  });

  it('checks the bounds the schema has', () => {
    const base = fromPaper(saved);
    const withOpts = (n: number) => ({ ...base, questions: [{ ...base.questions[0], options: Array.from({ length: n }, (_, i) => `o${i}`), answerIndex: 0 }] });
    expect(validate(withOpts(2))).toBeNull();
    expect(validate(withOpts(6))).toBeNull();
    expect(validate(withOpts(1))).not.toBeNull();
    const marks = (m: string) => ({ ...base, questions: [{ ...base.questions[0], marks: m }] });
    expect(validate(marks('0'))).toMatch(/marks/);
    expect(validate(marks('100'))).toBeNull();
    expect(validate(marks('101'))).toMatch(/marks/);
    expect(validate({ ...base, minutes: '0' })).toMatch(/Minutes/);
    expect(validate({ ...base, minutes: '600' })).toBeNull();
    expect(validate({ ...base, minutes: '601' })).toMatch(/Minutes/);
    expect(validate({ ...base, title: '  ' })).toMatch(/title/);
  });

  it('is clean after load and dirty after one edit', () => {
    const f = fromPaper(saved);
    expect(isDirty(f, fromPaper(saved))).toBe(false);
    expect(isDirty({ ...f, title: 'x' }, fromPaper(saved))).toBe(true);
  });

  it('sends an empty link as null', () => {
    expect(toBody({ ...fromPaper(saved), sourceUrl: '  ' }).sourceUrl).toBeNull();
  });
});
