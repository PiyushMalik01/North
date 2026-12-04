import type { SeedPaper } from './types';

export const paper: SeedPaper = {
  slug: 'maths-practice-1',
  subject: 'maths',
  title: 'North practice paper: Engineering Mathematics',
  minutes: 60,
  questions: [
    {
      kind: 'CHOICE',
      topic: 'sets-relations-and-functions',
      prompt:
        'Sets A, B and C have |A| = 42, |B| = 35 and |C| = 28. The pairwise overlaps are |A and B| = 12, |B and C| = 9 and |A and C| = 10, and the triple overlap |A and B and C| is 5. What is the size of the union of A, B and C?',
      options: ['74', '84', '89', '79'],
      answer: 3,
      explanation: 'By inclusion and exclusion: 42 + 35 + 28 - 12 - 9 - 10 + 5 = 105 - 31 + 5 = 79.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'sets-relations-and-functions',
      prompt:
        'An equivalence relation on a set of 7 elements has exactly three equivalence classes, of sizes 3, 2 and 2. How many ordered pairs does the relation contain?',
      options: ['17', '7', '21', '49'],
      answer: 0,
      explanation: 'Every class of size k contributes k * k ordered pairs and no pairs cross classes: 9 + 4 + 4 = 17.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'propositional-and-predicate-logic',
      prompt:
        'How many of the 8 truth assignments to p, q and r satisfy the formula (p -> q) AND (q -> r) AND (r -> p)?',
      options: ['1', '2', '3', '4'],
      answer: 1,
      explanation: 'The three implications form a cycle, so p, q and r must all have the same value. Only all true and all false work, so there are 2.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'propositional-and-predicate-logic',
      prompt:
        'The domain is {1, 2, 3} and Q(x, y) means x + y = 4. Statement A is: for all x there exists y with Q(x, y). Statement B is: there exists y such that for all x, Q(x, y). Which is correct?',
      options: ['Both are true', 'Both are false', 'A is true, B is false', 'A is false, B is true'],
      answer: 2,
      explanation: 'A holds, using y = 3, 2, 1 for x = 1, 2, 3. B fails because no single y makes x + y equal 4 for all three values of x.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'combinatorics-and-recurrences',
      prompt: 'A sequence has a(0) = 2, a(1) = 5 and a(n) = 3 a(n-1) - 2 a(n-2) for n >= 2. What is a(5)?',
      options: ['95', '96', '63', '127'],
      answer: 0,
      explanation: 'The terms are 2, 5, 11, 23, 47 and 95. The closed form is a(n) = 3 * 2^n - 1, which gives 96 - 1 = 95 for n = 5.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'combinatorics-and-recurrences',
      prompt:
        'How many solutions in integers does x1 + x2 + x3 + x4 = 15 have if every variable is at least 2?',
      options: ['35', '455', '120', '816'],
      answer: 2,
      explanation: 'Put yi = xi - 2 so that y1 + y2 + y3 + y4 = 7 with yi >= 0. The count is C(7 + 3, 3) = C(10, 3) = 120.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'graph-theory',
      prompt:
        'A simple graph has 17 edges. Four of its vertices have degree 4 and every other vertex has degree 3. How many vertices does it have?',
      options: ['9', '10', '11', '12'],
      answer: 1,
      explanation: 'The degree sum is 2 * 17 = 34. The four vertices contribute 16, so 18 / 3 = 6 more vertices have degree 3, and the total is 10.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'graph-theory',
      prompt: 'Two spanning trees of the complete graph K5, whose 5 vertices are labelled, are different when their edge sets differ. How many different spanning trees does K5 have?',
      options: ['25', '120', '625', '125'],
      answer: 3,
      explanation: 'By Cayley formula the number of labelled trees on n vertices is n^(n - 2) = 5^3 = 125. The value 120 is 5!, and 25 and 625 use the wrong exponents 2 and 4.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'probability-and-statistics',
      prompt:
        'Machine M1 makes 60 percent of a factory output and 2 percent of its items are defective. Machine M2 makes the other 40 percent and 5 percent of its items are defective. An item picked at random is defective. What is the probability that it came from M2?',
      options: ['0.400', '0.375', '0.625', '0.500'],
      answer: 2,
      explanation: 'P(defective) = 0.6 * 0.02 + 0.4 * 0.05 = 0.032, and P(M2 | defective) = 0.020 / 0.032 = 0.625.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'probability-and-statistics',
      prompt:
        'Eight independent trials each succeed with probability 0.25. What is the probability of exactly 2 successes, to three decimal places?',
      options: ['0.311', '0.267', '0.250', '0.011'],
      answer: 0,
      explanation: 'The probability is C(8, 2) * 0.25^2 * 0.75^6 = 28 * 0.0625 * 0.17798, which is about 0.311. Leaving out the factor C(8, 2) gives 0.011.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'linear-algebra',
      prompt: 'What is the determinant of the matrix with rows (2, 1, 3), (0, 4, 1) and (5, 2, 0)?',
      options: ['59', '-49', '-69', '-59'],
      answer: 3,
      explanation: 'Expanding along the first row: 2 * (0 - 2) - 1 * (0 - 5) + 3 * (0 - 20) = -4 + 5 - 60 = -59.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'linear-algebra',
      prompt: 'The system is 3x + 2y = 12 and 2x - y = 1. Cramer rule gives x as a ratio of two determinants. What is x?',
      options: ['3', '2', '-2', '-3'],
      answer: 1,
      explanation: 'The coefficient determinant is 3 * (-1) - 2 * 2 = -7. Replacing the x column by (12, 1) gives 12 * (-1) - 2 * 1 = -14, so x = -14 / -7 = 2. The value 3 is y, and -2 and -3 come from sign slips.',
      marks: 1,
    },
    {
      kind: 'WRITTEN',
      topic: 'combinatorics-and-recurrences',
      prompt:
        'A person climbs a staircase taking 1, 2 or 3 steps at a time, and the order of the steps matters. Let s(n) be the number of ways to climb exactly n stairs. (a) Justify a recurrence for s(n) by looking at the last step, and give the starting values. (b) Compute s(1) to s(7). (c) How many of the s(5) ways use at least one 3-step?',
      modelAnswer:
        'Set s(0) = 1, the one way of climbing nothing. Look at the last step of a climb of n stairs. It is 1, 2 or 3 steps, and before it the person climbed n - 1, n - 2 or n - 3 stairs. These cases are disjoint and cover every climb, so s(n) = s(n - 1) + s(n - 2) + s(n - 3) for n >= 3, with s(1) = 1 and s(2) = 2, namely 1+1 and 2. Then s(3) = 4, s(4) = 7, s(5) = 13, s(6) = 24 and s(7) = 44. For (c), the climbs that never use a 3-step use only steps 1 and 2, and their count t(n) = t(n - 1) + t(n - 2) with t(1) = 1 and t(2) = 2 gives 3, 5 and 8 for n = 3, 4 and 5. So 13 - 8 = 5 of the climbs use at least one 3-step.',
      rubric: [
        'Recurrence s(n) = s(n-1) + s(n-2) + s(n-3) justified by the last step, with s(1) = 1 and s(2) = 2.',
        'Table s(1) to s(7) = 1, 2, 4, 7, 13, 24, 44.',
        'Counts the 1-and-2-step climbs of 5 stairs as 8.',
        'Subtracts to get 13 - 8 = 5 climbs with a 3-step.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'probability-and-statistics',
      prompt:
        'A bag holds 3 red and 5 green balls. Two balls are drawn one after another without replacement, and X is the number of red balls drawn. (a) Give the distribution of X. (b) Find E[X] directly and again by linearity of expectation. (c) Find Var(X). (d) Given that the second ball is red, what is the probability that the first ball was red?',
      modelAnswer:
        'Draws are without replacement, so there are C(8, 2) = 28 equally likely pairs. P(X = 0) = C(5, 2) / 28 = 10/28, P(X = 1) = 3 * 5 / 28 = 15/28 and P(X = 2) = C(3, 2) / 28 = 3/28, which sum to 1. E[X] = 15/28 + 2 * 3/28 = 21/28 = 3/4. Linearity agrees: each draw is red with probability 3/8 by symmetry, so E[X] = 2 * 3/8 = 3/4. E[X^2] = 15/28 + 4 * 3/28 = 27/28, so Var(X) = 27/28 - 9/16 = 45/112, about 0.402. The draws are not independent, so the variance is not 2 * (3/8)(5/8). For (d), P(both red) = 3/28 and P(second red) = 3/8, so P(first red | second red) = (3/28) / (3/8) = 2/7.',
      rubric: [
        'Distribution 10/28, 15/28 and 3/28 for X = 0, 1, 2.',
        'E[X] = 3/4 both directly and by linearity with P(red) = 3/8 for each draw.',
        'Var(X) = 45/112 through E[X^2] = 27/28, noting that the draws are dependent.',
        'P(first red | second red) = (3/28) / (3/8) = 2/7.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'graph-theory',
      prompt:
        'Prove by induction on n that a tree with n vertices has exactly n - 1 edges. You may use that a tree is a connected graph with no cycle. State clearly the lemma about leaves that your induction step needs, and prove it.',
      modelAnswer:
        'Lemma: every tree with at least 2 vertices has a leaf, a vertex of degree 1. Take a longest path in the tree and let u be one end. If u had a neighbour off the path, the path could be extended. If it had a second neighbour on the path, the graph would contain a cycle. So u has exactly one neighbour and is a leaf. Now the induction. For n = 1 the tree has 0 edges, which is n - 1. Assume every tree with k vertices has k - 1 edges and take a tree T with k + 1 vertices, where k >= 1. By the lemma T has a leaf. Remove it with its single edge. The rest is still connected, since a leaf lies on no path between other vertices, and still has no cycle, so it is a tree with k vertices and k - 1 edges. Adding back the leaf edge gives k edges, which is (k + 1) - 1.',
      rubric: [
        'Base case n = 1 with 0 edges.',
        'Lemma that a tree with 2 or more vertices has a leaf, proved with a longest path.',
        'Argues that removing a leaf leaves a tree: still connected and acyclic.',
        'Induction step adds the one edge back: (k - 1) + 1 = k.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'linear-algebra',
      prompt:
        'Solve by Gaussian elimination: x + y + z = 6, 2x - y + z = 3, x + 2y - z = 2. Show the row operations and say what the determinant tells you. Then, for the system x + 2y = 3 and 2x + 4y = k, decide for which values of k there are no solutions, one solution or infinitely many, and give the reason.',
      modelAnswer:
        'Subtract 2 times row 1 from row 2 and row 1 from row 3. This gives -3y - z = -9 and y - 2z = -4. From the first, z = 9 - 3y. Putting that into the second gives y - 18 + 6y = -4, so y = 2, then z = 3, and x = 6 - 2 - 3 = 1. The solution is (1, 2, 3), and it checks in all three equations. The determinant of the coefficient matrix is 7, not zero, so the solution is unique. For the second system, subtract 2 times row 1 from row 2 to get 0 = k - 6. If k is not 6 there is a contradiction and no solution. If k = 6 the second equation is redundant, the rank is 1 and there are 2 unknowns, so one variable is free and there are infinitely many solutions. There is never exactly one solution, because the rank is below 2.',
      rubric: [
        'Row operations are shown and lead to y = 2 and z = 3.',
        'Solution (1, 2, 3) with x = 1 found by back substitution.',
        'Determinant 7, nonzero, so the solution is unique.',
        'Second system: 0 = k - 6, so no solution for k not 6 and infinitely many for k = 6, never exactly one.',
      ],
      marks: 7,
    },
  ],
};
