import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'probability-and-statistics',
  name: 'Probability and statistics',
  description:
    'Conditional probability, independence, the total probability rule and Bayes theorem, expectation and variance, and the binomial and uniform distributions.',
  whyNow:
    'Probability relies on counting and set operations, so it follows combinatorics.',
  difficulty: 'intermediate',
  estimatedHours: 9,
  syllabus: [
    'Sample spaces, events and the axioms of probability',
    'Conditional probability and the multiplication rule',
    'Independent events',
    'Total probability and Bayes theorem',
    'Random variables, expectation and its linearity',
    'Variance and standard deviation',
    'Binomial and uniform distributions',
  ],
  prerequisites: ['combinatorics-and-recurrences'],
  choice: [
    {
      key: 'maths:probability-and-statistics:q01',
      kind: 'QUIZ',
      prompt:
        'Two fair six-sided dice are rolled. What is the probability that the sum is 7?',
      options: [
        '1/12',
        '7/36',
        '1/9',
        '1/6',
      ],
      answer: 3,
      explanation:
        'Six of the 36 equally likely outcomes sum to 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). So 6/36 = 1/6.',
    },
    {
      key: 'maths:probability-and-statistics:q02',
      kind: 'QUIZ',
      prompt:
        'P(A) = 0.4, P(B) = 0.5 and P(A and B) = 0.2. What is P(A or B)?',
      options: [
        '0.9',
        '0.7',
        '0.1',
        '0.3',
      ],
      answer: 1,
      explanation:
        'P(A or B) = 0.4 + 0.5 - 0.2 = 0.7. Adding without subtracting the overlap gives 0.9.',
    },
    {
      key: 'maths:probability-and-statistics:q03',
      kind: 'QUIZ',
      prompt:
        'Two cards are drawn without replacement from a standard 52-card deck. What is the probability that both are aces?',
      options: [
        '1/221',
        '1/169',
        '1/26',
        '1/13',
      ],
      answer: 0,
      explanation:
        '(4/52) * (3/51) = 12/2652 = 1/221. The 1/169 is the answer if the first card is put back.',
    },
    {
      key: 'maths:probability-and-statistics:q04',
      kind: 'QUIZ',
      prompt:
        'In a population 10 percent have a condition D. A test is positive for 90 percent of people with D and also for 10 percent of people without D. A person tests positive. What is P(D | positive), the probability of D given a positive result?',
      options: [
        '0.9',
        '0.09',
        '0.5',
        '0.18',
      ],
      answer: 2,
      explanation:
        'By Bayes: P(D and +) = 0.1 * 0.9 = 0.09 and P(+) = 0.09 + 0.9 * 0.1 = 0.18, so 0.09 / 0.18 = 0.5. Check: of 1000 people, 90 sick and 90 healthy test positive.',
    },
    {
      key: 'maths:probability-and-statistics:q05',
      kind: 'QUIZ',
      prompt:
        'X is the sum of the numbers shown by two fair dice. What is E[X], the expected value of X?',
      options: [
        '7',
        '6',
        '8',
        '12',
      ],
      answer: 0,
      explanation:
        'By linearity, E[X] = 3.5 + 3.5 = 7.',
    },
    {
      key: 'maths:probability-and-statistics:q06',
      kind: 'QUIZ',
      prompt:
        'A fair coin is tossed 5 times. What is the probability of exactly 2 heads?',
      options: [
        '1/8',
        '5/16',
        '5/8',
        '1/4',
      ],
      answer: 1,
      explanation:
        'C(5, 2) / 2^5 = 10 / 32 = 5/16.',
    },
    {
      key: 'maths:probability-and-statistics:q07',
      kind: 'RAPID_FIRE',
      prompt:
        'X is binomial with n = 20 and p = 0.3. What is its variance?',
      options: [
        '6.0',
        '1.8',
        '4.2',
        '14.0',
      ],
      answer: 2,
      explanation:
        'The variance is n * p * (1 - p) = 20 * 0.3 * 0.7 = 4.2. The 6 is the mean.',
    },
    {
      key: 'maths:probability-and-statistics:q08',
      kind: 'RAPID_FIRE',
      prompt:
        'A and B are independent with P(A) = 0.3 and P(B) = 0.6. What is P(A and B)?',
      options: [
        '0.18',
        '0.9',
        '0.72',
        '0.3',
      ],
      answer: 0,
      explanation:
        'Independence gives P(A and B) = P(A) * P(B) = 0.18. The 0.72 is P(A or B).',
    },
    {
      key: 'maths:probability-and-statistics:q09',
      kind: 'RAPID_FIRE',
      prompt:
        'X is uniformly distributed on the interval [0, 10]. What is P(3 <= X <= 7)?',
      options: [
        '0.3',
        '0.7',
        '0.4',
        '0.5',
      ],
      answer: 2,
      explanation:
        'The probability is the length of the interval over the total length: 4 / 10 = 0.4.',
    },
    {
      key: 'maths:probability-and-statistics:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'X is uniformly distributed on [0, 12]. What is its variance, using Var(X) = (b - a)^2 / 12?',
      options: [
        '144',
        '6',
        '36',
        '12',
      ],
      answer: 3,
      explanation:
        '(12 - 0)^2 / 12 = 144 / 12 = 12. The 144 forgets the division, and 6 is the mean.',
    },
    {
      key: 'maths:probability-and-statistics:q11',
      kind: 'RAPID_FIRE',
      prompt:
        'P(A | B) = 0.5 and P(B) = 0.4. What is P(A and B)?',
      options: [
        '0.9',
        '0.8',
        '0.5',
        '0.2',
      ],
      answer: 3,
      explanation:
        'The multiplication rule gives P(A and B) = P(A | B) * P(B) = 0.5 * 0.4 = 0.2.',
    },
    {
      key: 'maths:probability-and-statistics:q12',
      kind: 'RAPID_FIRE',
      prompt:
        'Urn 1 has 3 red and 1 blue ball, and urn 2 has 1 red and 3 blue. An urn is picked with probability 0.6 for urn 1 and 0.4 for urn 2, then a ball is drawn. What is P(red)?',
      options: [
        '0.5',
        '0.55',
        '0.45',
        '0.75',
      ],
      answer: 1,
      explanation:
        'Total probability: 0.6 * 0.75 + 0.4 * 0.25 = 0.45 + 0.10 = 0.55. Check: P(blue) = 0.6 * 0.25 + 0.4 * 0.75 = 0.45.',
    },
  ],
  reasoning: [
    {
      key: 'maths:probability-and-statistics:r01',
      prompt:
        'A condition affects 2 percent of a population. A test detects it in 98 percent of people who have it and gives a false positive for 5 percent of people who do not. A person tests positive. Find the probability they have the condition, and explain why it is far lower than 98 percent.',
      rubric: [
        'Writes Bayes theorem or builds a tree: P(D | +) = P(+ | D) P(D) / P(+)',
        'Computes P(+) = 0.02 * 0.98 + 0.98 * 0.05 = 0.0686',
        'Gets P(D | +) = 0.0196 / 0.0686 = 2/7, about 0.29',
        'Explains that healthy people are so common that their false positives outnumber the true positives',
      ],
    },
    {
      key: 'maths:probability-and-statistics:r02',
      prompt:
        'Using linearity of expectation, find the expected sum of two fair dice. Then find the variance of one die and of the sum of two independent dice, and say why independence is needed.',
      rubric: [
        'Gives E[X] = 3.5 for one die and 7 for two by linearity, which holds without independence',
        'Computes E[X^2] = 91/6 and Var(X) = 91/6 - 49/4 = 35/12',
        'Concludes Var of the sum of two independent dice is 35/6',
        'Explains that variances add only when the variables are independent (covariance is zero)',
      ],
    },
  ],
  practice: [
    {
      key: 'maths:probability-and-statistics:p01',
      kind: 'QUIZ',
      prompt:
        'A box holds 4 red and 6 blue balls. Two balls are drawn without replacement. What is the probability that both are blue?',
      options: [
        '9/25',
        '2/5',
        '1/3',
        '1/4',
      ],
      answer: 2,
      explanation:
        'C(6, 2) / C(10, 2) = 15 / 45 = 1/3. The 9/25 is the answer when the first ball is replaced.',
    },
    {
      key: 'maths:probability-and-statistics:p02',
      kind: 'QUIZ',
      prompt:
        'A game pays 10 rupees with probability 0.2 and loses 3 rupees with probability 0.8. What is the expected gain per play, in rupees?',
      options: [
        '-0.4',
        '0.4',
        '7.0',
        '-2.4',
      ],
      answer: 0,
      explanation:
        'E = 10 * 0.2 - 3 * 0.8 = 2 - 2.4 = -0.4, so the player loses on average.',
    },
    {
      key: 'maths:probability-and-statistics:p03',
      kind: 'QUIZ',
      prompt:
        'A fair coin is tossed 4 times. What is the probability of at least one head?',
      options: [
        '1/16',
        '15/16',
        '7/8',
        '13/16',
      ],
      answer: 1,
      explanation:
        'Use the complement: 1 - P(no heads) = 1 - (1/2)^4 = 15/16.',
    },
    {
      key: 'maths:probability-and-statistics:p04',
      kind: 'RAPID_FIRE',
      prompt:
        'A and B are mutually exclusive with P(A) = 0.3 and P(B) = 0.5. What is P(A or B)?',
      options: [
        '0.15',
        '0.2',
        '0.5',
        '0.8',
      ],
      answer: 3,
      explanation:
        'The events cannot both happen, so there is no overlap to subtract: 0.3 + 0.5 = 0.8.',
    },
    {
      key: 'maths:probability-and-statistics:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the mean of a binomial distribution with n = 40 and p = 0.25?',
      options: [
        '10',
        '30',
        '7.5',
        '15',
      ],
      answer: 0,
      explanation:
        'The mean is n * p = 40 * 0.25 = 10. The 7.5 is the variance n * p * (1 - p).',
    },
    {
      key: 'maths:probability-and-statistics:p06',
      kind: 'RAPID_FIRE',
      prompt:
        'Two events A and B are independent exactly when',
      options: [
        'P(A and B) = 0',
        'P(A and B) = P(A) * P(B)',
        'P(A or B) = P(A) + P(B)',
        'P(A | B) = P(B | A)',
      ],
      answer: 1,
      explanation:
        'Independence means knowing one event does not change the probability of the other, which is the product rule. P(A and B) = 0 means mutually exclusive.',
    },
  ],
};
