import type { SeedPaper } from './types';

export const paper: SeedPaper = {
  slug: 'dsa-practice-1',
  subject: 'dsa',
  title: 'North practice paper: Data Structures and Algorithms',
  minutes: 60,
  questions: [
    {
      kind: 'CHOICE',
      topic: 'arrays-and-strings',
      prompt:
        'A two-dimensional array int a[6][8] is stored in row-major order starting at byte address 1000, and each int takes 4 bytes. Indices start at 0. What is the address of a[3][5]?',
      options: ['1092', '1116', '1080', '1120'],
      answer: 1,
      explanation: 'Elements before a[3][5] are 3 * 8 + 5 = 29, and 29 * 4 = 116 bytes, so the address is 1000 + 116 = 1116.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'sorting-searching-complexity',
      prompt:
        'Bubble sort arranges the array 7, 3, 9, 2, 8, 1 in ascending order by swapping adjacent elements only. How many swaps does it perform in total?',
      options: ['15', '11', '12', '10'],
      answer: 3,
      explanation: 'Each adjacent swap removes exactly one inversion. The array has 3 + 2 + 3 + 1 + 1 = 10 inversions, so 10 swaps are made.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'graphs',
      prompt:
        'An undirected weighted graph has edges A-B = 4, A-C = 1, C-B = 2, B-D = 5, C-D = 8, D-E = 3 and C-E = 10. Dijkstra algorithm starts from A. What is the final shortest distance to E?',
      options: ['11', '12', '9', '13'],
      answer: 0,
      explanation: 'The settled distances are C = 1, B = 3, D = 8, and then E = min(8 + 3, 1 + 10) = 11.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'linked-lists-stacks-queues',
      prompt:
        'The postfix expression 8 3 2 * - 6 3 / 4 * + is evaluated with a stack. Every operator is binary and "a b -" means a minus b. What is the result?',
      options: ['14', '12', '10', '16'],
      answer: 2,
      explanation: '3 2 * = 6, then 8 6 - = 2. Next 6 3 / = 2 and 2 4 * = 8, so the last step is 2 + 8 = 10.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'linked-lists-stacks-queues',
      prompt:
        'A circular queue uses an array of 7 slots. The front index points at the first element, the rear index points at the slot where the next element will be inserted, and both wrap around modulo 7. The queue is empty exactly when front equals rear. Currently front = 5 and rear = 2. How many elements does the queue hold?',
      options: ['3', '5', '4', '6'],
      answer: 2,
      explanation: 'The count is (rear - front) mod 7 = (2 - 5 + 7) mod 7 = 4, the elements sitting at indices 5, 6, 0 and 1.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'linked-lists-stacks-queues',
      prompt:
        'The keys 1, 2, 3, 4 are pushed onto an empty stack in this order, and pops may be interleaved with the pushes at any time. Which of these pop sequences can be produced?',
      options: ['2 4 3 1', '3 1 2 4', '4 3 1 2', '1 4 2 3'],
      answer: 0,
      explanation:
        'Push 1, push 2, pop 2, push 3, push 4, pop 4, pop 3, pop 1 gives 2 4 3 1. In every other sequence a key is popped while a smaller key that was pushed later is still on top of the one required.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'trees-and-bst',
      prompt:
        'The keys 40, 20, 60, 10, 30, 50, 70, 25, 35, 33 are inserted in this order into an empty binary search tree. What is the height of the tree, counted as the number of edges on the longest root-to-leaf path?',
      options: ['3', '5', '6', '4'],
      answer: 3,
      explanation: 'The longest path is 40, 20, 30, 35, 33, which has 4 edges.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'trees-and-bst',
      prompt: 'Two binary search trees are different when their shapes differ, whatever the key values. How many different shapes can a binary search tree on 4 distinct keys have?',
      options: ['24', '14', '12', '16'],
      answer: 1,
      explanation: 'The count is the Catalan number C4 = (1 / 5) * C(8, 4) = 70 / 5 = 14. The 24 insertion orders of 4 keys overcount, because different orders can build the same shape.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'trees-and-bst',
      prompt:
        'A single node has height 0. What is the minimum number of nodes that an AVL tree of height 4 can have?',
      options: ['12', '10', '15', '9'],
      answer: 0,
      explanation: 'N(h) = N(h-1) + N(h-2) + 1 with N(0) = 1 and N(1) = 2 gives 4, 7 and then N(4) = 12.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'heaps-and-hashing',
      prompt:
        'The array 4, 10, 3, 5, 1, 8, 7, 9, 2 is turned into a max-heap by the bottom-up build-heap procedure, which sifts down each internal node from the last one to the root. What is the resulting array?',
      options: ['10 9 8 4 1 3 7 5 2', '9 10 8 5 1 3 7 4 2', '10 9 8 5 1 3 7 4 2', '10 9 7 5 1 8 3 4 2'],
      answer: 2,
      explanation:
        'Sifting 5 swaps it with 9, then 3 swaps with 8, then 10 stays. The root 4 sinks past 10 and 9 to the leaf slot, and the final array is 10 9 8 5 1 3 7 4 2.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'heaps-and-hashing',
      prompt:
        'A hash table has 11 slots numbered 0 to 10 with h(k) = k mod 11 and linear probing that moves to the next slot, wrapping around. The keys 22, 33, 14, 25, 3 and 44 are inserted in this order. In which slot does 44 end up?',
      options: ['0', '2', '3', '6'],
      answer: 1,
      explanation: '44 mod 11 = 0, but slots 0 and 1 hold 22 and 33, so 44 takes slot 2, which is still free.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'arrays-and-strings',
      prompt: 'How many distinct non-empty substrings does the string "abab" have?',
      options: ['10', '8', '6', '7'],
      answer: 3,
      explanation: 'There are 10 position-based substrings, but a, b and ab each occur twice, so there are 10 - 3 = 7 distinct ones.',
      marks: 1,
    },
    {
      kind: 'WRITTEN',
      topic: 'graphs',
      prompt:
        'A directed graph has vertices 0 to 5 and edges 5->2, 5->0, 4->0, 4->1, 2->3 and 3->1. (a) Write the in-degree of every vertex. (b) Run Kahn algorithm for a topological order, always removing the smallest-numbered vertex among those with in-degree 0, and show the set of ready vertices before every step. (c) State what it means if the algorithm stops with fewer than six vertices output, and give its running time in terms of V and E.',
      modelAnswer:
        'In-degrees for vertices 0 to 5 are 2, 2, 1, 1, 0, 0. The ready set starts as {4, 5}. Remove 4, which lowers vertex 0 to 1 and vertex 1 to 1, leaving {5}. Remove 5, which makes vertices 2 and 0 ready, so the set is {0, 2}. Remove 0, then {2}: remove 2, which makes 3 ready. Remove 3, which makes 1 ready, and remove 1. The order is 4, 5, 0, 2, 3, 1. If fewer than six vertices come out, some vertices never reach in-degree 0 because they lie on or behind a directed cycle, so the graph has no topological order. Each vertex is queued once and each edge is relaxed once, so the time is O(V + E).',
      rubric: [
        'In-degree table 2, 2, 1, 1, 0, 0 is correct.',
        'Ready set is shown before each step and starts as {4, 5}.',
        'Final order 4, 5, 0, 2, 3, 1 follows the smallest-first rule.',
        'A short output means a directed cycle exists, so no topological order.',
        'Running time O(V + E) because every vertex and edge is handled once.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'sorting-searching-complexity',
      prompt:
        'Show that any sorting algorithm that works only by comparing elements needs at least log2(n!) comparisons in the worst case. Then show that this is Omega(n log n), and compute the smallest possible worst-case number of comparisons for n = 4.',
      modelAnswer:
        'Model the algorithm as a binary decision tree: each internal node is one comparison and each leaf is one output order. Every one of the n! permutations of distinct keys must reach its own leaf, so the tree has at least n! leaves. A binary tree of height h has at most 2^h leaves, so 2^h >= n!, which means h >= log2(n!). The height is the worst-case number of comparisons. For the bound, n! >= (n/2)^(n/2), because the top n/2 factors are each at least n/2. Taking logs gives log2(n!) >= (n/2) log2(n/2), which is Omega(n log n). For n = 4, 4! = 24 and 2^4 = 16 < 24 <= 32 = 2^5, so at least 5 comparisons are needed. Five is enough: sort three elements in 3 comparisons, then insert the fourth by binary search over the sorted three, which takes 2 comparisons.',
      rubric: [
        'Uses a decision tree where internal nodes are comparisons and leaves are orderings.',
        'Argues at least n! leaves and at most 2^h leaves, giving h >= log2(n!).',
        'Bounds n! below by (n/2)^(n/2) to reach Omega(n log n).',
        'Computes ceil(log2 24) = 5 for n = 4.',
        'Shows 5 is achieved: sort three in 3 comparisons, then binary-insert the fourth in 2.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'heaps-and-hashing',
      prompt:
        'A hash table has 7 slots (0 to 6) and h(k) = k mod 7. The keys 50, 700, 76, 85, 92, 73, 101 are inserted in this order. (a) Show the final table using linear probing. (b) Show the chains when separate chaining inserts each new key at the head of its chain. (c) For each method give the average number of key comparisons for a successful search, counting the comparison that finds the key. (d) Explain why chaining still works if an eighth key arrives but linear probing does not.',
      modelAnswer:
        'The hashes are 1, 0, 6, 1, 1, 3, 3. Linear probing gives slots 0 to 6 holding 700, 50, 85, 92, 73, 101, 76. The probe counts are 1, 1, 1, 2, 3, 2, 3, a total of 13, so the average is 13/7, about 1.86. With chaining at the head, slot 0 holds 700, slot 1 holds 92, 85, 50, slot 3 holds 101, 73 and slot 6 holds 76. The comparisons are 1 for 700, then 1, 2, 3 for the slot 1 chain, 1 and 2 for slot 3, and 1 for 76: a total of 11, so the average is 11/7, about 1.57. The open-addressed table is now full, so an eighth key has no free slot and probing would never end. A chain just gets longer, so chaining works at any load factor, though search slows down.',
      rubric: [
        'Hash values 1, 0, 6, 1, 1, 3, 3 and the full probed table 700, 50, 85, 92, 73, 101, 76.',
        'Chains for slots 0, 1, 3 and 6 are correct with head insertion.',
        'Probing average 13/7 and chaining average 11/7.',
        'Explains that a full open-addressed table cannot take another key while a chain can grow.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'arrays-and-strings',
      prompt:
        'The array a = [3, -1, 4, 1, 5, -9, 2, 6] is indexed from 0. (a) Build the prefix-sum array p of length 9, with p[0] = 0 and p[i + 1] = p[i] + a[i]. (b) Use p to find the sum of a[2..5], both ends included, and state the general formula for a[l..r]. (c) Compare the total cost of answering q such range-sum queries on an array of n elements with and without the prefix array. (d) What happens to p if a[3] is later changed, and what does repairing it cost?',
      modelAnswer:
        'Each entry adds one element to the one before: p = [0, 3, 2, 6, 7, 12, 3, 5, 11]. The sum of a[l..r] is p[r + 1] - p[l], because p[r + 1] holds everything before index r + 1 and p[l] holds everything before l, so the difference leaves exactly a[l..r]. For a[2..5] this is p[6] - p[2] = 3 - 2 = 1, which matches 4 + 1 + 5 - 9. Building p costs O(n) once and each query then costs O(1), so q queries cost O(n + q). Summing each range directly costs up to O(n) per query, so O(nq) in all. If a[3] changes, every entry from p[4] to p[8] changes by the same difference, so repairing p costs O(n) per update. Prefix sums therefore suit data that is static or rarely updated.',
      rubric: [
        'Prefix array [0, 3, 2, 6, 7, 12, 3, 5, 11] is correct.',
        'Range sum is p[r + 1] - p[l], giving 1 for a[2..5].',
        'O(n + q) with the prefix array against O(nq) without it.',
        'A change at a[3] alters p[4] to p[8], so repair costs O(n) per update.',
      ],
      marks: 7,
    },
  ],
};
