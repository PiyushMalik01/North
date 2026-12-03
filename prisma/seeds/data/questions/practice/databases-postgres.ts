import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'databases-postgres',
  choice: [
    {
      key: 'databases-postgres:p01',
      kind: 'QUIZ',
      prompt:
        "`SELECT * FROM users WHERE LOWER(email) = 'a@x.com'` is slow even though `email` has a normal index. Why?",
      options: [
        'Indexes only work on columns that hold numbers, never text',
        'LOWER makes Postgres scan the whole table twice over',
        'The function on the column stops the plain index being used',
        'Indexes are ignored when a table has over a thousand rows',
      ],
      answer: 2,
      explanation:
        'A plain index on email cannot answer a search on LOWER(email), so you need an index on that expression.',
    },
    {
      key: 'databases-postgres:p02',
      kind: 'QUIZ',
      prompt:
        'Two requests both read `stock = 1` and then both subtract one, so you oversell. What prevents it?',
      options: [
        'Lock the row with `FOR UPDATE` inside a transaction',
        'Put a `sleep` of one second between the two requests',
        'Add an index on the `stock` column to speed it up',
        'Use `SELECT DISTINCT` to read the stock value',
      ],
      answer: 0,
      explanation: 'A row lock makes the second request wait until the first one has committed.',
    },
    {
      key: 'databases-postgres:p03',
      kind: 'QUIZ',
      prompt:
        'A `comments` table has `post_id REFERENCES posts(id) ON DELETE CASCADE`. What happens to the comments when a post is deleted?',
      options: [
        'They stay and point to a missing post',
        'The delete fails with an error',
        'Their post_id is changed to the oldest post',
        'They are deleted too',
      ],
      answer: 3,
      explanation: 'ON DELETE CASCADE removes the rows that reference the deleted row.',
    },
    {
      key: 'databases-postgres:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which keyword removes duplicate rows from a result?',
      options: ['`UNIQUE ONLY`', '`DISTINCT`', '`DROP DUPLICATES`', '`GROUP ALL`'],
      answer: 1,
      explanation: 'SELECT DISTINCT returns each different row only once.',
    },
    {
      key: 'databases-postgres:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which clause sorts the rows of a result?',
      options: ['`SORT BY`', '`GROUP BY`', '`ORDER BY`', '`ARRANGE`'],
      answer: 2,
      explanation: 'ORDER BY sets the sort order of the result rows.',
    },
    {
      key: 'databases-postgres:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What does `NULL = NULL` evaluate to in SQL?',
      options: ['`true`', '`false`', '`0`', '`NULL`'],
      answer: 3,
      explanation:
        'NULL means unknown, so comparing two unknowns gives unknown, and you test with IS NULL instead.',
    },
  ],
};
