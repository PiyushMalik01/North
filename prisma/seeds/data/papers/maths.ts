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
      prompt: 'A connected planar graph has 8 vertices and 14 edges. How many faces does a planar drawing of it have, counting the outer face?',
      options: ['6', '9', '10', '8'],
      answer: 3,
      explanation: 'Euler formula V - E + F = 2 gives F = 2 - 8 + 14 = 8.',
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
      options: ['0.311', '0.267', '0.250', '0.500'],
      answer: 0,
      explanation: 'The probability is C(8, 2) * 0.25^2 * 0.75^6 = 28 * 0.0625 * 0.17798, which is about 0.311.',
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
      prompt: 'The matrix with rows (4, 1) and (2, 3) has 5 as an eigenvalue. Which vector is an eigenvector for 5?',
      options: ['(1, -2)', '(1, 1)', '(2, 1)', '(1, 2)'],
      answer: 1,
      explanation: 'Multiplying gives (4 + 1, 2 + 3) = (5, 5) = 5 * (1, 1). The vector (1, -2) belongs to the other eigenvalue, 2.',
      marks: 1,
    },
    {
      kind: 'WRITTEN',
      topic: 'combinatorics-and-recurrences',
      prompt:
        'Let f(n) be the number of binary strings of length n that contain no two adjacent 1s. (a) Find f(1) and f(2) and derive a recurrence for f(n) by looking at the last bit. (b) Use it to compute f(7). (c) Write the characteristic equation and say how fast f(n) grows.',
      modelAnswer:
        'For length 1 both strings 0 and 1 are allowed, so f(1) = 2. For length 2 the strings 00, 01 and 10 are allowed, so f(2) = 3. Take a valid string of length n. If it ends in 0, the first n - 1 bits can be any valid string, giving f(n - 1) choices. If it ends in 1, the bit before must be 0, and the first n - 2 bits are any valid string, giving f(n - 2). So f(n) = f(n - 1) + f(n - 2). Then f(3) = 5, f(4) = 8, f(5) = 13, f(6) = 21 and f(7) = 34. The characteristic equation is r^2 = r + 1, with roots (1 + sqrt 5) / 2 and (1 - sqrt 5) / 2. The larger root is about 1.618, so f(n) grows exponentially, roughly like 1.618^n.',
      rubric: [
        'f(1) = 2 and f(2) = 3 with the cases listed.',
        'Recurrence f(n) = f(n-1) + f(n-2) justified by splitting on the last bit.',
        'Correct table up to f(7) = 34.',
        'Characteristic equation r^2 = r + 1 and exponential growth of about 1.618^n.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'probability-and-statistics',
      prompt:
        'A disease affects 2 percent of a population. A test is positive for 95 percent of people who have the disease and negative for 90 percent of people who do not. (a) Find the probability that a random person tests positive. (b) Find the probability that a person who tests positive really has the disease. (c) Explain in a sentence why the answer to (b) is so much lower than 95 percent.',
      modelAnswer:
        'Let D be disease and T a positive test. P(D) = 0.02, P(T | D) = 0.95, and P(T | not D) = 1 - 0.90 = 0.10. By total probability, P(T) = 0.95 * 0.02 + 0.10 * 0.98 = 0.019 + 0.098 = 0.117. By Bayes theorem, P(D | T) = P(T | D) P(D) / P(T) = 0.019 / 0.117, which is about 0.162, so only about 16 percent. The answer is far below 95 percent because the disease is rare. Out of every 1000 people, 20 are ill and 19 of them test positive, but 980 are healthy and 98 of them also test positive. The false positives from the large healthy group outnumber the true positives, so most positive results are false alarms.',
      rubric: [
        'States P(T | not D) = 0.10 from the specificity.',
        'Computes P(T) = 0.019 + 0.098 = 0.117 by total probability.',
        'Applies Bayes theorem to get about 0.162.',
        'Explains the low value by the low base rate, with false positives outnumbering true positives.',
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
