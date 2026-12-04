import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'virtual-memory',
  name: 'Virtual memory',
  description:
    'How a process can run with only part of its pages in memory: demand paging, page faults, FIFO, LRU and optimal replacement, thrashing and the working-set model.',
  whyNow:
    'Paging already separates logical from physical memory, so the OS can keep rarely used pages on disk and load them only when needed.',
  difficulty: 'advanced',
  estimatedHours: 9,
  syllabus: [
    'Demand paging and the valid bit, pure demand paging',
    'Handling a page fault step by step, and effective access time with faults',
    'Page replacement: FIFO, optimal and LRU, with the dirty bit',
    'Belady anomaly and stack algorithms; clock and second chance',
    'Frame allocation and thrashing',
    'The working-set model and copy-on-write',
  ],
  prerequisites: ['memory-management'],
  choice: [
    {
      key: 'os:virtual-memory:q01',
      kind: 'QUIZ',
      prompt:
        'Reference string: 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1, with 3 frames that start empty. How many page faults does FIFO give?',
      options: ['9', '12', '13', '15'],
      answer: 3,
      explanation:
        'Only 5 of the 20 references hit (the second 0, then 3, 2, 0 and 1 near the end); the other 15 are faults.',
    },
    {
      key: 'os:virtual-memory:q02',
      kind: 'QUIZ',
      prompt:
        'For the string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 with 3 empty frames, how many page faults does optimal replacement give?',
      options: ['7', '9', '11', '12'],
      answer: 1,
      explanation:
        'Evicting the page used furthest ahead gives faults on 7, 0, 1, 2, 3, 4, 0, 1 and 7, which is 9 (FIFO gives 15, LRU 12).',
    },
    {
      key: 'os:virtual-memory:q03',
      kind: 'QUIZ',
      prompt: 'The string is 1 2 3 4 1 2 5 1 2 3 4 5 and FIFO has 3 frames, giving 9 faults. How many faults does FIFO give with 4 frames?',
      options: ['10 faults', '9 faults', '8 faults', '6 faults'],
      answer: 0,
      explanation: 'With 4 frames FIFO faults 10 times, which is more than with 3 frames: this is Belady anomaly.',
    },
    {
      key: 'os:virtual-memory:q04',
      kind: 'QUIZ',
      prompt:
        'A memory access takes 200 ns and a page fault takes 8 ms to service. One access in 1000 causes a page fault. What is the effective access time?',
      options: ['200 nanoseconds', '8 milliseconds', '8.2 microseconds', '80 microseconds'],
      answer: 2,
      explanation: '0.999 * 200 ns + 0.001 * 8,000,000 ns is about 199.8 + 8000 = 8200 ns, so about 8.2 microseconds.',
    },
    {
      key: 'os:virtual-memory:q05',
      kind: 'QUIZ',
      prompt:
        'CPU utilisation is low and the paging disk is busy. The OS answers by admitting more processes. What is the likely result?',
      options: [
        'Utilisation rises, as more work is available',
        'Utilisation falls further, as faults increase',
        'Utilisation stays the same as before',
        'Page faults decrease, as memory is shared',
      ],
      answer: 1,
      explanation: 'The processes already lack frames, so more of them steal frames from each other, which causes thrashing and even less useful work.',
    },
    {
      key: 'os:virtual-memory:q06',
      kind: 'QUIZ',
      prompt:
        'A process references pages 7, 1, 2, 1, 3, 3, 2, 3 in this order. The working-set window is the last 5 references. What is the working-set size after the last reference?',
      options: ['5', '4', '3', '2'],
      answer: 2,
      explanation: 'The last 5 references are 1, 3, 3, 2, 3, which contain the three distinct pages 1, 2 and 3.',
    },
    {
      key: 'os:virtual-memory:q07',
      kind: 'RAPID_FIRE',
      prompt: 'A page fault is raised when the referenced page is',
      options: ['Missing from the TLB', 'Not present in main memory', 'Marked dirty', 'Shared with another process'],
      answer: 1,
      explanation: 'The valid bit shows the page is not in memory, so the hardware traps to the OS to load it.',
    },
    {
      key: 'os:virtual-memory:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which replacement algorithm gives the fewest page faults but cannot be implemented in practice?',
      options: ['FIFO replacement', 'LRU replacement', 'Optimal replacement', 'Clock replacement'],
      answer: 2,
      explanation: 'It needs to know future references, which the OS cannot know, so it serves only as a benchmark.',
    },
    {
      key: 'os:virtual-memory:q09',
      kind: 'RAPID_FIRE',
      prompt: 'In pure demand paging, a page is brought into memory',
      options: ['Before the process starts', 'Only when it is referenced', 'When the TLB misses', 'When memory is full'],
      answer: 1,
      explanation: 'A process starts with no pages in memory, and each page is loaded at its first reference.',
    },
    {
      key: 'os:virtual-memory:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Demand paging performs acceptably because of',
      options: ['Memory compaction', 'A very large TLB', 'FIFO ordering of pages', 'Locality of reference'],
      answer: 3,
      explanation: 'Programs use a small set of pages at a time, so faults are rare once that set is loaded.',
    },
    {
      key: 'os:virtual-memory:q11',
      kind: 'RAPID_FIRE',
      prompt: 'The modify (dirty) bit lets the OS avoid',
      options: [
        'Writing back an unchanged victim page',
        'Reading the needed page from disk',
        'Flushing the TLB on a switch',
        'Checking the access rights',
      ],
      answer: 0,
      explanation: 'A page that was not modified still matches its copy on disk, so evicting it needs no write.',
    },
    {
      key: 'os:virtual-memory:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which technique makes fork() cheap by sharing parent pages until one process writes to them?',
      options: ['Swapping', 'Compaction', 'Copy-on-write', 'Segmentation'],
      answer: 2,
      explanation: 'Pages stay shared and read-only, and a page is copied only at the first write.',
    },
  ],
  reasoning: [
    {
      key: 'os:virtual-memory:r01',
      prompt:
        'Describe step by step what the OS does when a process references a page that is not in memory. Include what happens when no free frame is available.',
      rubric: [
        'Says the hardware traps to the OS, which checks that the reference is legal',
        'Says the OS finds a free frame, or picks a victim with a replacement algorithm and writes it back if it is dirty',
        'Says the page is read from disk into the frame, and the page table and valid bit are updated',
        'Says the faulting instruction is restarted',
      ],
    },
    {
      key: 'os:virtual-memory:r02',
      prompt:
        'What is thrashing, and why does it happen? Explain how the working-set model can prevent it.',
      rubric: [
        'Defines thrashing as a process spending more time paging than executing',
        'Explains the cause: processes do not have enough frames for their current locality, so they fault constantly and steal frames from each other',
        'Explains that the degree of multiprogramming is too high, so CPU utilisation falls',
        'Explains that the working set is the pages used in the recent window, and a process is only run or admitted if its working set fits in memory',
      ],
    },
  ],
  practice: [
    {
      key: 'os:virtual-memory:p01',
      kind: 'QUIZ',
      prompt:
        'The reference string is 2 3 2 1 5 2 4 5 3 2 5 2 with 3 empty frames. How many page faults does LRU give?',
      options: ['6', '7', '8', '9'],
      answer: 1,
      explanation:
        'LRU faults on 2, 3, 1, 5, 4, 3 and 2 (7 faults) and hits on the other five; optimal gives 6 and FIFO gives 9.',
    },
    {
      key: 'os:virtual-memory:p02',
      kind: 'QUIZ',
      prompt:
        'A memory access takes 200 ns and a fault takes 8 ms. For a slowdown of at most 10 percent (effective time at most 220 ns), what is the largest allowed fault rate?',
      options: ['1 in 4,000', '1 in 40,000', '1 in 400,000', '1 in 4,000,000'],
      answer: 2,
      explanation: 'Solving 200 + p * 8,000,000 <= 220 gives p <= 20 / 8,000,000 = 1 / 400,000.',
    },
    {
      key: 'os:virtual-memory:p03',
      kind: 'QUIZ',
      prompt: 'The sum of the working-set sizes of all processes is larger than the number of frames. What should the OS do?',
      options: [
        'Admit more processes to the system',
        'Suspend some processes to free frames',
        'Use a smaller page size',
        'Increase the time quantum',
      ],
      answer: 1,
      explanation: 'Memory cannot hold every working set, so swapping out whole processes lets the others fit and stops the thrashing.',
    },
    {
      key: 'os:virtual-memory:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which bit does the hardware set whenever a page is read or written?',
      options: ['The valid bit', 'The dirty bit', 'The reference bit', 'The lock bit'],
      answer: 2,
      explanation: 'The reference bit is set on any access, and approximations of LRU such as second chance use it.',
    },
    {
      key: 'os:virtual-memory:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these algorithms can show Belady anomaly?',
      options: ['LRU only', 'FIFO only', 'Both of them', 'Neither of them'],
      answer: 1,
      explanation: 'LRU is a stack algorithm, so more frames never hurt it, while FIFO can fault more with more frames.',
    },
    {
      key: 'os:virtual-memory:p06',
      kind: 'RAPID_FIRE',
      prompt: 'In the second-chance algorithm, a page whose reference bit is 1 is',
      options: ['Spared, with its bit cleared', 'Evicted from memory at once', 'Written back to disk first', 'Locked in memory for good'],
      answer: 0,
      explanation: 'The bit is cleared and the page stays, so only a page not used since the last pass is evicted.',
    },
  ],
};
