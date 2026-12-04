import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'linear-algebra',
  name: 'Linear algebra',
  description:
    'Matrix operations, determinants, rank, solving systems of linear equations and eigenvalues and eigenvectors.',
  whyNow:
    'Matrices and linear maps are functions on vectors, so this topic closes the subject with the tools used in graphics, machine learning and numerical work.',
  difficulty: 'intermediate',
  estimatedHours: 10,
  syllabus: [
    'Matrix addition, product, transpose and why AB differs from BA',
    'Determinants of 2 x 2 and 3 x 3 matrices and the effect of row operations',
    'Inverse of a matrix and the adjoint method',
    'Rank and row echelon form',
    'Consistency and number of solutions of Ax = b using rank',
    'Eigenvalues and eigenvectors from the characteristic polynomial',
    'Trace and determinant as sum and product of eigenvalues',
  ],
  prerequisites: ['sets-relations-and-functions'],
  choice: [
    {
      key: 'maths:linear-algebra:q01',
      kind: 'QUIZ',
      prompt:
        'In this question [[a, b], [c, d]] is the matrix with rows (a, b) and (c, d). For A = [[1, 2], [3, 4]] and B = [[0, 1], [1, 0]], what is AB?',
      options: [
        '[[2, 1], [4, 3]]',
        '[[3, 4], [1, 2]]',
        '[[0, 2], [3, 0]]',
        '[[2, 4], [1, 3]]',
      ],
      answer: 0,
      explanation:
        'Row 1 of AB is (1 * 0 + 2 * 1, 1 * 1 + 2 * 0) = (2, 1) and row 2 is (4, 3). The matrix [[3, 4], [1, 2]] is BA, and [[0, 2], [3, 0]] multiplies entry by entry.',
    },
    {
      key: 'maths:linear-algebra:q02',
      kind: 'QUIZ',
      prompt:
        'What is the determinant of [[2, 3], [1, 4]]? ([[a, b], [c, d]] lists the rows.)',
      options: [
        '11',
        '-5',
        '8',
        '5',
      ],
      answer: 3,
      explanation:
        'det = ad - bc = 2 * 4 - 3 * 1 = 5. Using ad + bc gives 11.',
    },
    {
      key: 'maths:linear-algebra:q03',
      kind: 'QUIZ',
      prompt:
        'What is the determinant of [[1, 2, 3], [0, 1, 4], [5, 6, 0]]? (Rows are listed in order.)',
      options: [
        '31',
        '1',
        '-79',
        '-1',
      ],
      answer: 1,
      explanation:
        'Expanding along row 1: 1 * (0 - 24) - 2 * (0 - 20) + 3 * (0 - 5) = -24 + 40 - 15 = 1. Check by row operations: R3 - 5 R1 + 4 R2 gives the triangular matrix with diagonal 1, 1, 1.',
    },
    {
      key: 'maths:linear-algebra:q04',
      kind: 'QUIZ',
      prompt:
        'What is the rank of [[1, 2, 3], [2, 4, 6], [1, 0, 1]]? (Rows are listed in order.)',
      options: [
        '3',
        '2',
        '1',
        '0',
      ],
      answer: 1,
      explanation:
        'Row 2 is twice row 1, and row 3 is not a multiple of row 1, so exactly 2 rows are independent.',
    },
    {
      key: 'maths:linear-algebra:q05',
      kind: 'QUIZ',
      prompt:
        'How many solutions does the system x + y = 3, 2x + 2y = 7 have?',
      options: [
        'No solution',
        'Exactly one solution',
        'Infinitely many solutions',
        'Exactly two solutions',
      ],
      answer: 0,
      explanation:
        'Subtracting twice the first equation from the second gives 0 = 1, so it is inconsistent: the coefficient matrix has rank 1 and the augmented matrix has rank 2.',
    },
    {
      key: 'maths:linear-algebra:q06',
      kind: 'QUIZ',
      prompt:
        'What are the eigenvalues of [[2, 1], [1, 2]]? (Rows are listed in order.)',
      options: [
        '-1 and -3',
        '0 and 4',
        '1 and 3',
        '2 and 2',
      ],
      answer: 2,
      explanation:
        'The characteristic equation (2 - t)^2 - 1 = 0 gives t = 1 or t = 3. Check: the trace is 4 = 1 + 3 and the determinant is 3 = 1 * 3.',
    },
    {
      key: 'maths:linear-algebra:q07',
      kind: 'RAPID_FIRE',
      prompt:
        'A is a 3 x 3 matrix with det(A) = 4. What is det(2A)?',
      options: [
        '32',
        '8',
        '16',
        '12',
      ],
      answer: 0,
      explanation:
        'Each of the 3 rows is doubled, so the determinant is multiplied by 2^3 = 8: 32.',
    },
    {
      key: 'maths:linear-algebra:q08',
      kind: 'RAPID_FIRE',
      prompt:
        'A is a 2 x 3 matrix and B is a 3 x 4 matrix. What is the size of AB (rows x columns)?',
      options: [
        '2 x 4',
        '3 x 3',
        '2 x 3',
        '4 x 2',
      ],
      answer: 0,
      explanation:
        'The inner sizes (3 and 3) match and cancel, leaving the outer sizes 2 x 4.',
    },
    {
      key: 'maths:linear-algebra:q09',
      kind: 'RAPID_FIRE',
      prompt:
        'A square matrix A is invertible if and only if',
      options: [
        'its determinant is 1',
        'its trace is nonzero',
        'its determinant is nonzero',
        'all its entries are nonzero',
      ],
      answer: 2,
      explanation:
        'A nonzero determinant means full rank, so an inverse exists. Matrices with zero entries or zero trace can still be invertible.',
    },
    {
      key: 'maths:linear-algebra:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the sum of the eigenvalues of [[3, 1], [2, 4]]? (Rows are listed in order.)',
      options: [
        '10',
        '7',
        '5',
        '12',
      ],
      answer: 1,
      explanation:
        'The sum equals the trace, 3 + 4 = 7. The eigenvalues are 2 and 5 (product 10 = det).',
    },
    {
      key: 'maths:linear-algebra:q11',
      kind: 'RAPID_FIRE',
      prompt:
        'A 3 x 3 matrix A has rank 2. What is det(A)?',
      options: [
        '0',
        '1',
        '2',
        'It cannot be determined',
      ],
      answer: 0,
      explanation:
        'Rank below 3 means the rows are dependent, so the determinant is 0.',
    },
    {
      key: 'maths:linear-algebra:q12',
      kind: 'RAPID_FIRE',
      prompt:
        'A homogeneous system Ax = 0 has 4 unknowns and the coefficient matrix has rank 3. What is the dimension of its solution space?',
      options: [
        '3',
        '4',
        '0',
        '1',
      ],
      answer: 3,
      explanation:
        'The number of free variables is the number of unknowns minus the rank: 4 - 3 = 1.',
    },
  ],
  reasoning: [
    {
      key: 'maths:linear-algebra:r01',
      prompt:
        'Consider x + y + z = 6, x + 2y + 3z = 10 and x + 2y + k z = m. Explain, using rank, for which k and m the system has a unique solution, no solution or infinitely many solutions.',
      rubric: [
        'Subtracts equation 2 from equation 3 to get (k - 3) z = m - 10',
        'If k is not 3, z is determined, then y and x, so the solution is unique (rank 3)',
        'If k = 3 and m is not 10, the last equation reads 0 = nonzero, so there is no solution (rank of A is 2, augmented is 3)',
        'If k = 3 and m = 10, the rank is 2 for both matrices with 3 unknowns, so infinitely many solutions',
      ],
    },
    {
      key: 'maths:linear-algebra:r02',
      prompt:
        'Find the eigenvalues and eigenvectors of [[4, 1], [2, 3]] (rows are listed in order), and check your eigenvalues using the trace and determinant.',
      rubric: [
        'Writes the characteristic equation t^2 - 7t + 10 = 0',
        'Finds the eigenvalues 2 and 5',
        'Solves (A - tI)v = 0 to get an eigenvector for 5 (any non-zero multiple of (1, 1)) and for 2 (any non-zero multiple of (1, -2))',
        'Checks that the eigenvalues sum to the trace 7 and multiply to the determinant 10',
      ],
    },
  ],
  practice: [
    {
      key: 'maths:linear-algebra:p01',
      kind: 'QUIZ',
      prompt:
        'For A = [[1, 2], [0, 1]] (rows are listed in order), what is A^3?',
      options: [
        '[[1, 8], [0, 1]]',
        '[[1, 4], [0, 1]]',
        '[[1, 5], [0, 1]]',
        '[[1, 6], [0, 1]]',
      ],
      answer: 3,
      explanation:
        'A^2 = [[1, 4], [0, 1]] and A^3 = A^2 * A = [[1, 6], [0, 1]]; the top right entry grows by 2 each time.',
    },
    {
      key: 'maths:linear-algebra:p02',
      kind: 'QUIZ',
      prompt:
        'What is the inverse of [[1, 2], [3, 5]]? (Rows are listed in order.)',
      options: [
        '[[5, -2], [-3, 1]]',
        '[[-5, 2], [3, -1]]',
        '[[-5, 3], [2, -1]]',
        '[[-5, -2], [-3, -1]]',
      ],
      answer: 1,
      explanation:
        'The determinant is 5 - 6 = -1. The inverse is (1 / det) * [[5, -2], [-3, 1]] = [[-5, 2], [3, -1]]. The option [[5, -2], [-3, 1]] forgets to divide by the determinant.',
    },
    {
      key: 'maths:linear-algebra:p03',
      kind: 'QUIZ',
      prompt:
        'What are the eigenvalues of [[2, 5], [0, 3]]? (Rows are listed in order.)',
      options: [
        '5 and 0',
        '2 and 5',
        '2 and 3',
        '3 and 5',
      ],
      answer: 2,
      explanation:
        'The matrix is triangular, so its eigenvalues are the diagonal entries 2 and 3.',
    },
    {
      key: 'maths:linear-algebra:p04',
      kind: 'RAPID_FIRE',
      prompt:
        'For matrices A and B for which the product is defined, (AB)^T equals',
      options: [
        'B^T A^T',
        'A^T B^T',
        'A B',
        'A^T + B^T',
      ],
      answer: 0,
      explanation:
        'Transposing reverses the order of a product.',
    },
    {
      key: 'maths:linear-algebra:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the largest possible rank of a 3 x 5 matrix?',
      options: [
        '5',
        '8',
        '3',
        '15',
      ],
      answer: 2,
      explanation:
        'The rank cannot exceed the number of rows or the number of columns, so it is at most 3.',
    },
    {
      key: 'maths:linear-algebra:p06',
      kind: 'RAPID_FIRE',
      prompt:
        'If two rows of a square matrix are interchanged, its determinant is',
      options: [
        'multiplied by 2',
        'left unchanged',
        'replaced by zero',
        'multiplied by -1',
      ],
      answer: 3,
      explanation:
        'A row swap flips the sign of the determinant.',
    },
  ],
};
