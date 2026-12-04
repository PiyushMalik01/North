import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'linked-lists-stacks-queues',
  name: 'Linked lists, stacks and queues',
  description:
    'Pointer-based lists, the stack and queue abstractions, and how arrays and linked nodes each implement them.',
  whyNow:
    'Trees, graphs and heaps are built from linked nodes, and stacks and queues drive recursion and traversal.',
  difficulty: 'intermediate',
  estimatedHours: 8,
  syllabus: [
    'Singly, doubly and circular linked lists and the cost of their operations',
    'Pointer manipulation: insert, delete and reverse without losing nodes',
    'Cycle detection with slow and fast pointers',
    'Stack operations and their uses: brackets, recursion, expression evaluation',
    'Queue operations, circular array queues and deques',
    'Array-backed against list-backed implementations',
  ],
  prerequisites: ['arrays-and-strings'],
  choice: [
    {
      key: 'dsa:linked-lists-stacks-queues:q01',
      kind: 'QUIZ',
      prompt:
        'A singly linked list keeps only a head pointer and holds n nodes. What is the worst-case time to append a node at the tail?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
      answer: 1,
      explanation: 'Without a tail pointer the walk from the head passes all n nodes before it can link the new one.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q02',
      kind: 'QUIZ',
      prompt: 'What does the postfix expression `2 3 4 * + 5 -` evaluate to?',
      options: ['5', '15', '14', '9'],
      answer: 3,
      explanation: 'The stack gives 3 * 4 = 12, then 2 + 12 = 14, then 14 - 5 = 9.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q03',
      kind: 'QUIZ',
      prompt: 'Which approach reverses a singly linked list of n nodes in O(n) time and O(1) extra space?',
      options: [
        'Walk the list once and point each node at the node before it',
        'Copy the values into an array and write them back in reverse',
        'Push every node onto a stack and pop them to relink the list',
        'Recurse to the last node and relink each node on the way back',
      ],
      answer: 0,
      explanation:
        'Keeping three pointers (previous, current, next) re-points each link in place, while the other methods use O(n) space.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q04',
      kind: 'QUIZ',
      prompt:
        'A circular array queue has capacity 5. Its front index is 3 and it holds 4 elements. At which index does the next enqueue write?',
      options: ['0', '1', '2', '4'],
      answer: 2,
      explanation: 'The slot is (front + size) mod capacity = (3 + 4) mod 5 = 2, since the live elements sit at 3, 4, 0 and 1.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q05',
      kind: 'QUIZ',
      prompt: 'Which method detects a cycle in a singly linked list using O(1) extra space?',
      options: [
        'Record each visited node in a hash set for later checks',
        'Move one pointer one node and another two, and test whether they meet',
        'Store node addresses in a sorted array and look for repeats',
        'Count nodes until the end and compare with a stored length',
      ],
      answer: 1,
      explanation: 'Inside a cycle the faster pointer gains one node per step on the slower one, so they must meet.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q06',
      kind: 'QUIZ',
      prompt: 'Starting with an empty stack: push 1, push 2, pop, push 3, pop, pop. In which order do the pops return values?',
      options: ['1, 2, 3', '3, 2, 1', '2, 1, 3', '2, 3, 1'],
      answer: 3,
      explanation: 'The stack holds [1, 2], pop gives 2, then [1, 3] gives 3, then the last pop gives 1.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which structure serves requests in first-come, first-served order?',
      options: ['Queue', 'Stack', 'Binary search tree', 'Hash table'],
      answer: 0,
      explanation: 'A queue removes the element that has waited longest.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which structure is the natural fit for checking that brackets in an expression are balanced?',
      options: ['Queue', 'Min-heap', 'Hash table', 'Stack'],
      answer: 3,
      explanation: 'Each closing bracket must match the most recent unmatched opening one, which is last in, first out.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q09',
      kind: 'RAPID_FIRE',
      prompt: 'How many next pointers are followed to reach the 5th node of a singly linked list, counting the head as the 1st?',
      options: ['5', '4', '3', '1'],
      answer: 1,
      explanation: 'Reaching the k-th node from the head takes k - 1 hops.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q10',
      kind: 'RAPID_FIRE',
      prompt: 'How many link pointers does each node of a doubly linked list store?',
      options: ['One', 'Three', 'Two', 'Four'],
      answer: 2,
      explanation: 'Each node stores a previous and a next pointer.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What is the time to delete a node from a doubly linked list when you already hold a pointer to it?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'],
      answer: 0,
      explanation: 'The node knows both neighbours, so relinking them takes constant time.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which element does dequeue remove from a queue?',
      options: [
        'The newest element',
        'The largest element',
        'The smallest element',
        'The oldest element',
      ],
      answer: 3,
      explanation: 'A queue is first in, first out, so the element that arrived earliest leaves first.',
    },
  ],
  reasoning: [
    {
      key: 'dsa:linked-lists-stacks-queues:r01',
      prompt:
        'Compare implementing a stack with an array and with a singly linked list. Discuss the cost of push and pop, memory use, cache behaviour and any worst case, and say when you would pick each.',
      rubric: [
        'States that both give O(1) push and pop, with the array version amortised because of resizing',
        'Notes the array stores elements contiguously, which is cache friendly, while the list adds a pointer per element',
        'Notes the list never copies on growth and so has no occasional O(n) push',
        'Gives a reasoned choice, such as an array when the size is predictable or when speed matters',
      ],
    },
    {
      key: 'dsa:linked-lists-stacks-queues:r02',
      prompt:
        'Explain how two pointers moving at different speeds detect a cycle in a singly linked list, and how the same idea finds the node where the cycle begins. State the time and space cost.',
      rubric: [
        'Moves a slow pointer one step and a fast pointer two steps, and reports a cycle if they meet',
        'Explains why they must meet inside a cycle: the gap closes by one node per step',
        'Finds the start by resetting one pointer to the head and advancing both one step at a time until they meet',
        'States O(n) time and O(1) extra space, against O(n) space for a visited set',
      ],
    },
  ],
  practice: [
    {
      key: 'dsa:linked-lists-stacks-queues:p01',
      kind: 'QUIZ',
      prompt:
        'A queue is built from two stacks, an in stack for enqueue and an out stack for dequeue. When is the out stack refilled from the in stack?',
      options: [
        'After every enqueue call, one element at a time',
        'Only when it is empty and a dequeue needs it',
        'Whenever the in stack becomes full',
        'After every dequeue, to restore the order',
      ],
      answer: 1,
      explanation:
        'Moving elements only when the out stack is empty keeps their order correct and gives O(1) amortised cost per operation.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:p02',
      kind: 'QUIZ',
      prompt: 'What does the prefix expression `+ * 2 3 4` evaluate to?',
      options: ['14', '24', '9', '10'],
      answer: 3,
      explanation: 'The operator + takes (* 2 3) = 6 and 4, so the value is 6 + 4 = 10.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:p03',
      kind: 'QUIZ',
      prompt: 'Which order of updates safely inserts a new node after node p in a singly linked list?',
      options: [
        '`new.next = p.next`, then `p.next = new`',
        '`p.next = new`, then `new.next = p.next`',
        '`new.next = p`, then `p.next = new`',
        '`p.next = new.next`, then `new.next = p`',
      ],
      answer: 0,
      explanation: 'The new node must first capture the rest of the list, or the old successor is lost.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What does the peek (top) operation do on a stack?',
      options: [
        'Removes and returns the top element',
        'Adds a new element on top of the stack',
        'Returns the top element, leaving it in place',
        'Returns the number of elements held',
      ],
      answer: 2,
      explanation: 'Peek only reads the top element and leaves the stack unchanged.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:p05',
      kind: 'RAPID_FIRE',
      prompt: 'A queue uses a singly linked list. Which pointers make both enqueue and dequeue O(1)?',
      options: [
        'A pointer to the head only',
        'A pointer to the tail only',
        'A pointer to the middle node',
        'A pointer to each end of the list',
      ],
      answer: 3,
      explanation: 'Dequeue works at the head and enqueue at the tail, so each end needs a pointer.',
    },
    {
      key: 'dsa:linked-lists-stacks-queues:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What usually causes a stack overflow in a recursive function?',
      options: [
        'Recursion that never reaches its base case',
        'Allocating too many objects on the heap',
        'Inserting into a hash table that is full',
        'Dereferencing a pointer that is null',
      ],
      answer: 0,
      explanation: 'Each call adds a frame to the call stack, and unbounded depth exhausts its fixed size.',
    },
  ],
};
