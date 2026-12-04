import type { SubjectData } from '../types';
import { topic as logic } from './propositional-and-predicate-logic';
import { topic as setsRelationsFunctions } from './sets-relations-and-functions';
import { topic as combinatoricsRecurrences } from './combinatorics-and-recurrences';
import { topic as graphTheory } from './graph-theory';
import { topic as probabilityStatistics } from './probability-and-statistics';
import { topic as linearAlgebra } from './linear-algebra';

export const subject: SubjectData = {
  slug: 'maths',
  name: 'Engineering Mathematics',
  description:
    'The discrete mathematics, probability and linear algebra a computer science student is examined on: logic, sets, counting, graphs, probability and matrices.',
  category: 'Computer Science',
  units: [
    {
      name: 'Discrete foundations',
      description: 'Logic, sets, relations, functions and counting: the language and tools of discrete mathematics.',
      topics: [logic, setsRelationsFunctions, combinatoricsRecurrences],
    },
    {
      name: 'Graphs, probability and matrices',
      description: 'Graph theory, probability and statistics, and linear algebra.',
      topics: [graphTheory, probabilityStatistics, linearAlgebra],
    },
  ],
};
