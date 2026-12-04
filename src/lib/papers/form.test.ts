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
});
