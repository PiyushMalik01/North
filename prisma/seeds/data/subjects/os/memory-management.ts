import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'memory-management',
  name: 'Memory management',
  description:
    'How the OS gives each process its own address space in main memory: contiguous allocation, fragmentation, paging, segmentation, page tables and the TLB.',
  whyNow:
    'Scheduling decides who runs, and memory management decides what each process can see and where it sits in physical memory.',
  difficulty: 'intermediate',
  estimatedHours: 9,
  syllabus: [
    'Logical and physical addresses, relocation and limit registers',
    'Contiguous allocation: first-fit, best-fit and worst-fit',
    'Internal and external fragmentation, and compaction',
    'Paging: page number, offset, frames and the page table',
    'Translation lookaside buffer and effective access time',
    'Segmentation, multilevel and inverted page tables',
  ],
  prerequisites: ['processes-and-threads'],
  choice: [
    {
      key: 'os:memory-management:q01',
      kind: 'QUIZ',
      prompt:
        'Free partitions in memory order: 100K, 500K, 200K, 300K, 600K. Processes of 212K, 417K, 112K and 426K arrive in that order, and a partition can be split, with the rest staying free. Which algorithm places all four?',
      options: ['First-fit', 'Worst-fit', 'Best-fit', 'Next-fit'],
      answer: 2,
      explanation:
        'Best-fit uses 300K, 500K, 200K and 600K and places all four; first-fit, worst-fit and next-fit use up the 600K hole too early and cannot place 426K.',
    },
    {
      key: 'os:memory-management:q02',
      kind: 'QUIZ',
      prompt:
        'A process of 72,766 bytes is stored in pages of 2048 bytes. How many bytes are lost to internal fragmentation?',
      options: ['1086', '962', '2047', '0'],
      answer: 1,
      explanation: '72,766 = 35 * 2048 + 1086, so 36 pages are needed and the last wastes 2048 - 1086 = 962 bytes.',
    },
    {
      key: 'os:memory-management:q03',
      kind: 'QUIZ',
      prompt:
        'A system has 32-bit logical addresses, 4 KB pages and 4-byte page table entries. How big is a single-level page table?',
      options: ['4 MB', '1 MB', '2 MB', '8 MB'],
      answer: 0,
      explanation: 'There are 2^32 / 2^12 = 2^20 pages, and 2^20 entries of 4 bytes take 2^22 bytes = 4 MB.',
    },
    {
      key: 'os:memory-management:q04',
      kind: 'QUIZ',
      prompt: 'The page size is 1024 bytes and page 3 is stored in frame 7. What physical address does logical address 3075 map to?',
      options: ['3075', '7171', '7168', '3082'],
      answer: 1,
      explanation: '3075 = 3 * 1024 + 3, so page 3 and offset 3, and the physical address is 7 * 1024 + 3 = 7171.',
    },
    {
      key: 'os:memory-management:q05',
      kind: 'QUIZ',
      prompt:
        'The TLB hit ratio is 80%, a TLB lookup takes 20 ns and a memory access takes 100 ns, with a one-level page table. What is the effective access time?',
      options: ['120 ns', '136 ns', '140 ns', '220 ns'],
      answer: 2,
      explanation: 'A hit costs 20 + 100 = 120 ns and a miss costs 20 + 100 + 100 = 220 ns, so 0.8 * 120 + 0.2 * 220 = 140 ns.',
    },
    {
      key: 'os:memory-management:q06',
      kind: 'QUIZ',
      prompt: 'Segment 2 has base 4300 and limit 400. What happens for the logical address (segment 2, offset 453)?',
      options: ['Address 4753', 'Addressing trap', 'Address 4300', 'Address 453'],
      answer: 1,
      explanation: 'The offset 453 is not less than the limit 400, so the hardware raises an addressing error trap instead of translating.',
    },
    {
      key: 'os:memory-management:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Compaction is a remedy for which problem?',
      options: ['External fragmentation', 'Internal fragmentation', 'Excess thrashing', 'Too many faults'],
      answer: 0,
      explanation: 'Compaction slides allocated blocks together so scattered free holes merge into one large hole.',
    },
    {
      key: 'os:memory-management:q08',
      kind: 'RAPID_FIRE',
      prompt: 'In paging, a logical address is divided into',
      options: ['Segment and limit', 'Frame number and offset', 'Tag and index', 'Page number and offset'],
      answer: 3,
      explanation: 'The page number indexes the page table and the offset is kept unchanged within the frame.',
    },
    {
      key: 'os:memory-management:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What does the TLB hold?',
      options: [
        'Recent page table entries',
        'Recently read disk blocks',
        'Pending page fault lists',
        'Process control blocks',
      ],
      answer: 0,
      explanation: 'The TLB is a small fast cache of page-to-frame translations that avoids a page table access in memory.',
    },
    {
      key: 'os:memory-management:q10',
      kind: 'RAPID_FIRE',
      prompt: 'How many bits of offset are needed for a page size of 4 KB?',
      options: ['10', '11', '12', '14'],
      answer: 2,
      explanation: '4 KB = 2^12 bytes, so 12 bits address a byte within the page.',
    },
    {
      key: 'os:memory-management:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which scheme matches the programmer view of a program as modules such as code, stack and data?',
      options: ['Segmentation', 'Fixed-size paging', 'Swapping to disk', 'Memory overlays'],
      answer: 0,
      explanation: 'Segments are variable-sized logical units, so they follow the structure of the program.',
    },
    {
      key: 'os:memory-management:q12',
      kind: 'RAPID_FIRE',
      prompt: 'A 16-bit logical address space uses 8 KB pages. How many pages does it have?',
      options: ['2', '4', '16', '8'],
      answer: 3,
      explanation: '2^16 bytes divided by 2^13 bytes per page gives 2^3 = 8 pages.',
    },
  ],
  reasoning: [
    {
      key: 'os:memory-management:r01',
      prompt:
        'Compare paging and segmentation. Cover how addresses are split, what kind of fragmentation each suffers, and which one is visible to the programmer.',
      rubric: [
        'Says paging splits an address into page number and offset, with fixed-size pages, and segmentation into segment number and offset, with variable-size segments',
        'Says paging has internal fragmentation but no external fragmentation',
        'Says segmentation has external fragmentation but no internal fragmentation',
        'Says segmentation reflects the program structure and is visible to the programmer, while paging is invisible to them',
      ],
    },
    {
      key: 'os:memory-management:r02',
      prompt:
        'Why does paging need a TLB? Explain how a translation works with and without a TLB hit, and show with an example how the hit ratio changes the effective access time.',
      rubric: [
        'Says the page table is in memory, so every access would need an extra memory read',
        'Explains that the TLB caches recent page-to-frame mappings so a hit avoids the page table read',
        'Describes the steps on a miss: read the page table entry, then the data, and load the entry into the TLB',
        'Works an example, for instance hit ratio h gives h * (t + m) + (1 - h) * (t + 2m)',
      ],
    },
  ],
  practice: [
    {
      key: 'os:memory-management:p01',
      kind: 'QUIZ',
      prompt:
        'Free holes in address order: 10K, 4K, 20K, 18K, 7K, 9K, 12K, 15K. Requests of 12K, 10K and 9K arrive in order, and holes are split. Under first-fit, which original hole serves the 9K request?',
      options: ['9K hole', '12K hole', '18K hole', '20K hole'],
      answer: 2,
      explanation:
        'The 12K request takes the 20K hole (leaving 8K), the 10K request takes the 10K hole, and for 9K the first hole that fits is 18K.',
    },
    {
      key: 'os:memory-management:p02',
      kind: 'QUIZ',
      prompt:
        'Logical addresses are 32 bits, physical memory is 2^28 bytes and the page size is 2^12 bytes. How many frames are there?',
      options: ['2^12', '2^16', '2^20', '2^28'],
      answer: 1,
      explanation: 'The number of frames is physical memory divided by page size, 2^28 / 2^12 = 2^16.',
    },
    {
      key: 'os:memory-management:p03',
      kind: 'QUIZ',
      prompt: 'What is the main advantage of a multilevel page table for a large, sparse address space?',
      options: [
        'Unused parts of the page table need not be stored',
        'Each translation needs fewer memory reads',
        'The TLB is no longer needed for speed',
        'Pages can be made larger without waste',
      ],
      answer: 0,
      explanation: 'Second-level tables are created only for regions in use, so the large unused gaps cost no table space.',
    },
    {
      key: 'os:memory-management:p04',
      kind: 'RAPID_FIRE',
      prompt: 'With dynamic relocation, the MMU adds to every logical address the value of the',
      options: ['Limit register', 'Program counter', 'Relocation register', 'Stack pointer'],
      answer: 2,
      explanation: 'The relocation (base) register holds the start of the process in physical memory.',
    },
    {
      key: 'os:memory-management:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Wasted space inside an allocated block or page is called',
      options: ['External fragmentation', 'Internal fragmentation', 'Compaction loss', 'Swap overhead'],
      answer: 1,
      explanation: 'The block is bigger than the request, and the unused part inside it cannot be given to anyone else.',
    },
    {
      key: 'os:memory-management:p06',
      kind: 'RAPID_FIRE',
      prompt: 'A page table with one entry per physical frame, instead of one per virtual page, is',
      options: ['A hashed table', 'An inverted page table', 'A two-level page table', 'A segment table'],
      answer: 1,
      explanation: 'An inverted page table is indexed by frame and stores the owning process and page number.',
    },
  ],
};
