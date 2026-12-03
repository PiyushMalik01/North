import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'typescript',
  choice: [
    {
      key: 'typescript:p01',
      kind: 'QUIZ',
      prompt:
        'With `type A = { id: number }` and `type B = A & { name: string }`, which value is a valid `B`?',
      options: [
        '`{ id: 1, name: "Ada" }`',
        '`{ id: 1 }`',
        '`{ name: "Ada" }`',
        '`{ id: "1", name: "Ada" }`',
      ],
      answer: 0,
      explanation:
        'An intersection type needs every property from both sides, with the right types.',
    },
    {
      key: 'typescript:p02',
      kind: 'QUIZ',
      prompt:
        'You write `const cfg = { mode: "dark" };` and call `set(cfg.mode)` where `set` takes `"dark" | "light"`. What does TypeScript say?',
      options: [
        'Fine, because the value is literally "dark"',
        'An error, because `set` needs a number',
        'An error, because `cfg.mode` is widened to `string`',
        'Fine, because `const` makes every property readonly',
      ],
      answer: 2,
      explanation:
        'Object properties are widened to string unless you use as const or an annotation.',
    },
    {
      key: 'typescript:p03',
      kind: 'QUIZ',
      prompt:
        'In `function f(x: string | number) { if (typeof x === "string") return 0; return x; }`, what is the type of `x` on the last line?',
      options: ['`string | number`', '`number`', '`string`', '`never`'],
      answer: 1,
      explanation: 'After the string case returns, narrowing removes string from the union.',
    },
    {
      key: 'typescript:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What does `readonly` on a property do?',
      options: [
        'Hides the property when the code runs',
        'Freezes the object with Object.freeze',
        'Makes the property optional for callers',
        'Stops assignment, checked at compile time only',
      ],
      answer: 3,
      explanation:
        'readonly is a compile time check, and it leaves no trace in the emitted JavaScript.',
    },
    {
      key: 'typescript:p05',
      kind: 'RAPID_FIRE',
      prompt: 'What does the `?` mean in `{ age?: number }`?',
      options: [
        'The property may be missing',
        'The property is private',
        'The property must be null',
        'The property holds a function value',
      ],
      answer: 0,
      explanation: 'A question mark makes a property optional, so it can be left out.',
    },
    {
      key: 'typescript:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which utility type makes every property of `T` read only?',
      options: ['`Required<T>`', '`Readonly<T>`', '`Partial<T>`', '`Omit<T, K>`'],
      answer: 1,
      explanation: 'Readonly<T> marks all properties of T as readonly.',
    },
  ],
};
