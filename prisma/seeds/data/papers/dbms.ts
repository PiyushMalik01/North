import type { SeedPaper } from './types';

export const paper: SeedPaper = {
  slug: 'dbms-practice-1',
  subject: 'dbms',
  title: 'North practice paper: Database Management Systems',
  minutes: 60,
  questions: [
    {
      kind: 'CHOICE',
      topic: 'er-and-relational-model',
      prompt:
        'A relation schema with attributes P, Q, U and V has exactly one candidate key, the attribute set {P, Q}. How many superkeys does it have?',
      options: ['2', '6', '4', '8'],
      answer: 2,
      explanation: 'A superkey is any set that contains {P, Q}. The other two attributes can each be present or absent, so there are 2 * 2 = 4.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'er-and-relational-model',
      prompt:
        'Table Dept has the departments D1, D2 and D3. Table Emp holds 9 rows, with 4 employees in D1, 3 in D2 and 2 in D3, and its foreign key dept_id references Dept with ON DELETE CASCADE. After DELETE FROM Dept WHERE dept_id IN (\'D1\', \'D3\'), how many rows does Emp hold?',
      options: ['3', '5', '7', '9'],
      answer: 0,
      explanation: 'The cascade removes the 4 rows of D1 and the 2 rows of D3, which leaves the 3 rows of D2.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'relational-algebra-and-sql',
      prompt:
        'R(A, B) holds (1, a), (2, b), (2, c), (3, a) and S(B, C) holds (a, 10), (a, 20), (b, 30), (d, 40). How many rows does R LEFT OUTER JOIN S ON R.B = S.B return?',
      options: ['5', '6', '4', '7'],
      answer: 1,
      explanation: 'Value a matches 2 rows of S for each of 2 rows of R, giving 4. Value b gives 1, and the unmatched row (2, c) is kept once with NULLs, so 4 + 1 + 1 = 6.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'relational-algebra-and-sql',
      prompt:
        'Table T has one column x holding the values 3, 5, NULL, 7, 5. What does SELECT COUNT(*), COUNT(x), AVG(x) FROM T return?',
      options: ['4, 4, 5', '5, 5, 4', '5, 4, 4', '5, 4, 5'],
      answer: 3,
      explanation: 'COUNT(*) counts all 5 rows, COUNT(x) skips the NULL and counts 4, and AVG(x) ignores the NULL: 20 / 4 = 5.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'functional-dependencies-and-normalisation',
      prompt:
        'R(A, B, C, D, E) satisfies the dependencies A -> B, B -> C, CD -> E and E -> A. How many candidate keys does R have?',
      options: ['1', '4', '2', '3'],
      answer: 1,
      explanation: 'D is never on a right-hand side, so every key contains D. A, B, C and E determine each other in a cycle once D is present, so the keys are AD, BD, CD and DE.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'functional-dependencies-and-normalisation',
      prompt:
        'R(S, T, U, V) satisfies ST -> U and U -> V only. What is the highest normal form that R is in?',
      options: ['BCNF', '3NF but not BCNF', '2NF but not 3NF', '1NF but not 2NF'],
      answer: 2,
      explanation: 'The only key is ST. V depends on the non-key U, not on part of the key, so there is no partial dependency and R is in 2NF. U -> V is a transitive dependency, which breaks 3NF.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'transactions-and-concurrency-control',
      prompt:
        'Consider the schedule S: r2(A) r3(B) w2(A) r1(A) w3(B) r2(B) w1(C). Which serial order of T1, T2 and T3 is conflict-equivalent to S?',
      options: ['T3, T2, T1', 'T2, T3, T1', 'T1, T2, T3', 'None, the schedule has a cycle'],
      answer: 0,
      explanation: 'The conflicts are w3(B) before r2(B), giving T3 -> T2, and w2(A) before r1(A), giving T2 -> T1. The graph has no cycle and its only ordering is T3, T2, T1.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'transactions-and-concurrency-control',
      prompt:
        'Basic timestamp ordering is used with TS(T1) = 5, TS(T2) = 9 and TS(T3) = 12. Item X starts with read and write timestamps of 0. The operations arrive in the order r3(X), w2(X), r1(X), w3(X). Which operations are rejected?',
      options: ['Only r1(X)', 'Both w2(X) and r1(X)', 'Only w3(X)', 'Only w2(X)'],
      answer: 3,
      explanation: 'After r3(X) the read timestamp of X is 12. w2(X) has timestamp 9 < 12, so it is rejected. r1(X) only needs the write timestamp to be at most 5, and that is still 0. w3(X) passes because 12 is not below 12.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'indexing-and-file-organisation',
      prompt:
        'A file has 7000 records and a dense secondary index on a non-ordering key. An index entry takes 16 bytes and a block holds 1024 bytes. Each higher index level is sparse, with one entry per block of the level below and the same entry size, until a level fits in one block. How many block accesses fetch one record by its key, counting every index level and the one data block?',
      options: ['3', '5', '8', '4'],
      answer: 3,
      explanation: 'A block holds 1024 / 16 = 64 entries. Level 1 has ceil(7000 / 64) = 110 blocks, level 2 has ceil(110 / 64) = 2 blocks and level 3 has 1 block. That is 3 index accesses plus 1 data access, so 4.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'indexing-and-file-organisation',
      prompt:
        'An extendible hash file indexes keys by the low-order bits of their binary form. Each bucket holds at most 2 keys. It starts with global depth 1 and two empty buckets of local depth 1. A full bucket with local depth below the global depth splits without doubling the directory. The keys 4, 8, 6 and 12 are inserted in this order. How many directory entries and how many distinct buckets exist at the end?',
      options: ['4 entries, 4 buckets', '8 entries, 4 buckets', '8 entries, 8 buckets', '4 entries, 3 buckets'],
      answer: 1,
      explanation: 'Inserting 6 overflows the even bucket {4, 8}, so the directory doubles to depth 2 and gives {4, 8} and {6}. Inserting 12 overflows {4, 8, 12} at local depth 2, so the directory doubles to depth 3 with 8 entries. The buckets are {8}, {4, 12}, {6} and the untouched odd bucket, which is 4.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'query-processing-and-recovery',
      prompt:
        'R(A, B) has 1000 rows and S(B, C) has 2400 rows. Column B has 50 distinct values in R and 120 distinct values in S. Assume values are spread uniformly and every value of the smaller set also occurs in the larger set. Using the estimate |R| * |S| / max(V(R, B), V(S, B)), how many rows does the natural join R JOIN S have?',
      options: ['400', '48000', '20000', '2400000'],
      answer: 2,
      explanation: 'The estimate is 1000 * 2400 / max(50, 120) = 2,400,000 / 120 = 20,000 rows. Dividing by 50 gives 48,000, dividing by 50 * 120 gives 400, and no division gives the cross product.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'query-processing-and-recovery',
      prompt:
        'A system uses immediate update with undo and redo logging. The log holds: <T1 start>, <T1, A, 10, 20>, <T2 start>, <T2, B, 5, 8>, <T1 commit>, <checkpoint, active: T2>, <T3 start>, <T3, C, 1, 2>, <T2 commit>. The system then crashes. Recovery treats everything before the checkpoint as safely on disk. What must recovery do?',
      options: ['Redo T1 and T2, undo T3', 'Redo T2 and T3, undo nothing', 'Redo T2, undo T3', 'Undo T2 and T3, redo nothing'],
      answer: 2,
      explanation: 'T1 committed before the checkpoint, so it needs nothing. T2 was active at the checkpoint and committed afterwards, so it is redone. T3 never committed, so it is undone.',
      marks: 1,
    },
    {
      kind: 'WRITTEN',
      topic: 'relational-algebra-and-sql',
      prompt:
        'Table Sales(emp, region, amt) holds the rows (Ann, N, 50), (Ann, S, 70), (Bob, N, 40), (Bob, N, 90), (Cy, S, 30), (Cy, S, 20), (Cy, N, 10). Consider: SELECT emp, SUM(amt) FROM Sales WHERE amt >= 20 GROUP BY emp HAVING SUM(amt) > 55. (a) Give its result and the intermediate step after each clause. (b) What changes if the WHERE clause is dropped? (c) Why can the test amt >= 20 not simply be moved into HAVING?',
      modelAnswer:
        'FROM supplies all 7 rows. WHERE amt >= 20 removes (Cy, N, 10), leaving 6 rows. GROUP BY emp forms three groups with sums Ann 120, Bob 130 and Cy 50. HAVING SUM(amt) > 55 removes Cy, so the result is (Ann, 120) and (Bob, 130). If WHERE is dropped, Cy keeps the row of 10 and totals 60, which passes the HAVING test, so (Cy, 60) joins the result. WHERE filters individual rows before grouping, so it changes what is summed. HAVING filters whole groups after aggregation and may only use grouped columns and aggregates, so amt >= 20 is not allowed there as a row test. Even as an aggregate such as MIN(amt) >= 20 it would discard whole employees instead of single rows.',
      rubric: [
        'Evaluation order FROM, WHERE, GROUP BY, HAVING is stated with the intermediate rows.',
        'Group sums Ann 120, Bob 130, Cy 50 and the final two rows are correct.',
        'Without WHERE, Cy appears with 60.',
        'WHERE filters rows before grouping while HAVING filters groups after aggregation, so the test cannot just move.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'functional-dependencies-and-normalisation',
      prompt:
        'W(P, Q, R, S, T) satisfies PQ -> R, R -> S and S -> T. (a) Find the candidate key. (b) Decompose W into BCNF, showing each step and the dependency that forces it. (c) Argue that the decomposition is lossless. (d) Check whether it preserves the dependencies.',
      modelAnswer:
        'The closure of PQ is {P, Q, R, S, T}, and P and Q appear on no right-hand side, so PQ is the only candidate key. R -> S violates BCNF because R is not a superkey; its closure is {R, S, T}. Split W into W1(R, S, T) and W2(P, Q, R). In W1, R is the key and S -> T violates BCNF because S is not a superkey. Split W1 into (S, T) and (R, S). The final schemas are (P, Q, R), (R, S) and (S, T). Starting with S -> T instead gives (S, T) and (P, Q, R, S), and then R -> S gives the same three schemas. Each split is lossless because the shared attribute is a key of one part: R is a key of W1, and S is a key of (S, T). Every dependency sits inside one schema, so all are preserved.',
      rubric: [
        'Candidate key PQ with a closure argument.',
        'Identifies a violating dependency (R -> S or S -> T, in either order) and splits on it correctly.',
        'Reaches the schemas (P, Q, R), (R, S), (S, T).',
        'Lossless because the common attribute is a key of one side at each split.',
        'Dependency preservation checked for all three dependencies.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'transactions-and-concurrency-control',
      prompt:
        'T1 has timestamp 5 and T2 has timestamp 10. T1 holds an exclusive lock on A and T2 holds an exclusive lock on B. Then T1 requests B, and after that T2 requests A. (a) Show what happens under plain strict two-phase locking, using a wait-for graph. (b) Show the outcome under wait-die. (c) Show the outcome under wound-wait. (d) Say why an aborted transaction restarts with its original timestamp.',
      modelAnswer:
        'Under strict 2PL, T1 waits for T2 and T2 waits for T1. The wait-for graph has the cycle T1 -> T2 -> T1, so both are deadlocked and one must be chosen as a victim. Under wait-die, an older transaction may wait for a younger one but a younger one that meets an older holder dies. T1 is older and waits for B. When T2 asks for A, T2 is younger than the holder T1, so T2 dies, releases B, and T1 continues. Under wound-wait, an older requester wounds a younger holder. T1 asks for B held by T2, so T2 is aborted at once and T1 takes B. T2 later waits for T1 if it asks again. Neither scheme can form a cycle, because waits only go one way in age. The restarted transaction keeps timestamp 10 so that it grows relatively older and cannot starve.',
      rubric: [
        'Plain 2PL gives a wait-for cycle T1 -> T2 -> T1, a deadlock.',
        'Wait-die: T1 waits and T2 dies and releases B.',
        'Wound-wait: T1 wounds T2, which aborts, and T1 gets B.',
        'Waits go in one direction of age, so no cycle forms.',
        'Keeping the original timestamp prevents starvation.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'indexing-and-file-organisation',
      prompt:
        'A B+ tree allows at most 3 keys in every node and starts empty. The keys 10, 20, 30, 40, 50, 60, 70, 80, 90, 100 are inserted in this order. A leaf that would hold 4 keys splits into 2 and 2, and the first key of the right leaf is copied up. An internal node that would hold 4 keys keeps 2 keys on the left and 1 on the right, and the middle key moves up. (a) Draw the final tree. (b) How many node splits happened? (c) How many nodes are read to search for key 80?',
      modelAnswer:
        'Leaves split when 40, 60, 80 and 100 are inserted, copying up 30, 50, 70 and 90. After 80 the root holds 30, 50, 70. Adding 90 to the root would make 4 keys, so the root splits: 30 and 50 go left, 90 goes right, and 70 moves up as the new root. The final tree has root [70]. Its left child is the internal node [30, 50] over leaves [10, 20], [30, 40] and [50, 60]. Its right child is [90] over leaves [70, 80] and [90, 100]. That is 4 leaf splits plus 1 internal split, so 5 splits, and 8 nodes in all. A search for 80 reads the root, then the internal node [90], then the leaf [70, 80], so 3 nodes.',
      rubric: [
        'Leaf splits at 40, 60, 80 and 100 with copied-up keys 30, 50, 70, 90.',
        'Root split at the last insertion with 70 moving up as the new root.',
        'Final tree with root [70], internal nodes [30, 50] and [90], and five correct leaves.',
        'Five splits in total and three node reads for key 80.',
      ],
      marks: 7,
    },
  ],
};
