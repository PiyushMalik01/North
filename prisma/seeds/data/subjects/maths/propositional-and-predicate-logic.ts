import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'propositional-and-predicate-logic',
  name: 'Propositional and predicate logic',
  description:
    'Truth tables, logical equivalence, implication and its variants, quantifiers over a domain, negating quantified statements and the standard rules of inference.',
  whyNow:
    'Logic is the language every later proof and definition in discrete mathematics is written in, so it comes first.',
  difficulty: 'beginner',
  estimatedHours: 7,
  syllabus: [
    'Propositions, connectives and truth tables',
    'Tautologies, contradictions and logical equivalence',
    'Implication, converse, inverse and contrapositive',
    'De Morgan laws and simplifying formulas',
    'Predicates and the quantifiers for all and there exists over a domain',
    'Negating quantified statements and nested quantifiers',
    'Rules of inference: modus ponens, modus tollens, hypothetical syllogism',
  ],
  prerequisites: [],
  choice: [
    {
      key: 'maths:propositional-and-predicate-logic:q01',
      kind: 'QUIZ',
      prompt:
        'In this subject, p -> q means "p implies q". When is p -> q false?',
      options: [
        'p is false and q is true',
        'p and q are both false',
        'p is true and q is false',
        'p and q are both true',
      ],
      answer: 2,
      explanation:
        'An implication fails only when the hypothesis is true and the conclusion is false; every other row is true.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q02',
      kind: 'QUIZ',
      prompt:
        'A formula uses 5 distinct propositional variables. How many rows does its full truth table have?',
      options: [
        '32',
        '25',
        '10',
        '31',
      ],
      answer: 0,
      explanation:
        'Each variable is true or false independently, so the rows number 2^5 = 32.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q03',
      kind: 'QUIZ',
      prompt:
        'Which formula is logically equivalent to not (p and q)?',
      options: [
        '(not p) and (not q)',
        '(not p) or q',
        'p or (not q)',
        '(not p) or (not q)',
      ],
      answer: 3,
      explanation:
        'De Morgan: negating an AND gives an OR of the negations. Changing only the connective, or only one negation, gives a different formula.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q04',
      kind: 'QUIZ',
      prompt:
        'What is the contrapositive of "If it rains, the match is cancelled"?',
      options: [
        'If the match is cancelled, it rains',
        'If the match is not cancelled, it does not rain',
        'If it does not rain, the match is not cancelled',
        'It rains and the match is not cancelled',
      ],
      answer: 1,
      explanation:
        'The contrapositive of p -> q is (not q) -> (not p), and it is equivalent to the original statement.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q05',
      kind: 'QUIZ',
      prompt:
        'Over a domain, which statement is the negation of "for all x, (P(x) -> Q(x))"?',
      options: [
        'there exists x such that (not P(x)) -> (not Q(x))',
        'there exists x such that P(x) and not Q(x)',
        'for all x, P(x) and not Q(x)',
        'there exists x such that not P(x) and Q(x)',
      ],
      answer: 1,
      explanation:
        'Negating for-all gives there-exists, and the negation of P -> Q is P and not Q.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q06',
      kind: 'QUIZ',
      prompt:
        'Which argument form is valid?',
      options: [
        'From p -> q and q, conclude p',
        'From p -> q and not p, conclude not q',
        'From p or q and p, conclude not q',
        'From p -> q and not q, conclude not p',
      ],
      answer: 3,
      explanation:
        'This is modus tollens. The form "p -> q and q" affirms the conclusion, the form "p -> q and not p" denies the hypothesis, and "p or q and p" does not give not q because "or" is inclusive.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q07',
      kind: 'RAPID_FIRE',
      prompt:
        'Which formula is a tautology?',
      options: [
        'p or (not p)',
        'p and (not p)',
        'p -> (not p)',
        'p and q',
      ],
      answer: 0,
      explanation:
        'p or (not p) is true in every row. p -> (not p) is false when p is true.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q08',
      kind: 'RAPID_FIRE',
      prompt:
        'When is p <-> q (p if and only if q) true?',
      options: [
        'at least one of p, q is true',
        'exactly one of p, q is true',
        'p and q have equal truth values',
        'p is true whenever q is false',
      ],
      answer: 2,
      explanation:
        'The biconditional holds exactly when both sides take the same value: both true or both false.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q09',
      kind: 'RAPID_FIRE',
      prompt:
        'Over a domain of students, P(x) means "x is present". What is the negation of "there exists x with P(x)"?',
      options: [
        'there exists x, not P(x)',
        'for all x, P(x)',
        'there is exactly one x with not P(x)',
        'for all x, not P(x)',
      ],
      answer: 3,
      explanation:
        'Nobody is present means every x is not present. Negating there-exists gives for-all of the negation.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'Over the integers, which statement is true?',
      options: [
        'there exists y such that for all x, y > x',
        'for all x there exists y such that y > x',
        'there exists x such that for all y, x + y = 0',
        'for all x there exists y such that y^2 = x',
      ],
      answer: 1,
      explanation:
        'For any x choose y = x + 1. In "there exists y such that for all x, y > x", y > y fails when x = y. In "there exists x such that for all y, x + y = 0", no single x cancels every y, and in "for all x there exists y such that y^2 = x", x = 2 has no integer square root.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q11',
      kind: 'RAPID_FIRE',
      prompt:
        'Which formula is equivalent to p -> q?',
      options: [
        '(not p) or q',
        'p or (not q)',
        '(not p) and q',
        'p and (not q)',
      ],
      answer: 0,
      explanation:
        'p -> q is false only when p is true and q is false, which is exactly when (not p) or q is false. The option p and (not q) is the negation of p -> q.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:q12',
      kind: 'RAPID_FIRE',
      prompt:
        'How many of the 4 rows of the truth table of p -> q are true?',
      options: [
        '1',
        '2',
        '3',
        '4',
      ],
      answer: 2,
      explanation:
        'Only the row with p true and q false is false, so 3 of the 4 rows are true.',
    },
  ],
  reasoning: [
    {
      key: 'maths:propositional-and-predicate-logic:r01',
      prompt:
        'Show with a truth table that p -> q is equivalent to its contrapositive (not q) -> (not p) but not to its converse q -> p. Then give an everyday statement whose converse is false although the statement is true.',
      rubric: [
        'Lists all four rows of p and q and computes p -> q, (not q) -> (not p) and q -> p',
        'Observes that the first two columns are identical, so the statement and its contrapositive are equivalent',
        'Points to a row (p false, q true) where p -> q is true but q -> p is false',
        'Gives a sensible example, such as "if it is a square then it is a rectangle", and states its false converse',
      ],
    },
    {
      key: 'maths:propositional-and-predicate-logic:r02',
      prompt:
        'Write "every student in the class has solved at least one problem" with quantifiers, negate it step by step, and say what the negation means in plain words. Explain why swapping the order of the quantifiers changes the meaning.',
      rubric: [
        'Writes it as for all s there exists p such that Solved(s, p)',
        'Negates stepwise: there exists s such that for all p, not Solved(s, p)',
        'Reads the negation as: some student has solved no problem at all',
        'Shows that there exists p for all s (one problem solved by everyone) is a stronger, different claim',
      ],
    },
  ],
  practice: [
    {
      key: 'maths:propositional-and-predicate-logic:p01',
      kind: 'QUIZ',
      prompt:
        'The domain is {1, 2, 3, 4, 5} and P(x) means x^2 > 10. Which statement is true?',
      options: [
        'for all x, P(x)',
        'there exists x such that P(x)',
        'there is exactly one x with P(x)',
        'for all x, not P(x)',
      ],
      answer: 1,
      explanation:
        'x = 4 and x = 5 satisfy P, so there exists such an x. Two values satisfy it, so "exactly one" fails, and so does "for all".',
    },
    {
      key: 'maths:propositional-and-predicate-logic:p02',
      kind: 'QUIZ',
      prompt:
        'Which formula is equivalent to (p and q) or (p and (not q))?',
      options: [
        'q',
        'p and q',
        'p or q',
        'p',
      ],
      answer: 3,
      explanation:
        'Factor out p: p and (q or not q) = p and true = p.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:p03',
      kind: 'QUIZ',
      prompt:
        'Suppose p -> q and q -> r are both true. Which conclusion must then be true?',
      options: [
        'p -> r',
        'r -> p',
        'q -> p',
        'p and r',
      ],
      answer: 0,
      explanation:
        'Implications chain: if p then q, and if q then r, so if p then r. The reverse direction does not follow.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:p04',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the inverse of p -> q?',
      options: [
        'q -> p',
        '(not q) -> (not p)',
        'not p -> not q',
        'not (p -> q)',
      ],
      answer: 2,
      explanation:
        'The inverse negates both parts but keeps the direction. The converse swaps them, and the contrapositive does both.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'How many assignments of truth values to p and q make (p or q) false?',
      options: [
        '1',
        '0',
        '2',
        '3',
      ],
      answer: 0,
      explanation:
        'Only p false with q false makes an OR false.',
    },
    {
      key: 'maths:propositional-and-predicate-logic:p06',
      kind: 'RAPID_FIRE',
      prompt:
        'Which formula is a contradiction?',
      options: [
        'p -> (p or q)',
        '(p and q) -> p',
        'p or (not p)',
        'p <-> (not p)',
      ],
      answer: 3,
      explanation:
        'p and not p always differ, so the biconditional is false in every row. The other three are true in every row (tautologies).',
    },
  ],
};
