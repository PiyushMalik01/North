import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'indexing-and-file-organisation',
  name: 'Indexing and file organisation',
  description:
    'How records are stored in files, and how dense and sparse indexes, B and B+ trees and hashing speed up lookups.',
  whyNow:
    'After modelling and querying data, you look at how a database finds rows quickly on disk.',
  difficulty: 'intermediate',
  estimatedHours: 9,
  syllabus: [
    'Blocks, blocking factor and heap, sorted and hashed files',
    'Primary, clustering and secondary indexes',
    'Dense and sparse indexes and their sizes',
    'B trees and B+ trees: node layout, fan-out and height',
    'B+ tree search, insertion with splits, and deletion with borrowing or merging',
    'Static and extendible hashing',
    'Choosing between tree and hash indexes for equality and range queries',
  ],
  prerequisites: ['relational-algebra-and-sql'],
  choice: [
    {
      key: 'dbms:indexing-and-file-organisation:q01',
      kind: 'QUIZ',
      prompt:
        'A file of 10,000 records, 10 per block, is sorted on its key. A sparse primary index has one entry per data block. How many entries does it have?',
      options: ['10000', '1000', '100', '10'],
      answer: 1,
      explanation: 'The file has 10,000 / 10 = 1000 blocks, and a sparse index holds one entry for each.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q02',
      kind: 'QUIZ',
      prompt:
        'A file sorted on its key has 1000 blocks. Binary search on the key needs at most how many block accesses?',
      options: ['9', '1000', '10', '100'],
      answer: 2,
      explanation: 'The worst case is ceil(log2 1000) = 10, since 2^9 = 512 is too small and 2^10 = 1024 is enough.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q03',
      kind: 'QUIZ',
      prompt:
        'An internal B+ tree node holds p block pointers and p - 1 keys. A block is 4096 bytes, a key takes 8 bytes and a pointer takes 8 bytes, with no header. What is the largest p?',
      options: ['256', '255', '257', '512'],
      answer: 0,
      explanation: 'Solve 8p + 8(p - 1) <= 4096, so 16p <= 4104 and p = 256, which uses 4088 bytes.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q04',
      kind: 'QUIZ',
      prompt:
        'A B+ tree has just a root and leaves. Internal nodes hold at most 4 pointers and leaves at most 3 keys. What is the largest number of keys the tree can store?',
      options: ['9', '15', '16', '12'],
      answer: 3,
      explanation: 'The root points to at most 4 leaves, each with at most 3 keys, so 4 * 3 = 12.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q05',
      kind: 'QUIZ',
      prompt:
        'A static hash file uses h(k) = k mod 5. Keys 12, 7, 22, 17 and 3 are inserted. How many keys share the most crowded bucket?',
      options: ['2', '4', '3', '5'],
      answer: 1,
      explanation: '12, 7, 22 and 17 all hash to 2, while 3 hashes to 3, so the largest bucket has 4 keys.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q06',
      kind: 'QUIZ',
      prompt: 'In extendible hashing, a bucket whose local depth equals the global depth overflows. What happens?',
      options: [
        'The directory doubles and the bucket splits',
        'The bucket splits and the directory is unchanged',
        'An overflow bucket is chained to it',
        'Every bucket in the file is split',
      ],
      answer: 0,
      explanation: 'There is no spare directory bit to tell the two halves apart, so the directory doubles before the split.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q07',
      kind: 'RAPID_FIRE',
      prompt: 'A primary index is defined on',
      options: [
        'A non-key field of any file',
        'Any attribute of a heap file',
        'The ordering key of a sorted file',
        'A foreign key of the file',
      ],
      answer: 2,
      explanation: 'A primary index uses the key field on which the data file is physically sorted.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q08',
      kind: 'RAPID_FIRE',
      prompt: 'A single-level index on a field that does not order the file must be',
      options: ['Sparse', 'Clustered', 'Primary', 'Dense'],
      answer: 3,
      explanation: 'Records are not in index order, so every record needs its own entry.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q09',
      kind: 'RAPID_FIRE',
      prompt: 'In a B+ tree, pointers to data records are stored in',
      options: ['Every node of the tree', 'The leaf nodes only', 'The root only', 'The internal nodes only'],
      answer: 1,
      explanation: 'Internal nodes only guide the search; every key and its record pointer appear in a leaf.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which index supports a range query such as 10 <= k <= 50 efficiently?',
      options: ['A B+ tree index', 'A static hash index', 'An extendible hash index', 'A linear hash index'],
      answer: 0,
      explanation: 'A B+ tree keeps keys in order with linked leaves, whereas hashing scatters neighbouring keys.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Internal nodes of a B+ tree hold more keys per block than those of a B tree because they',
      options: ['Store larger keys', 'Use compressed pointers', 'Store no record pointers', 'Hold only one pointer'],
      answer: 2,
      explanation: 'Leaving out record pointers frees space for more keys, so the tree is wider and shorter.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:q12',
      kind: 'RAPID_FIRE',
      prompt: 'A heap file has b blocks. On average, an equality search on a key that is present reads about',
      options: ['log2(b) block accesses', '2b block accesses', '1 block access', 'b / 2 block accesses'],
      answer: 3,
      explanation: 'With no order, a linear scan finds the record after half the file on average.',
    },
  ],
  reasoning: [
    {
      key: 'dbms:indexing-and-file-organisation:r01',
      prompt:
        'Compare a B+ tree index with a hash index. Say which queries each handles well, which it cannot handle, and why a database usually offers both.',
      rubric: [
        'Says both give fast equality search, with a B+ tree costing a few block reads equal to its height and hashing about one',
        'Says a B+ tree keeps keys sorted with linked leaves, so it handles range queries and ordered output',
        'Says a hash index scatters keys, so it cannot serve range queries or prefix searches',
        'Mentions growth: B+ trees stay balanced by splitting, and static hashing needs overflow buckets or extendible or linear hashing',
      ],
    },
    {
      key: 'dbms:indexing-and-file-organisation:r02',
      prompt:
        'Distinguish primary, clustering and secondary indexes, and dense and sparse indexes. For a sorted file of 10,000 records with 20 records per block, give the number of entries in a dense index and in a sparse primary index.',
      rubric: [
        'In the Elmasri and Navathe sense, defines a primary index as on the ordering key, a clustering index as on a non-key ordering field and a secondary index as on a non-ordering field',
        'Defines dense as one entry per record and sparse as one entry per block',
        'Says a secondary index on a non-ordering field must be dense',
        'Computes 10,000 entries for a dense index and 500 for a sparse index, since 10,000 / 20 = 500 blocks',
      ],
    },
  ],
  practice: [
    {
      key: 'dbms:indexing-and-file-organisation:p01',
      kind: 'QUIZ',
      prompt:
        'A sorted file has 5000 records, 25 per block. A sparse primary index has one entry per data block, and an index block holds 50 entries. How many index blocks are there?',
      options: ['4', '8', '20', '200'],
      answer: 0,
      explanation: 'There are 5000 / 25 = 200 data blocks, so 200 entries, and 200 / 50 = 4 index blocks.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:p02',
      kind: 'QUIZ',
      prompt:
        'In a B+ tree each node has at most 4 pointers. At least how many pointers must a non-root internal node have?',
      options: ['1', '2', '3', '4'],
      answer: 1,
      explanation: 'A non-root internal node must be at least half full, which is ceil(4 / 2) = 2 pointers.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:p03',
      kind: 'QUIZ',
      prompt:
        'A static hash file has 4 buckets, h(k) = k mod 4, and each bucket holds 2 records. Keys 4, 8, 12, 16 and 5 are inserted. How many overflow buckets are used?',
      options: ['0', '2', '1', '3'],
      answer: 2,
      explanation: 'Keys 4, 8, 12 and 16 all go to bucket 0, which holds 2, so the other 2 need one overflow bucket; 5 fits in bucket 1.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:p04',
      kind: 'RAPID_FIRE',
      prompt: 'In the Elmasri and Navathe terminology, an index on a non-key field that orders the file is called',
      options: ['A primary index', 'A secondary index', 'A hash index', 'A clustering index'],
      answer: 3,
      explanation: 'An index on a non-key ordering field is a clustering index, since equal values sit together.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:p05',
      kind: 'RAPID_FIRE',
      prompt: 'An extendible hash directory with global depth 3 has how many entries?',
      options: ['8', '3', '6', '9'],
      answer: 0,
      explanation: 'The directory has one entry for each 3-bit pattern, which is 2^3 = 8.',
    },
    {
      key: 'dbms:indexing-and-file-organisation:p06',
      kind: 'RAPID_FIRE',
      prompt: 'When a B+ tree node falls below minimum occupancy after a deletion, it is repaired by',
      options: [
        'Splitting it into two nodes',
        'Merging or borrowing with a sibling',
        'Doubling the whole directory',
        'Rehashing every remaining key',
      ],
      answer: 1,
      explanation: 'The node takes an entry from a sibling or merges with it, which may propagate upwards.',
    },
  ],
};
