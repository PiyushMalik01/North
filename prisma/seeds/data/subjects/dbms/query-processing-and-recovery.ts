import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'query-processing-and-recovery',
  name: 'Query processing and recovery',
  description:
    'How a query is evaluated and optimised, including join algorithms and external sorting, and how a database recovers from a crash using its log and checkpoints.',
  whyNow:
    'This ties the course together: the engine chooses a plan using the indexes you know, and the log keeps its transactions safe.',
  difficulty: 'advanced',
  estimatedHours: 10,
  syllabus: [
    'Steps of query processing: parse, optimise, execute',
    'External merge sort and its number of passes',
    'Join algorithms: nested loop, block nested loop, index nested loop, sort-merge and hash join',
    'Heuristic optimisation: pushing selections and projections, and left-deep join trees',
    'Cost estimation and selectivity',
    'Log-based recovery: write-ahead logging, deferred and immediate update, redo and undo',
    'Checkpoints and the recovery procedure after a crash',
  ],
  prerequisites: ['indexing-and-file-organisation', 'transactions-and-concurrency-control'],
  choice: [
    {
      key: 'dbms:query-processing-and-recovery:q01',
      kind: 'QUIZ',
      prompt:
        'R has 100 blocks and S has 20. A block nested loop join uses M = 12 buffer blocks: M - 2 for the outer relation, 1 for the inner and 1 for output. With the better outer relation, how many blocks are read?',
      options: ['220', '300', '2020', '2100'],
      answer: 0,
      explanation: 'With S outer the cost is 20 + ceil(20 / 10) * 100 = 220, against 100 + ceil(100 / 10) * 20 = 300 with R outer.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q02',
      kind: 'QUIZ',
      prompt:
        'A 1000-page file is sorted by external merge sort with 11 buffer pages. How many passes are needed, counting the pass that creates sorted runs?',
      options: ['2', '3', '4', '5'],
      answer: 1,
      explanation: 'The first pass gives ceil(1000 / 11) = 91 runs, and merging 10 at a time takes 91 to 10 to 1, which is 2 more passes.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q03',
      kind: 'QUIZ',
      prompt: 'Which is a standard heuristic of query optimisation?',
      options: [
        'Form the Cartesian product first',
        'Apply selections last',
        'Apply selections as early as possible',
        'Apply projections only at the end',
      ],
      answer: 2,
      explanation: 'Early selections shrink the intermediate relations that later operators must process.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q04',
      kind: 'QUIZ',
      prompt:
        'An immediate-update log reads <T1 start>, <T1, A, 10, 20>, <T2 start>, <T2, B, 5, 15>, <T1 commit>, and then the system crashes. What does recovery do?',
      options: [
        'Redo T1 and undo T2',
        'Undo T1 and redo T2',
        'Redo both transactions',
        'Undo both transactions',
      ],
      answer: 0,
      explanation: 'T1 has a commit record so it is redone, and T2 has none so its writes are undone with the old values.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q05',
      kind: 'QUIZ',
      prompt:
        'The log is <T1 start>, <T2 start>, <T1 commit>, <checkpoint, active = {T2}>, <T3 start>, <T3 commit>, then a crash. A checkpoint flushes all dirty pages, and T2 never commits. Which transactions are redone?',
      options: ['T1 and T3', 'T3 only', 'T2 and T3', 'T1 only'],
      answer: 1,
      explanation: 'T1 committed before the checkpoint so its changes are already on disk, T3 committed after it and is redone, and T2 is undone.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q06',
      kind: 'QUIZ',
      prompt:
        'R has 50 blocks and S has 30. A partitioned hash join with no recursive partitioning costs how many block transfers, ignoring the output and ignoring partially filled partition blocks?',
      options: ['80', '160', '1500', '240'],
      answer: 3,
      explanation: 'Reading both inputs and writing partitions costs 2 * 80, and reading the partitions again costs 80, so 3 * 80 = 240.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Write-ahead logging requires that',
      options: [
        'Data page is written before its log record',
        'Log is written to disk only after commit',
        'Log record reaches disk before the data page',
        'Log records stay in memory until a crash',
      ],
      answer: 2,
      explanation: 'The old and new values must be safe in the log before the page they describe can reach disk.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q08',
      kind: 'RAPID_FIRE',
      prompt: 'A sort-merge join needs both inputs to be',
      options: [
        'Indexed on the join attribute',
        'Hashed on the join attribute',
        'Smaller than memory',
        'Sorted on the join attribute',
      ],
      answer: 3,
      explanation: 'The merge step walks both inputs in join-attribute order, so they are sorted first if they are not already.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Pushing selections down the plan mainly reduces',
      options: [
        'The number of output columns',
        'The size of intermediate results',
        'The number of base relations',
        'The size of the log',
      ],
      answer: 1,
      explanation: 'Fewer rows reach the joins, so they have less to read and match.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Under deferred database modification, a log update record needs',
      options: [
        'Only the new value',
        'Only the old value',
        'Both old and new values',
        'No values, only the item name',
      ],
      answer: 0,
      explanation: 'Nothing is written to the database before commit, so undo is never needed and only redo information is kept.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q11',
      kind: 'RAPID_FIRE',
      prompt: 'A checkpoint record lets recovery',
      options: [
        'Skip undo work for every crash',
        'Ignore every committed transaction',
        'Limit how far back the log is scanned',
        'Restart without reading the log',
      ],
      answer: 2,
      explanation: 'Work done before the checkpoint is already on disk, so the older log need not be scanned in full.',
    },
    {
      key: 'dbms:query-processing-and-recovery:q12',
      kind: 'RAPID_FIRE',
      prompt: 'In a left-deep join tree,',
      options: [
        'Each join has a base relation as its left input',
        'All joins sit at the same level',
        'Every join takes two intermediate results as inputs',
        'Each join has a base relation as its right input',
      ],
      answer: 3,
      explanation: 'A left-deep tree grows on the left, so the right input of every join is a stored relation.',
    },
  ],
  reasoning: [
    {
      key: 'dbms:query-processing-and-recovery:r01',
      prompt:
        'Compare nested loop, block nested loop, sort-merge and hash join. For each, say what it needs and when it is a good choice, and say why the cost of a block nested loop join depends on which relation is the outer one.',
      rubric: [
        'Explains that nested loop compares every tuple pair, and that block nested loop reads the inner relation once per block of outer tuples held in memory',
        'Says the cost is b_outer + ceil(b_outer / (M - 2)) * b_inner, so the smaller relation should be outer',
        'Says sort-merge needs both inputs sorted on the join attribute and suits sorted data or inequality-free equi-joins with large inputs',
        'Says hash join partitions both inputs on the join attribute, costs about 3 times the total size, and only works for equality joins',
      ],
    },
    {
      key: 'dbms:query-processing-and-recovery:r02',
      prompt:
        'Explain log-based recovery with immediate update. Say what a log record holds, what write-ahead logging requires, how a checkpoint helps, and which transactions are redone and which undone after a crash.',
      rubric: [
        'Says an update record holds the transaction id, the item, the old value and the new value, with start and commit records',
        'States the write-ahead rule: the log record reaches stable storage before the data page, and the commit record before the commit is reported',
        'Says a checkpoint lists the active transactions after flushing dirty pages, so recovery need not look further back than needed',
        'Says transactions with a commit record are redone and those without are undone using the old values, scanning the log backward for undo',
      ],
    },
  ],
  practice: [
    {
      key: 'dbms:query-processing-and-recovery:p01',
      kind: 'QUIZ',
      prompt:
        'A 1000-page file is sorted by external merge sort with 10 buffer pages. Assume pass 0 fills every buffer page with data and sorts it as one run. How many sorted runs does pass 0 produce?',
      options: ['112', '100', '10', '990'],
      answer: 1,
      explanation: 'Each run is 10 pages long, so pass 0 makes ceil(1000 / 10) = 100 runs.',
    },
    {
      key: 'dbms:query-processing-and-recovery:p02',
      kind: 'QUIZ',
      prompt:
        'A table has 1000 rows and a column with 50 distinct values spread evenly. About how many rows does an equality selection on that column return?',
      options: ['1000', '50', '20', '2'],
      answer: 2,
      explanation: 'Each value matches an equal share, so 1000 / 50 = 20 rows.',
    },
    {
      key: 'dbms:query-processing-and-recovery:p03',
      kind: 'QUIZ',
      prompt:
        'A simple checkpoint flushes all dirty pages and the log to disk while no transaction is running. After a later crash, recovery can ignore which transactions?',
      options: ['Those committed before the checkpoint', 'Those committed after the checkpoint', 'Those active at the crash', 'Those aborted after the checkpoint'],
      answer: 0,
      explanation: 'Everything committed before the checkpoint is already on disk, so it needs no redo, while later transactions still need undo or redo.',
    },
    {
      key: 'dbms:query-processing-and-recovery:p04',
      kind: 'RAPID_FIRE',
      prompt: 'An index nested loop join needs an index on',
      options: ['The outer join attribute', 'Neither relation', 'Both relations', 'The inner join attribute'],
      answer: 3,
      explanation: 'For each outer tuple the index finds the matching inner tuples without scanning the inner relation.',
    },
    {
      key: 'dbms:query-processing-and-recovery:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which component chooses the cheapest evaluation plan?',
      options: ['The parser', 'The query optimiser', 'The execution engine', 'The recovery manager'],
      answer: 1,
      explanation: 'The optimiser compares candidate plans by estimated cost.',
    },
    {
      key: 'dbms:query-processing-and-recovery:p06',
      kind: 'RAPID_FIRE',
      prompt: 'During recovery, the undo phase scans the log',
      options: [
        'Backward from the log end',
        'Forward from the log start',
        'Outward from the middle',
        'In random order',
      ],
      answer: 0,
      explanation: 'Undo must reverse changes in the opposite order to how they were made, so it reads backward.',
    },
  ],
};
