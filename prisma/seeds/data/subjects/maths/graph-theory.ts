import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'graph-theory',
  name: 'Graph theory',
  description:
    'Simple graphs and degrees, trees, bipartite graphs, Euler and Hamilton paths, planarity with Euler formula, and graph colouring.',
  whyNow:
    'Graphs use the counting and relation ideas from the earlier topics, and are the model behind networks and many algorithms.',
  difficulty: 'intermediate',
  estimatedHours: 9,
  syllabus: [
    'Graph terminology, degree and the handshaking lemma (simple graphs unless stated)',
    'Paths, cycles, connectivity and special graphs: complete, cycle and complete bipartite',
    'Trees and their properties: n - 1 edges and leaves',
    'Bipartite graphs and the odd cycle test',
    'Euler paths and circuits; Hamilton paths and cycles, including Dirac condition (degrees at least n / 2)',
    'Planar graphs, Euler formula v - e + f = 2, the bound e <= 3v - 6 and e <= 2v - 4 when triangle-free',
    'Graph colouring and the chromatic number',
  ],
  prerequisites: ['combinatorics-and-recurrences'],
  choice: [
    {
      key: 'maths:graph-theory:q01',
      kind: 'QUIZ',
      prompt:
        'In a simple graph with 10 edges, what is the sum of the degrees of all vertices?',
      options: [
        '10',
        '20',
        '40',
        '21',
      ],
      answer: 1,
      explanation:
        'Each edge adds 1 to the degree of each of its two ends, so the degree sum is twice the edge count: 20.',
    },
    {
      key: 'maths:graph-theory:q02',
      kind: 'QUIZ',
      prompt:
        'A graph has 4 vertices. Which degree sequence is impossible for a simple graph?',
      options: [
        '3, 2, 2, 1',
        '2, 2, 2, 2',
        '3, 3, 2, 2',
        '3, 3, 3, 2',
      ],
      answer: 3,
      explanation:
        'The degrees 3, 3, 3, 2 sum to 11, which is odd, but a degree sum is always even. The other sequences are realised by a triangle with a pendant edge, the 4-cycle and K4 minus one edge.',
    },
    {
      key: 'maths:graph-theory:q03',
      kind: 'QUIZ',
      prompt:
        'A tree has exactly two vertices of degree 3 and every other vertex is a leaf. How many leaves does it have?',
      options: [
        '4',
        '6',
        '3',
        '5',
      ],
      answer: 0,
      explanation:
        'With L leaves there are L + 2 vertices and L + 1 edges, so the degree sum is L + 6 = 2 * (L + 1), giving L = 4.',
    },
    {
      key: 'maths:graph-theory:q04',
      kind: 'QUIZ',
      prompt:
        'In this question K(m, n) is the complete bipartite graph with parts of sizes m and n. Which simple graph is NOT bipartite?',
      options: [
        'The cycle with 8 vertices',
        'K(3, 4)',
        'The cycle with 7 vertices',
        'The path with 9 vertices',
      ],
      answer: 2,
      explanation:
        'A graph is bipartite exactly when it has no odd cycle. The 7-cycle is an odd cycle; the even cycle, K(3, 4) and any path are bipartite.',
    },
    {
      key: 'maths:graph-theory:q05',
      kind: 'QUIZ',
      prompt:
        'Which condition guarantees that a connected graph has an Euler circuit?',
      options: [
        'Every vertex has even degree',
        'Exactly two vertices have odd degree',
        'Every vertex has degree at least n / 2',
        'Every vertex has odd degree',
      ],
      answer: 0,
      explanation:
        'Euler theorem: a connected graph has a closed trail using every edge iff all degrees are even. Exactly two odd vertices gives an Euler path only. The degree bound is Dirac condition for Hamilton cycles.',
    },
    {
      key: 'maths:graph-theory:q06',
      kind: 'QUIZ',
      prompt:
        'A connected planar graph has 8 vertices and 12 edges. How many faces does a planar drawing have, the outer face included?',
      options: [
        '5',
        '4',
        '7',
        '6',
      ],
      answer: 3,
      explanation:
        'Euler formula v - e + f = 2 gives f = 2 - 8 + 12 = 6.',
    },
    {
      key: 'maths:graph-theory:q07',
      kind: 'RAPID_FIRE',
      prompt:
        'How many edges does the complete simple graph K6 have?',
      options: [
        '30',
        '36',
        '15',
        '21',
      ],
      answer: 2,
      explanation:
        'Every pair of the 6 vertices is joined once: C(6, 2) = 15.',
    },
    {
      key: 'maths:graph-theory:q08',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the chromatic number of the cycle on 5 vertices?',
      options: [
        '3',
        '2',
        '4',
        '5',
      ],
      answer: 0,
      explanation:
        'An odd cycle is not bipartite so 2 colours fail, and 3 colours suffice by colouring around the cycle and using the third colour once.',
    },
    {
      key: 'maths:graph-theory:q09',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the chromatic number of any tree with at least 2 vertices?',
      options: [
        '2',
        '1',
        '3',
        '4',
      ],
      answer: 0,
      explanation:
        'A tree has no cycles, so it is bipartite: colour vertices by the parity of their distance from a root.',
    },
    {
      key: 'maths:graph-theory:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'In this question K(m, n) is the complete bipartite graph with parts of sizes m and n. Which graph is NOT planar?',
      options: [
        'K4',
        'The cycle with 6 vertices',
        'K(2, 3)',
        'K5',
      ],
      answer: 3,
      explanation:
        'K5 has 10 edges but a planar graph on 5 vertices has at most 3 * 5 - 6 = 9. K4, a cycle and K(2, 3) all have planar drawings.',
    },
    {
      key: 'maths:graph-theory:q11',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the least number of edges a connected simple graph with n vertices can have?',
      options: [
        '2n - 2',
        'n + 1',
        'n - 1',
        'n / 2',
      ],
      answer: 2,
      explanation:
        'A spanning tree already connects all n vertices with n - 1 edges, and removing any edge from a tree disconnects it.',
    },
    {
      key: 'maths:graph-theory:q12',
      kind: 'RAPID_FIRE',
      prompt:
        'A simple graph has 6 vertices and every vertex has degree 3. How many edges does it have?',
      options: [
        '9',
        '18',
        '6',
        '15',
      ],
      answer: 0,
      explanation:
        'The degree sum is 6 * 3 = 18, and the edges are half of that: 9.',
    },
  ],
  reasoning: [
    {
      key: 'maths:graph-theory:r01',
      prompt:
        'Prove that every tree with n >= 2 vertices has at least two leaves. Use the fact that a tree has n - 1 edges.',
      rubric: [
        'Writes the degree sum of a tree as 2 * (n - 1) = 2n - 2',
        'Notes every vertex has degree at least 1 because a tree is connected and n >= 2',
        'Supposes at most one leaf and shows the degree sum would be at least 1 + 2 * (n - 1) = 2n - 1, a contradiction',
        'Concludes at least two vertices have degree 1',
      ],
    },
    {
      key: 'maths:graph-theory:r02',
      prompt:
        'Use Euler formula to show that K5 is not planar, and explain why the same edge bound does not by itself show that K(3, 3) is not planar.',
      rubric: [
        'States v - e + f = 2 and that each face in a simple graph is bounded by at least 3 edges, with each edge on at most 2 faces, so 3f <= 2e and e <= 3v - 6',
        'Applies it to K5: e = 10 but 3 * 5 - 6 = 9, a contradiction',
        'Notes K(3, 3) has v = 6 and e = 9 which satisfies 9 <= 12, so the bound is not violated',
        'Mentions that K(3, 3) has no triangles, so faces have at least 4 edges, giving e <= 2v - 4 = 8, a contradiction',
      ],
    },
  ],
  practice: [
    {
      key: 'maths:graph-theory:p01',
      kind: 'QUIZ',
      prompt:
        'A graph has vertices of degrees 4, 3, 3, 2, 2. How many edges does it have?',
      options: [
        '7',
        '14',
        '5',
        '6',
      ],
      answer: 0,
      explanation:
        'The degree sum is 14 and the edges are half of it: 7.',
    },
    {
      key: 'maths:graph-theory:p02',
      kind: 'QUIZ',
      prompt:
        'In this question K(m, n) is the complete bipartite graph with parts of sizes m and n. Which connected graph has an Euler circuit?',
      options: [
        'K4',
        'The path with 5 vertices',
        'K5',
        'K(2, 3)',
      ],
      answer: 2,
      explanation:
        'Every vertex of K5 has degree 4, which is even. K4 has all degrees 3, a path has odd-degree ends, and K(2, 3) has two vertices of degree 3.',
    },
    {
      key: 'maths:graph-theory:p03',
      kind: 'QUIZ',
      prompt:
        'What is the greatest number of edges a simple planar graph with 10 vertices can have?',
      options: [
        '27',
        '24',
        '30',
        '45',
      ],
      answer: 1,
      explanation:
        'For v >= 3 a simple planar graph has e <= 3v - 6 = 24. The 45 is K10, which is far from planar.',
    },
    {
      key: 'maths:graph-theory:p04',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the degree of every vertex of the complete graph K7?',
      options: [
        '7',
        '5',
        '21',
        '6',
      ],
      answer: 3,
      explanation:
        'Each vertex is joined to the 6 other vertices.',
    },
    {
      key: 'maths:graph-theory:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'A graph contains a triangle. What can be said about its chromatic number?',
      options: [
        'It is at least 3',
        'It is exactly 3',
        'It is at most 2',
        'It is exactly 4',
      ],
      answer: 0,
      explanation:
        'The 3 vertices of a triangle need three different colours, so at least 3; more colours may be needed elsewhere.',
    },
    {
      key: 'maths:graph-theory:p06',
      kind: 'RAPID_FIRE',
      prompt:
        'A simple graph with n >= 3 vertices has every vertex of degree at least n / 2. By Dirac theorem, it has',
      options: [
        'an Euler circuit',
        'a planar drawing',
        'a Hamilton cycle',
        'a proper 2-colouring',
      ],
      answer: 2,
      explanation:
        'Dirac theorem gives a cycle through every vertex. It does not guarantee even degrees, planarity or bipartiteness.',
    },
  ],
};
