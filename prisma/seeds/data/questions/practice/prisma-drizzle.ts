import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'prisma-drizzle',
  choice: [
    {
      key: 'prisma-drizzle:p01',
      kind: 'QUIZ',
      prompt:
        'Your code calls `prisma.user.findUnique({ where: { email } })` and TypeScript complains that `email` is not allowed there. What is the fix?',
      options: [
        'Cast the argument with `as any` to silence it',
        'Switch to `findUniqueOrThrow`, which accepts any field',
        'Rename the `email` field to `id` in the schema',
        'Mark `email` as `@unique` and run a migration',
      ],
      answer: 3,
      explanation:
        'findUnique only accepts fields that are declared unique, so the schema must say email is unique.',
    },
    {
      key: 'prisma-drizzle:p02',
      kind: 'QUIZ',
      prompt: 'You need only `id` and `name` for 10,000 users. What is the best query?',
      options: [
        '`findMany()` and then delete the other fields in JavaScript',
        '`findMany({ select: { id: true, name: true } })`',
        '`findMany({ include: { posts: true } })`',
        '`findFirst()` called 10,000 times',
      ],
      answer: 1,
      explanation:
        'select makes the database return only the chosen columns, which keeps the response small.',
    },
    {
      key: 'prisma-drizzle:p03',
      kind: 'QUIZ',
      prompt:
        'You create an order and its order items and need both writes to succeed or both to fail. What do you use in Prisma?',
      options: [
        '`prisma.$transaction` so the writes commit together',
        'Two separate `create` calls one after the other',
        'Call `prisma.$connect()` before each of the writes',
        'Run a `findUnique` between the two writes to check',
      ],
      answer: 0,
      explanation: 'A transaction groups the writes so a failure rolls back all of them.',
    },
    {
      key: 'prisma-drizzle:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which Prisma Client method inserts one new row?',
      options: ['`insert`', '`add`', '`create`', '`push`'],
      answer: 2,
      explanation: 'create adds one record to the model table.',
    },
    {
      key: 'prisma-drizzle:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'Which Prisma Client method updates a row if it exists and creates it if it does not?',
      options: ['`merge`', '`replace`', '`save`', '`upsert`'],
      answer: 3,
      explanation: 'upsert combines update and create into one call.',
    },
    {
      key: 'prisma-drizzle:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which Prisma Client method returns a list of rows?',
      options: ['`findMany`', '`findAll`', '`getRows`', '`fetchList`'],
      answer: 0,
      explanation: 'findMany returns an array of the records that match the filter.',
    },
  ],
};
