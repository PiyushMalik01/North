import type { SubjectData } from '../types';
import { topic as arraysAndStrings } from './arrays-and-strings';
import { topic as linkedListsStacksQueues } from './linked-lists-stacks-queues';
import { topic as treesAndBst } from './trees-and-bst';
import { topic as heapsAndHashing } from './heaps-and-hashing';
import { topic as graphs } from './graphs';
import { topic as sortingSearchingComplexity } from './sorting-searching-complexity';

export const subject: SubjectData = {
  slug: 'dsa',
  name: 'Data Structures and Algorithms',
  description:
    'The core second-year data structures course: arrays, lists, trees, heaps, hashing, graphs and the analysis of sorting and searching.',
  category: 'Computer Science',
  units: [
    {
      name: 'Core structures',
      description: 'Arrays, linked structures and trees: how data is laid out and what each layout costs.',
      topics: [arraysAndStrings, linkedListsStacksQueues, treesAndBst],
    },
    {
      name: 'Efficient structures and algorithms',
      description: 'Heaps, hashing, graphs and the analysis of sorting and searching.',
      topics: [heapsAndHashing, graphs, sortingSearchingComplexity],
    },
  ],
};
