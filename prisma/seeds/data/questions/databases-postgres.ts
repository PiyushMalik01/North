import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'databases-postgres',
  choice: [
    {
      key: 'databases-postgres:q01',
      kind: 'QUIZ',
      prompt:
        'The query `SELECT * FROM orders WHERE customer_id = 42` is slow on 10 million rows, and `EXPLAIN` shows a sequential scan. What is the best fix?',
      options: [
        'Select fewer columns instead of using `*`',
        'Create an index on `orders(customer_id)`',
        'Rewrite the filter as a subquery',
        'Store the orders as one JSONB column',
      ],
      answer: 1,
      explanation:
        'An index on the filtered column lets Postgres jump to the matching rows instead of reading the whole table.',
    },
    {
      key: 'databases-postgres:q02',
      kind: 'QUIZ',
      prompt:
        'You debit account A and then credit account B in two statements. How do you make sure both happen or neither does, even if the server crashes in between?',
      options: [
        'Run the two statements on separate connections',
        'Add an index on the `balance` and `id` columns',
        'Run `SELECT ... FOR SHARE` before each update',
        'Wrap both in a `BEGIN` and `COMMIT` pair',
      ],
      answer: 3,
      explanation:
        'A transaction is atomic, so an uncommitted debit is rolled back and never appears without its matching credit.',
    },
    {
      key: 'databases-postgres:q03',
      kind: 'QUIZ',
      prompt:
        'Three users exist, and only two of them have orders. Which join returns all three users, with NULL order columns for the one without orders?',
      options: [
        '`users LEFT JOIN orders`',
        '`users INNER JOIN orders`',
        '`users CROSS JOIN orders`',
        '`orders LEFT JOIN users`',
      ],
      answer: 0,
      explanation:
        'A left join keeps every row from the left table and fills the right side with NULL when no match exists.',
    },
    {
      key: 'databases-postgres:q04',
      kind: 'QUIZ',
      prompt: 'Which data is the best fit for a JSONB column instead of separate columns?',
      options: [
        'Order totals that you sum and sort every day',
        'The `org_id` column that every query joins on',
        'Loosely shaped settings that vary per user',
        'A `price` column used in range filters and sorts',
      ],
      answer: 2,
      explanation:
        'JSONB suits flexible, rarely filtered data, while core relational fields need real columns, types and constraints.',
    },
    {
      key: 'databases-postgres:q05',
      kind: 'QUIZ',
      prompt:
        'A `projects` table repeats `owner_name` and `owner_email` in every row. Which design is better?',
      options: [
        'Keep the copies and update every row on a change',
        'A `users` table, with an `owner_id` foreign key',
        'Store the owner details as one comma separated string',
        'Move the owner fields into a `jsonb` column on projects',
      ],
      answer: 1,
      explanation:
        'Storing each fact once and referencing it with a foreign key avoids copies that drift out of sync.',
    },
    {
      key: 'databases-postgres:q06',
      kind: 'QUIZ',
      prompt:
        'You add the policy `USING (org_id = current_org())` to a new table, but every tenant can still read all rows. What is the most likely missing step?',
      options: [
        'An index on `org_id`',
        'A foreign key to the orgs table',
        'Running inside a `SERIALIZABLE` transaction',
        '`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`',
      ],
      answer: 3,
      explanation: 'Policies have no effect until row level security is enabled on the table.',
    },
    {
      key: 'databases-postgres:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which constraint uniquely identifies each row in a table?',
      options: ['`PRIMARY KEY`', '`FOREIGN KEY`', '`CHECK`', '`DEFAULT`'],
      answer: 0,
      explanation: 'A primary key is unique and not null, so it names exactly one row.',
    },
    {
      key: 'databases-postgres:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which command shows the plan Postgres will use for a query?',
      options: ['`DESCRIBE`', '`SHOW PLAN`', '`EXPLAIN`', '`PROFILE`'],
      answer: 2,
      explanation:
        'EXPLAIN prints the query plan, and EXPLAIN ANALYZE also runs it and adds real timings.',
    },
    {
      key: 'databases-postgres:q09',
      kind: 'RAPID_FIRE',
      prompt: 'In ACID, what does the A stand for?',
      options: ['Available', 'Asynchronous', 'Authenticated', 'Atomic'],
      answer: 3,
      explanation: 'Atomicity means a transaction either fully applies or not at all.',
    },
    {
      key: 'databases-postgres:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which clause filters groups after a `GROUP BY`?',
      options: ['`HAVING`', '`WHERE`', '`FILTER BY`', '`ORDER BY`'],
      answer: 0,
      explanation:
        'WHERE filters rows before grouping, while HAVING filters the groups afterwards.',
    },
    {
      key: 'databases-postgres:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which JSONB operator extracts a field as text?',
      options: ['`->`', '`@>`', '`->>`', '`?`'],
      answer: 2,
      explanation: 'The ->> operator returns the value as text, while -> returns it as jsonb.',
    },
    {
      key: 'databases-postgres:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What does a foreign key guarantee?',
      options: [
        'Fast lookups through an index on that column',
        'The referenced row exists in the other table',
        'Every value in the column is unique across rows',
        'The column can never hold NULL values',
      ],
      answer: 1,
      explanation:
        'A foreign key enforces referential integrity, though it does not create an index by itself.',
    },
  ],
  reasoning: [
    {
      key: 'databases-postgres:r01',
      prompt:
        'A dashboard query that joins orders and customers takes 3 seconds in production. Describe your debugging path from the first command you run to the change you ship, what in the output tells you where the time goes, and how you confirm the fix worked and has no side effects.',
      rubric: [
        'Starts with EXPLAIN (ANALYZE) on the real query to see the plan and actual times.',
        'Looks for a sequential scan on a large table, a poor join, or a misleading row estimate as the cause.',
        'Adds an index that matches the filter or join columns, and ships it as a versioned migration.',
        'Re-runs EXPLAIN to confirm the plan and time improved, and notes the write cost of extra indexes.',
      ],
    },
    {
      key: 'databases-postgres:r02',
      prompt:
        'You are modeling a multi-tenant SaaS with organizations, users, projects and invoices. Explain how you would structure the tables and relations, where you would and would not use JSONB, and how you would stop one tenant from reading another tenant data.',
      rubric: [
        'Normalizes into separate tables linked with foreign keys, with tenant ownership such as org_id on tenant data.',
        'Uses JSONB only for flexible or loosely shaped data, and keeps queried fields like amounts and ids as real typed columns.',
        'Isolates tenants with row level security policies, enabled on each table, or with equivalent checks on every query.',
        'Mentions indexes on foreign key and tenant columns, or transactions for multi-row writes.',
      ],
    },
  ],
};
