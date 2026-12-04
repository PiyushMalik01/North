import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'sets-relations-and-functions',
  name: 'Sets, relations and functions',
  description:
    'Set operations and identities, counting with power sets, the properties of relations, equivalence relations and partial orders, and injective, surjective and bijective functions.',
  whyNow:
    'Relations and functions are sets of pairs, so they build directly on the logic and notation of the first topic.',
  difficulty: 'beginner',
  estimatedHours: 8,
  syllabus: [
    'Set operations, Venn diagrams and standard set identities',
    'Power sets, Cartesian products and counting elements',
    'Relations: reflexive, symmetric, antisymmetric and transitive',
    'Equivalence relations, equivalence classes and partitions',
    'Partial orders, Hasse diagrams and greatest and least elements',
    'Functions: injective, surjective and bijective',
    'Counting functions and relations on finite sets',
  ],
  prerequisites: ['propositional-and-predicate-logic'],
  choice: [
    {
      key: 'maths:sets-relations-and-functions:q01',
      kind: 'QUIZ',
      prompt:
        'A set A has 6 elements. How many elements does its power set (the set of all subsets of A) have?',
      options: [
        '64',
        '36',
        '12',
        '63',
      ],
      answer: 0,
      explanation:
        'Each element is either in a subset or not, giving 2^6 = 64 subsets, the empty set and A included.',
    },
    {
      key: 'maths:sets-relations-and-functions:q02',
      kind: 'QUIZ',
      prompt:
        'Sets A and B have |A| = 20, |B| = 15 and |A intersect B| = 5. What is |A union B|?',
      options: [
        '35',
        '25',
        '30',
        '40',
      ],
      answer: 2,
      explanation:
        'Inclusion and exclusion: 20 + 15 - 5 = 30. Adding the sizes without subtracting the overlap counts 5 elements twice.',
    },
    {
      key: 'maths:sets-relations-and-functions:q03',
      kind: 'QUIZ',
      prompt:
        'On {1, 2, 3} the relation R = {(1, 1), (2, 2), (3, 3), (1, 2), (2, 1)} is',
      options: [
        'reflexive and symmetric but not transitive',
        'an equivalence relation',
        'reflexive and antisymmetric',
        'symmetric and transitive but not reflexive',
      ],
      answer: 1,
      explanation:
        'It is reflexive, symmetric (1,2 and 2,1 both present) and transitive; its classes are {1, 2} and {3}. It is not antisymmetric.',
    },
    {
      key: 'maths:sets-relations-and-functions:q04',
      kind: 'QUIZ',
      prompt:
        'How many different equivalence relations exist on the set {1, 2, 3}?',
      options: [
        '3',
        '6',
        '8',
        '5',
      ],
      answer: 3,
      explanation:
        'They match the partitions of the set: one block, three ways to split into 2 + 1, and three singletons, so 1 + 3 + 1 = 5.',
    },
    {
      key: 'maths:sets-relations-and-functions:q05',
      kind: 'QUIZ',
      prompt:
        'Let f from the integers to the integers be f(x) = 2x. Which statement is correct?',
      options: [
        'f is injective but not surjective',
        'f is surjective but not injective',
        'f is bijective',
        'f is neither injective nor surjective',
      ],
      answer: 0,
      explanation:
        'Different inputs give different outputs, but odd integers are never hit.',
    },
    {
      key: 'maths:sets-relations-and-functions:q06',
      kind: 'QUIZ',
      prompt:
        'How many functions are there from a set with 3 elements to a set with 4 elements?',
      options: [
        '81',
        '64',
        '12',
        '24',
      ],
      answer: 1,
      explanation:
        'Each of the 3 inputs independently takes one of 4 values, so 4^3 = 64. Using 3^4 swaps the roles, and 24 counts only the injective ones.',
    },
    {
      key: 'maths:sets-relations-and-functions:q07',
      kind: 'RAPID_FIRE',
      prompt:
        'Which list gives the three defining properties of a partial order?',
      options: [
        'Reflexive, antisymmetric and transitive',
        'Reflexive, symmetric and transitive',
        'Irreflexive, antisymmetric and transitive',
        'Reflexive, symmetric and antisymmetric',
      ],
      answer: 0,
      explanation:
        'The list reflexive, symmetric and transitive is an equivalence relation. The list with irreflexive describes a strict order such as <.',
    },
    {
      key: 'maths:sets-relations-and-functions:q08',
      kind: 'RAPID_FIRE',
      prompt:
        'Which set identity is correct?',
      options: [
        'A union (B intersect C) = (A union B) intersect C',
        'A intersect (B union C) = (A intersect B) union C',
        'A - (B union C) = (A - B) union (A - C)',
        'A union (B intersect C) = (A union B) intersect (A union C)',
      ],
      answer: 3,
      explanation:
        'Union distributes over intersection. The identity A - (B union C) = (A - B) union (A - C) is wrong: removing B union C removes elements in either, so it equals (A - B) intersect (A - C).',
    },
    {
      key: 'maths:sets-relations-and-functions:q09',
      kind: 'RAPID_FIRE',
      prompt:
        'If |A| = m and |B| = n, how many relations are there from A to B?',
      options: [
        '2^(m + n)',
        '(2^m) * n',
        '2^(m * n)',
        'm^n + n^m',
      ],
      answer: 2,
      explanation:
        'A relation is any subset of the m * n pairs in A x B, so there are 2^(m * n) of them.',
    },
    {
      key: 'maths:sets-relations-and-functions:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'How many symmetric relations exist on a 3-element set?',
      options: [
        '512',
        '64',
        '32',
        '36',
      ],
      answer: 1,
      explanation:
        'A symmetric relation is fixed by choosing the 3 diagonal pairs and the 3 unordered pairs of distinct elements, which is 6 free choices, so 2^6 = 64.',
    },
    {
      key: 'maths:sets-relations-and-functions:q11',
      kind: 'RAPID_FIRE',
      prompt:
        'Under the divisibility order on {1, 2, 3, 6}, which element is the greatest element?',
      options: [
        '1',
        '2',
        '3',
        '6',
      ],
      answer: 3,
      explanation:
        'Every element divides 6, so 6 is above all of them; 1 is the least element.',
    },
    {
      key: 'maths:sets-relations-and-functions:q12',
      kind: 'RAPID_FIRE',
      prompt:
        'Which statement is correct about a surjective function from a 3-element set onto a 5-element set?',
      options: [
        'No such function exists, because its image has at most 3 elements',
        'Yes, one exists, because any injective function is also surjective',
        'Yes, one exists if some inputs may map to several outputs',
        'No such function exists, because a surjective function must also be injective',
      ],
      answer: 0,
      explanation:
        'A function gives each input one output, so at most 3 outputs are hit and 5 cannot all be covered.',
    },
  ],
  reasoning: [
    {
      key: 'maths:sets-relations-and-functions:r01',
      prompt:
        'Prove that congruence modulo 3 on the integers (a R b when 3 divides a - b) is an equivalence relation, and list its equivalence classes.',
      rubric: [
        'Reflexive: a - a = 0 is divisible by 3',
        'Symmetric: if 3 divides a - b then it divides b - a',
        'Transitive: if 3 divides a - b and b - c then it divides their sum a - c',
        'Names the three classes: numbers leaving remainder 0, 1 and 2, which partition the integers',
      ],
    },
    {
      key: 'maths:sets-relations-and-functions:r02',
      prompt:
        'Define injective, surjective and bijective for a function f from A to B. Decide each property for f(x) = x^2 on the integers and on the non-negative integers, and say why a composition of injective functions is injective.',
      rubric: [
        'States the definitions: distinct inputs give distinct outputs, every element of B is an output, both together',
        'Shows x^2 on the integers is not injective (f(2) = f(-2)) and not surjective (2 is not a square)',
        'Shows x^2 on the non-negative integers is injective but still not surjective onto the non-negative integers',
        'Argues that if g(f(a)) = g(f(b)) then f(a) = f(b) by injectivity of g, then a = b by injectivity of f',
      ],
    },
  ],
  practice: [
    {
      key: 'maths:sets-relations-and-functions:p01',
      kind: 'QUIZ',
      prompt:
        'How many subsets of {1, 2, 3, 4, 5} contain the element 1?',
      options: [
        '32',
        '16',
        '8',
        '31',
      ],
      answer: 1,
      explanation:
        'Element 1 is fixed in the subset and each of the other 4 elements is free, so 2^4 = 16.',
    },
    {
      key: 'maths:sets-relations-and-functions:p02',
      kind: 'QUIZ',
      prompt:
        'Let R on {1, 2, 3, 4} be defined by a R b when a divides b. How many ordered pairs are in R?',
      options: [
        '4',
        '7',
        '16',
        '8',
      ],
      answer: 3,
      explanation:
        'The pairs are (1,1), (1,2), (1,3), (1,4), (2,2), (2,4), (3,3), (4,4). Counting only a < b gives 4, and 16 is all pairs.',
    },
    {
      key: 'maths:sets-relations-and-functions:p03',
      kind: 'QUIZ',
      prompt:
        'On the integers, which rule "a R b when ..." defines an equivalence relation?',
      options: [
        'a - b is divisible by 5',
        'a - b is at most 5',
        '|a - b| is at most 1',
        'a divides b or b divides a',
      ],
      answer: 0,
      explanation:
        'Congruence mod 5 is reflexive, symmetric and transitive. The others fail: at most 5 is not symmetric, and the "at most 1" and divisibility rules are not transitive (1 to 2 and 2 to 3 but not 1 to 3; 2 to 6 and 6 to 3 but not 2 to 3).',
    },
    {
      key: 'maths:sets-relations-and-functions:p04',
      kind: 'RAPID_FIRE',
      prompt:
        '|A| = 6 and |B| = 7. How many elements does the Cartesian product A x B have?',
      options: [
        '13',
        '49',
        '42',
        '36',
      ],
      answer: 2,
      explanation:
        'There is one pair for each choice of first and second entry, so 6 * 7 = 42; 13 is the size of A union B when disjoint.',
    },
    {
      key: 'maths:sets-relations-and-functions:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'How many bijections are there from a 4-element set to itself?',
      options: [
        '24',
        '16',
        '12',
        '8',
      ],
      answer: 0,
      explanation:
        'A bijection is a rearrangement, so 4! = 24.',
    },
    {
      key: 'maths:sets-relations-and-functions:p06',
      kind: 'RAPID_FIRE',
      prompt:
        'A function from a finite set A to a finite set B with |A| = |B| = n is injective. It must also be',
      options: [
        'surjective',
        'never surjective',
        'surjective only when n is even',
        'surjective only if A = B',
      ],
      answer: 0,
      explanation:
        'n distinct outputs fill all n elements of B, so the function is onto and therefore bijective.',
    },
  ],
};
