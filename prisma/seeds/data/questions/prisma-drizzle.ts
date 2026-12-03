import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'prisma-drizzle',
  choice: [
    {
      key: 'prisma-drizzle:q01',
      kind: 'QUIZ',
      prompt:
        'Given this Prisma model, what is the `author` field?\n`model Post {\n  id Int @id\n  authorId Int\n  author User @relation(fields: [authorId], references: [id])\n}`',
      options: [
        'A real column named author that stores the whole user object as JSON',
        'A relation field Prisma fills via authorId, no column of its own',
        'A second foreign key column that the next migration will add',
        'A database index that Prisma creates on the authorId column',
      ],
      answer: 1,
      explanation:
        'The scalar authorId is the real foreign key column, while author is only a relation field that Prisma resolves using it.',
    },
    {
      key: 'prisma-drizzle:q02',
      kind: 'QUIZ',
      prompt:
        'A page loops over 100 users and runs `prisma.post.findMany({ where: { authorId: u.id } })` for each one. What is the best fix?',
      options: [
        'Wrap the loop in `Promise.all` so all 100 queries run concurrently',
        'Add `select: { id: true }` to every inner query so each returns less',
        'Cache the users array in memory so it is never fetched a second time',
        'Load users with `include: { posts: true }` to batch the posts',
      ],
      answer: 3,
      explanation:
        'Using include (or a join) replaces one query per user with a fixed small number of queries, which removes the N+1 pattern.',
    },
    {
      key: 'prisma-drizzle:q03',
      kind: 'QUIZ',
      prompt:
        'You changed a column type in schema.prisma on a team project. Which command creates a reviewable SQL migration file and applies it in development?',
      options: [
        '`prisma migrate dev --name fix_type`',
        '`prisma db push --accept-data-loss`',
        '`prisma migrate deploy --schema schema.prisma`',
        '`prisma generate --no-engine`',
      ],
      answer: 0,
      explanation:
        'migrate dev writes a migration file you can commit and review, while db push changes the database without leaving any history.',
    },
    {
      key: 'prisma-drizzle:q04',
      kind: 'QUIZ',
      prompt:
        'In Drizzle, what is the type of `rows` here?\n`const rows = await db.select().from(users).where(eq(users.id, 1));`',
      options: [
        'A single user object, or undefined when no row matches',
        'An array of unknown values until you cast it',
        'An array of user rows typed from the table definition',
        'A number holding how many rows the query matched',
      ],
      answer: 2,
      explanation:
        'Drizzle infers the row type from the table schema, and select() always resolves to an array, even for one match.',
    },
    {
      key: 'prisma-drizzle:q05',
      kind: 'QUIZ',
      prompt:
        'Your Prisma queries work locally but fail when the route is deployed to an Edge runtime. What is the most likely cause?',
      options: [
        'Edge runtimes cannot run TypeScript, so Prisma code must be plain JS',
        'Edge has no raw TCP sockets, so use an HTTP driver or adapter',
        'Edge runtimes only allow SQLite databases, never Postgres or MySQL',
        'Edge runtimes cannot read the schema.prisma file at request time',
      ],
      answer: 1,
      explanation:
        'Edge runtimes usually cannot open the TCP sockets a normal Postgres driver needs, so you connect through an HTTP-based driver, adapter or proxy.',
    },
    {
      key: 'prisma-drizzle:q06',
      kind: 'QUIZ',
      prompt:
        'You add a field to schema.prisma and the migration succeeded, but TypeScript says the field does not exist on the model type. What should you do?',
      options: [
        'Run `prisma migrate reset` so the database is rebuilt from scratch',
        'Rename the field to camelCase in schema.prisma and migrate again',
        'Cast the query result to your own hand-written interface',
        'Run `prisma generate` so the client types are rebuilt',
      ],
      answer: 3,
      explanation:
        'The typed client is generated code, so it only knows about the new field after prisma generate runs.',
    },
    {
      key: 'prisma-drizzle:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which file holds your Prisma data models?',
      options: ['prisma.config.json', 'models.prisma', 'schema.prisma', 'db.prisma'],
      answer: 2,
      explanation: 'Prisma models are declared in prisma/schema.prisma.',
    },
    {
      key: 'prisma-drizzle:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which command regenerates the typed Prisma Client?',
      options: ['`prisma generate`', '`prisma format`', '`prisma validate`', '`prisma db pull`'],
      answer: 0,
      explanation: 'prisma generate builds the client and its types from schema.prisma.',
    },
    {
      key: 'prisma-drizzle:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What is the N+1 query problem?',
      options: [
        'Joining N+1 tables together in a single oversized query',
        'Running N+1 migrations at once against the same database',
        'A connection pool that opens N+1 sockets under load',
        'One query for the list, then one extra per row',
      ],
      answer: 3,
      explanation:
        'N+1 means one query fetches the list and then N extra queries fetch related data row by row.',
    },
    {
      key: 'prisma-drizzle:q10',
      kind: 'RAPID_FIRE',
      prompt: 'How do you define tables in Drizzle?',
      options: [
        'In a separate .drizzle schema file',
        'In plain TypeScript code',
        'In a JSON config file',
        'Only in raw SQL files',
      ],
      answer: 1,
      explanation:
        'Drizzle schemas are ordinary TypeScript, which is also where its types come from.',
    },
    {
      key: 'prisma-drizzle:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What does `prisma db seed` do?',
      options: [
        'Runs the seed script set up for the project',
        'Applies every pending migration to the database',
        'Deletes all rows in every table of the database',
        'Regenerates the Prisma Client from schema.prisma',
      ],
      answer: 0,
      explanation:
        'It runs the seed command you configured, usually a script that inserts starter data.',
    },
    {
      key: 'prisma-drizzle:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which change is safest to ship as a migration on a shared database?',
      options: [
        'Renaming a column in place',
        'Dropping a column the app still reads',
        'Adding a new nullable column',
        'Changing a column type with no backfill',
      ],
      answer: 2,
      explanation:
        'Adding a nullable column does not break running code or existing rows, so it is additive and safe.',
    },
  ],
  reasoning: [
    {
      key: 'prisma-drizzle:r01',
      prompt:
        'A dashboard lists 50 teams with their member counts and loads slowly. The query log shows 51 queries for one page view. Explain what is happening, how you would confirm it, and how you would fix it with Prisma or Drizzle.',
      rubric: [
        'Names the cause as an N+1 pattern: one query for the list plus one per row, usually from a loop or per-item fetch.',
        'Says how to confirm it, for example reading the query log or counting queries per request.',
        'Proposes a concrete fix such as include or a join, or a grouped count query, so the query count stays fixed.',
        'Explains why the fix helps: fewer round trips to the database instead of one per row.',
        'Mentions a check afterwards, such as the query count staying flat as the number of teams grows.',
      ],
    },
    {
      key: 'prisma-drizzle:r02',
      prompt:
        'Your team is starting an app that runs on an Edge runtime and shares one Postgres database across several developer branches. Choose Prisma or Drizzle, and explain how you would handle schema changes safely and what trade-offs you accept.',
      rubric: [
        'Makes a clear choice and ties it to real constraints such as Edge compatibility, bundle size or team familiarity.',
        'Describes schema changes as versioned migrations rather than pushing the schema directly.',
        'Says migrations on a shared database should be additive so older code keeps working.',
        'Names at least one trade-off, for example a generated client versus SQL-like TypeScript queries, or driver and adapter setup.',
        'Mentions how types stay in sync with the schema, through generation or inference.',
      ],
    },
  ],
};
