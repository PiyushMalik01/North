import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'relational-algebra-and-sql',
  name: 'Relational algebra and SQL',
  description:
    'The relational algebra operators and the SQL they underlie: joins, grouping, nested queries, NULL handling and views.',
  whyNow:
    'With tables and keys in place, you can now ask questions of them, first in the formal algebra and then in SQL.',
  difficulty: 'intermediate',
  estimatedHours: 10,
  syllabus: [
    'Selection, projection, rename, union, difference and Cartesian product',
    'Joins: theta, natural, left, right and full outer',
    'SELECT, WHERE, ORDER BY and duplicates with DISTINCT',
    'Aggregates, GROUP BY and HAVING',
    'Nested and correlated subqueries with IN, EXISTS and NOT IN',
    'NULL and three-valued logic',
    'Views and when a view is updatable',
  ],
  prerequisites: ['er-and-relational-model'],
  choice: [
    {
      key: 'dbms:relational-algebra-and-sql:q01',
      kind: 'QUIZ',
      prompt:
        'R(A, B) holds (1, a), (2, b), (3, b). S(B, C) holds (a, 10), (b, 20), (b, 30), (c, 40). How many tuples are in the natural join of R and S?',
      options: ['3', '4', '5', '7'],
      answer: 2,
      explanation: 'Tuple (1, a) matches one S row, and each of (2, b) and (3, b) matches two, so 1 + 2 + 2 = 5.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q02',
      kind: 'QUIZ',
      prompt:
        'R(A, B) holds (1, a), (2, d). S(B, C) holds (a, 10), (c, 20). How many tuples are in the full outer join of R and S on B?',
      options: ['1', '2', '3', '4'],
      answer: 2,
      explanation: 'One matched pair, plus the unmatched R tuple (2, d), plus the unmatched S tuple (c, 20), gives 3.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q03',
      kind: 'QUIZ',
      prompt:
        'Emp(dept, sal) holds (D1, 10), (D1, 20), (D2, 30), (D2, NULL), (D3, 5). What does SELECT dept, AVG(sal) FROM Emp GROUP BY dept HAVING COUNT(*) >= 2 return?',
      options: [
        '(D1, 15) and (D2, 30)',
        '(D1, 15) and (D2, 15)',
        '(D1, 15) only',
        '(D1, 15), (D2, 30) and (D3, 5)',
      ],
      answer: 0,
      explanation: 'D3 has one row and is filtered out, and AVG ignores the NULL, so D2 averages 30 over its single non-NULL value.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q04',
      kind: 'QUIZ',
      prompt:
        'R(x) holds 1, 2, 3 and S(y) holds 1 and NULL. What does SELECT x FROM R WHERE x NOT IN (SELECT y FROM S) return?',
      options: ['No rows', 'The rows 2 and 3', 'Only the row 3', 'An error'],
      answer: 0,
      explanation: 'For x = 2 or 3 the test against NULL is unknown, so NOT IN is never true; for x = 1 it is false.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q05',
      kind: 'QUIZ',
      prompt: 'Which relational algebra plan finds the ids of students who have not enrolled in any course?',
      options: [
        'Join Student with Enroll and project the id',
        'Union the id projections of both tables',
        'Take the product of both and select unequal ids',
        'Subtract the Enroll ids from the Student ids',
      ],
      answer: 3,
      explanation: 'Students with no enrolment are exactly the ids in Student that are absent from Enroll, which is a set difference.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q06',
      kind: 'QUIZ',
      prompt: 'Under the SQL standard rules, which view is not updatable?',
      options: [
        'A view over one table with a WHERE clause',
        'A view that groups rows and uses SUM',
        'A view of every column of one table',
        'A view of the key and one other column',
      ],
      answer: 1,
      explanation: 'A grouped row stands for many base rows, so the system cannot tell which base rows an update should change.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which relational algebra operator keeps only chosen columns?',
      options: ['Selection', 'Rename', 'Natural join', 'Projection'],
      answer: 3,
      explanation: 'Projection picks columns, while selection picks rows.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q08',
      kind: 'RAPID_FIRE',
      prompt: 'R has m tuples and S has n tuples. How many tuples does the Cartesian product of R and S have?',
      options: ['m + n', 'm * n', 'm^n', 'max(m, n)'],
      answer: 1,
      explanation: 'Every tuple of R pairs with every tuple of S.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which clause filters groups after aggregation?',
      options: ['WHERE', 'ORDER BY', 'GROUP BY', 'HAVING'],
      answer: 3,
      explanation: 'HAVING is applied to groups, while WHERE filters rows before grouping.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q10',
      kind: 'RAPID_FIRE',
      prompt: 'On an empty table, which aggregate returns 0 rather than NULL?',
      options: ['SUM(x)', 'COUNT(*)', 'AVG(x)', 'MAX(x)'],
      answer: 1,
      explanation: 'COUNT of no rows is 0, whereas SUM, AVG and MAX of no values are NULL.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q11',
      kind: 'RAPID_FIRE',
      prompt: 'A plain SELECT of some columns, without DISTINCT, returns',
      options: [
        'Duplicate rows as they occur',
        'Only distinct rows',
        'Rows sorted by the first column',
        'An error if rows repeat',
      ],
      answer: 0,
      explanation: 'SQL works on multisets, so duplicates stay unless DISTINCT removes them.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Union of two relations requires them to have',
      options: [
        'Equal numbers of tuples in both',
        'A shared key attribute in both',
        'Same degree, compatible domains',
        'Identical attribute names in both',
      ],
      answer: 2,
      explanation: 'Union-compatible relations have the same number of attributes with matching domains.',
    },
  ],
  reasoning: [
    {
      key: 'dbms:relational-algebra-and-sql:r01',
      prompt:
        'Explain the difference between WHERE and HAVING. Then write a query, in SQL or in words, for the departments that have at least 3 employees and an average salary above 50000, and say in what order the clauses are applied.',
      rubric: [
        'States that WHERE filters individual rows before grouping and HAVING filters groups after aggregation',
        'Says aggregates such as COUNT and AVG can appear in HAVING but not in WHERE',
        'Gives a correct query with GROUP BY on the department, and HAVING on COUNT(*) >= 3 and AVG(salary) > 50000',
        'Gives the logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY',
      ],
    },
    {
      key: 'dbms:relational-algebra-and-sql:r02',
      prompt:
        'A query uses x NOT IN (SELECT y FROM S) and S can contain NULL. Explain what goes wrong, show a rewrite with NOT EXISTS that behaves as intended, and say what each form returns when S holds NULL.',
      rubric: [
        'Explains that comparing x with NULL gives unknown, so NOT IN is never true once S holds a NULL',
        'States that the NOT IN query then returns no rows for any x not found in S',
        'Gives a NOT EXISTS rewrite that tests for a matching S row, correlated on x = y',
        'Explains that NOT EXISTS ignores NULL rows because they never match, so it returns the x values with no equal y',
      ],
    },
  ],
  practice: [
    {
      key: 'dbms:relational-algebra-and-sql:p01',
      kind: 'QUIZ',
      prompt:
        'R holds the values 1, 2, 3 and S holds 2, 3, 4, each in a single column A. How many tuples are in (R union S) minus (R intersect S)?',
      options: ['1', '2', '3', '4'],
      answer: 1,
      explanation: 'The union is {1, 2, 3, 4} and the intersection is {2, 3}, so only 1 and 4 remain.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:p02',
      kind: 'QUIZ',
      prompt: 'A column x holds 1, 2, 2, 3 and NULL. What does SELECT COUNT(DISTINCT x) return?',
      options: ['5', '4', '3', '2'],
      answer: 2,
      explanation: 'COUNT ignores NULL, and DISTINCT collapses the repeated 2, leaving 1, 2 and 3.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:p03',
      kind: 'QUIZ',
      prompt: 'Which query returns the departments that have no employee?',
      options: [
        'Dept LEFT JOIN Emp, keep rows where the Emp key IS NULL',
        'Dept INNER JOIN Emp, keep rows where the Emp key IS NULL',
        'Emp LEFT JOIN Dept, keep rows where the Dept key IS NULL',
        'Dept CROSS JOIN Emp, keep rows where the Emp key = NULL',
      ],
      answer: 0,
      explanation: 'The left join keeps every department, and an unmatched one has a NULL Emp key; an inner join never produces such a row.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:p04',
      kind: 'RAPID_FIRE',
      prompt: 'In logical evaluation order, which clause is processed first?',
      options: ['SELECT', 'HAVING', 'GROUP BY', 'WHERE'],
      answer: 3,
      explanation: 'Rows are filtered by WHERE before they are grouped, filtered again by HAVING and finally projected by SELECT.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which string matches the pattern LIKE a_c% ?',
      options: ['abcd', 'ac', 'abbc', 'bacd'],
      answer: 0,
      explanation: 'The underscore matches exactly one character, so a, b, c fits, and the percent sign matches the rest.',
    },
    {
      key: 'dbms:relational-algebra-and-sql:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which SQL command belongs to the data definition language?',
      options: ['SELECT', 'UPDATE', 'DELETE', 'ALTER'],
      answer: 3,
      explanation: 'ALTER changes a table definition, while the others work on data.',
    },
  ],
};
