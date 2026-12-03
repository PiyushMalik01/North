import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'typescript',
  choice: [
    {
      key: 'typescript:q01',
      kind: 'QUIZ',
      prompt:
        'Given `type Shape = { kind: "circle"; r: number } | { kind: "square"; s: number }`, what is the type of `shape` inside `case "circle":` of `switch (shape.kind)`?',
      options: [
        'The full Shape union, so both `shape.r` and `shape.s` are allowed',
        'Only the circle member, so `shape.r` works and `shape.s` is an error',
        'Only the square member, because switch narrows to the other case',
        'The type `never`, because kind is a string literal and not a union type',
      ],
      answer: 1,
      explanation:
        'Checking a literal discriminant narrows the union to the member whose kind matches.',
    },
    {
      key: 'typescript:q02',
      kind: 'QUIZ',
      prompt:
        'You write `const routes = { home: "/", about: "/about" } satisfies Record<string, string>;`. What do you gain over annotating it as `: Record<string, string>`?',
      options: [
        'The object is frozen with `Object.freeze`, so values can never change',
        'The type becomes `any`, so later reads of any key never produce errors',
        'It is still checked, but exact keys are kept so `routes.contact` is an error',
        'The strings are checked against a URL pattern when the code runs',
      ],
      answer: 2,
      explanation:
        'satisfies validates against a type without widening the inferred type, so key-level information survives.',
    },
    {
      key: 'typescript:q03',
      kind: 'QUIZ',
      prompt:
        'With `function first<T>(xs: T[]): T | undefined`, what is the type of `first(["a", "b"])`?',
      options: [
        '`unknown`, because T cannot be inferred from an array',
        '`string[]`, because the argument passed is an array of strings',
        '`T | undefined`, because generics stay unresolved at call sites',
        '`string | undefined`, because T is inferred from the argument',
      ],
      answer: 3,
      explanation:
        'TypeScript infers T from the element type of the argument and substitutes it in the return type.',
    },
    {
      key: 'typescript:q04',
      kind: 'QUIZ',
      prompt:
        'A teammate writes `const user = (await res.json()) as User;` and the app crashes when a field is missing. Why would `UserSchema.parse(await res.json())` be safer?',
      options: [
        'The cast only silences the compiler, while parse checks the real data at runtime',
        'The cast makes TypeScript check the data at runtime, but only in development builds',
        'The parse call makes the network response arrive faster than a plain cast',
        'The cast is rejected by strict mode, so parse is the only way to compile',
      ],
      answer: 0,
      explanation:
        'Types are erased at runtime, so only a runtime check such as a Zod schema can verify what the server really sent.',
    },
    {
      key: 'typescript:q05',
      kind: 'QUIZ',
      prompt:
        'An update endpoint should accept any subset of the fields of `User`. Which type fits?',
      options: ['`Required<User>`', '`Readonly<User>`', '`Pick<User, "id">`', '`Partial<User>`'],
      answer: 3,
      explanation: 'Partial makes every property optional, which fits an update payload.',
    },
    {
      key: 'typescript:q06',
      kind: 'QUIZ',
      prompt:
        'With strict null checks, `function shout(id: string | null) { return id.toUpperCase(); }` fails to compile. What is the best fix when null is a real possibility?',
      options: [
        'Write `id as string` at the call so the compiler accepts it as non-null',
        'Check `if (id !== null)` before the call, which narrows the type',
        'Turn off `strict` in tsconfig so the error disappears entirely',
        'Write `id!` at every call site so the type is never nullable',
      ],
      answer: 1,
      explanation:
        'A real check handles the null case at runtime, while a cast or assertion only hides it from the compiler.',
    },
    {
      key: 'typescript:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What can both a `type` alias and an `interface` do?',
      options: [
        'Describe the shape of an object',
        'Be re-opened and merged by later declarations',
        'Extend only classes',
        'Exist at runtime',
      ],
      answer: 0,
      explanation:
        'Both describe object shapes, but only an interface supports declaration merging.',
    },
    {
      key: 'typescript:q08',
      kind: 'RAPID_FIRE',
      prompt: 'How does `unknown` differ from `any`?',
      options: [
        'It is faster to compile and run',
        'It only holds numbers and strings',
        'It must be narrowed before use',
        'It includes null by default',
      ],
      answer: 2,
      explanation: 'unknown forces a check, whereas the other type switches checking off.',
    },
    {
      key: 'typescript:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What do generics let you do?',
      options: [
        'Avoid types entirely',
        'Write reusable code that stays typed',
        'Disable strict mode for one function',
        'Import plain JavaScript files',
      ],
      answer: 1,
      explanation:
        'A type parameter lets one function or type work with many types while staying checked.',
    },
    {
      key: 'typescript:q10',
      kind: 'RAPID_FIRE',
      prompt: 'What happens to type annotations when TypeScript compiles to JavaScript?',
      options: [
        'They become runtime checks that throw',
        'They are kept as hidden properties',
        'They are converted into JSDoc comments that the engine reads',
        'They are erased and do not exist at runtime',
      ],
      answer: 3,
      explanation:
        'Types are a compile-time tool only, which is why runtime validation needs a library such as Zod.',
    },
    {
      key: 'typescript:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which utility type builds a new type from only the listed keys of another type?',
      options: ['`Partial`', '`Required`', '`Pick`', '`Readonly`'],
      answer: 2,
      explanation: 'Pick<T, K> keeps just the keys named in K.',
    },
    {
      key: 'typescript:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What does `z.infer<typeof schema>` give you?',
      options: [
        'The static type matching the schema',
        'A runtime validator function for each field',
        'A JSON Schema document of the shape',
        'A deep copy of the parsed data object',
      ],
      answer: 0,
      explanation:
        'It derives the compile-time type from the same schema that validates at runtime, so they cannot drift apart.',
    },
  ],
  reasoning: [
    {
      key: 'typescript:r01',
      prompt:
        'An API response is cast with `as User`, and in production a missing field crashes the app even though TypeScript compiled fine. Explain why the compiler could not catch this and how you would fix it with Zod.',
      rubric: [
        'Explains that types are erased at runtime and a cast is only a promise to the compiler',
        'Says data from outside the program (network, JSON) is untrusted',
        'Defines a Zod schema and parses the response, throwing or returning an error on mismatch',
        'Derives the TypeScript type from the schema with z.infer so there is one source of truth',
      ],
    },
    {
      key: 'typescript:r02',
      prompt:
        'A request state is typed `{ loading: boolean; data?: User; error?: string }`, and bugs appear where loading is true and data is also set. Explain how a discriminated union fixes this and what the consumer code gains.',
      rubric: [
        'Describes separate variants with a literal status field such as idle, loading, success, error',
        'Says each variant carries only its own fields, so impossible combinations cannot be built',
        'Explains that checking the status narrows the type, so data is only accessible in success',
        'Mentions an exhaustive switch (or never check) so a new variant causes a compile error',
      ],
    },
  ],
};
