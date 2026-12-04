import type { SeedPaper } from './types';

export const paper: SeedPaper = {
  slug: 'os-practice-1',
  subject: 'os',
  title: 'North practice paper: Operating Systems',
  minutes: 60,
  questions: [
    {
      kind: 'CHOICE',
      topic: 'processes-and-threads',
      prompt:
        'A program executes fork(); if (fork() == 0) fork(); and then every process prints one line. All calls to fork succeed. How many lines are printed in total?',
      options: ['4', '8', '5', '6'],
      answer: 3,
      explanation:
        'The first fork gives 2 processes. Each of them runs the second fork, giving 4, and the 2 new children, which get 0, run the third fork, giving 6.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'processes-and-threads',
      prompt:
        'A program spends 80 percent of its running time in code that can be split perfectly across threads and 20 percent in strictly serial code. It runs on 4 cores with 4 threads and no thread overhead. By Amdahl law, what is the speedup over one thread?',
      options: ['3.2', '2.5', '4.0', '2.0'],
      answer: 1,
      explanation: 'Speedup = 1 / (0.2 + 0.8 / 4) = 1 / 0.4 = 2.5.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'cpu-scheduling',
      prompt:
        'Four processes arrive and need CPU bursts as follows: P1 at time 0 for 7 ms, P2 at time 1 for 3 ms, P3 at time 2 for 1 ms and P4 at time 3 for 4 ms. Shortest-remaining-time-first (preemptive) scheduling is used and context switches cost nothing. What is the average waiting time in ms?',
      options: ['3.50', '4.25', '2.75', '2.25'],
      answer: 2,
      explanation: 'P3 ends at 3, P2 at 5, P4 at 9 and P1 at 15, so the waits are 8, 1, 0 and 2 ms for P1 to P4. The total is 11, and 11 / 4 = 2.75.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'cpu-scheduling',
      prompt:
        'Round-robin scheduling with a quantum of 2 ms is used. P1 arrives at 0 needing 5 ms, P2 at 1 needing 3 ms, P3 at 2 needing 1 ms and P4 at 3 needing 2 ms. A process that arrives at the same instant a quantum ends joins the ready queue before the preempted process does. What is the average turnaround time in ms?',
      options: ['7.25', '6.50', '8.00', '7.75'],
      answer: 0,
      explanation: 'The completion times are P3 at 5, P4 at 9, P2 at 10 and P1 at 11. The turnaround times are 11, 9, 3 and 6, a total of 29, and 29 / 4 = 7.25.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'synchronisation-and-deadlocks',
      prompt:
        'A counting semaphore starts at 2. Different processes then execute P, P, P, V, P, P in this order, and none of them finishes. A process that blocks in P stays blocked until a V releases it. How many processes are blocked at the end?',
      options: ['1', '3', '2', '4'],
      answer: 2,
      explanation: 'The first two P calls succeed. The third blocks, the V releases it, and the last two P calls block, so 2 remain blocked.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'synchronisation-and-deadlocks',
      prompt:
        'One resource type has 2 free units. P0, P1, P2 and P3 hold 3, 2, 3 and 1 units and still need at most 4, 1, 6 and 2 more units. How many different safe sequences, meaning orders in which all four processes can finish, does this state have?',
      options: ['4', '3', '2', '6'],
      answer: 0,
      explanation: 'Only P1 and P3 can start. Following every choice (P1 or P3 first, then whichever of P0, P2 and the other has become possible) gives exactly 4 complete orders.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'memory-management',
      prompt:
        'A machine has 1 GB (2^30 bytes) of physical memory and 4 KB pages. It uses an inverted page table with one 8-byte entry for each physical frame. How large is the inverted page table?',
      options: ['1 MB', '2 MB', '4 MB', '256 KB'],
      answer: 1,
      explanation: 'There are 2^30 / 2^12 = 2^18 frames. At 8 bytes each the table takes 2^21 bytes, which is 2 MB.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'memory-management',
      prompt:
        'Free partitions of 150, 400, 250, 350 and 100 KB exist in this order. Requests of 120, 300, 330 and 200 KB arrive in this order, and each is placed whole in one partition, the rest of which stays free. Under worst-fit placement, which is the first request that cannot be placed?',
      options: ['120 KB', '300 KB', '200 KB', '330 KB'],
      answer: 3,
      explanation: '120 goes into 400, leaving 280, and 300 goes into 350. For 330 the largest holes are 280, 250 and 150, so it cannot be placed.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'virtual-memory',
      prompt:
        'A process has 3 empty frames and references the pages 3, 2, 1, 0, 3, 2, 4, 3, 2, 1, 0, 4 in this order. Using LRU replacement, how many page faults occur, counting the first reference to each page?',
      options: ['9', '10', '12', '11'],
      answer: 1,
      explanation: 'Only the references to 3 and 2 in the middle of the string are hits. The other 10 references each fault.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'virtual-memory',
      prompt:
        'A memory access takes 100 ns when the page is present, and servicing a page fault takes 8 ms. One access in every 20000 causes a fault. What is the effective access time, to the nearest ns?',
      options: ['500 ns', '400 ns', '100 ns', '900 ns'],
      answer: 0,
      explanation: 'EAT = (1 - p) * 100 + p * 8000000 ns with p = 1 / 20000, which is 99.995 + 400 = 499.995, or about 500 ns.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'file-systems-and-disk-scheduling',
      prompt:
        'A disk has cylinders 0 to 199 and the head is at cylinder 40. The pending requests are for cylinders 12, 95, 70, 160, 33 and 120. Using shortest-seek-time-first, what is the total head movement in cylinders?',
      options: ['440', '268', '346', '176'],
      answer: 3,
      explanation: 'The service order is 33, 12, 70, 95, 120, 160 with moves 7 + 21 + 58 + 25 + 25 + 40 = 176.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'file-systems-and-disk-scheduling',
      prompt:
        'A FAT file system on an 8 GB partition (1 GB = 2^30 bytes) uses 4 KB clusters. The FAT holds one 4-byte entry for every cluster. How large is the FAT?',
      options: ['64 MB', '2 MB', '8 MB', '16 MB'],
      answer: 2,
      explanation: 'The partition has 2^33 / 2^12 = 2^21 clusters. At 4 bytes each the FAT takes 2^23 bytes, which is 8 MB.',
      marks: 1,
    },
    {
      kind: 'WRITTEN',
      topic: 'cpu-scheduling',
      prompt:
        'Four processes P1, P2, P3 and P4 all arrive at time 0, in this order, with CPU bursts of 9, 2, 3 and 1 ms. (a) Find the average waiting time under first-come first-served and under non-preemptive shortest-job-first. (b) Name the effect that makes the first value so large. (c) Explain why shortest-job-first gives the smallest possible average waiting time, and give one drawback of using it.',
      modelAnswer:
        'Under FCFS the order is P1, P2, P3, P4, so the waits are 0, 9, 11 and 14. The average is 34 / 4 = 8.5 ms. Under SJF the order is P4, P2, P3, P1, with waits 0, 1, 3 and 6, so the average is 10 / 4 = 2.5 ms. The large FCFS value is the convoy effect: short jobs queue behind one long job. SJF is optimal when all jobs arrive at the same time, as here, because of an exchange argument. If a longer job a sits directly before a shorter job b, swapping them cuts the wait of b by the length of a and raises the wait of a by only the length of b, so the total falls. Repeating the swap sorts the jobs by length. One drawback is starvation of long jobs when short ones keep arriving, and the next burst length must be predicted, for example by exponential averaging.',
      rubric: [
        'FCFS average 8.5 ms with waits 0, 9, 11, 14.',
        'SJF average 2.5 ms with order P4, P2, P3, P1.',
        'Names the convoy effect.',
        'Exchange argument: swapping a longer job in front of a shorter one lowers the total wait.',
        'One drawback: starvation of long jobs or the need to predict burst length.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'synchronisation-and-deadlocks',
      prompt:
        'A system has two resource types with 7 and 4 instances. Allocation and maximum demand are as follows. P0 holds (1, 0) and may need up to (3, 2); P1 holds (2, 1), max (4, 2); P2 holds (1, 1), max (2, 2); P3 holds (0, 1), max (1, 3). Available is (3, 1). (a) Compute the Need matrix. (b) Use the Banker safety algorithm to show that the state is safe and give a safe sequence. (c) P3 now requests (0, 1). Decide, with reasons, whether the request is granted.',
      modelAnswer:
        'Need = Max - Allocation gives P0 (2, 2), P1 (2, 1), P2 (1, 1) and P3 (1, 2). With Work = (3, 1), P0 cannot run because it needs 2 of the second type. P1 can, since (2, 1) fits, and Work becomes (5, 2). Then P0 fits and Work becomes (6, 2), then P2 gives (7, 3), then P3 fits. The safe sequence is P1, P0, P2, P3, so the state is safe. For the request (0, 1), it is within P3 need and within Available, so pretend to grant it. Available becomes (3, 0), P3 holds (0, 2) and needs (1, 1). Every process now needs at least 1 of the second type, but none is available, so no process can finish and the state is unsafe. The request is not granted and P3 waits.',
      rubric: [
        'Need matrix (2, 2), (2, 1), (1, 1), (1, 2) is correct.',
        'Safety algorithm is run with Work updated at each step.',
        'A valid safe sequence such as P1, P0, P2, P3 is given.',
        'Request checked against Need and Available, then a trial allocation gives Available (3, 0).',
        'Concludes unsafe because no process can complete, so P3 must wait.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'virtual-memory',
      prompt:
        'A machine has 32-bit virtual addresses, 1 GB (2^30 bytes) of physical memory, 4 KB pages and 4-byte page-table entries. (a) How many bits does a frame number need, and how many bits of each page-table entry are left for flag bits? (b) For a two-level scheme, give the split of the address bits and show that each second-level table fits in one page. (c) A process uses one contiguous 8 MB region starting at virtual address 0. How much memory do its page tables take in the two-level scheme?',
      modelAnswer:
        'The offset needs 12 bits for 4 KB pages, leaving 20 bits for the page number. Physical memory of 2^30 bytes holds 2^18 frames, so a frame number needs 18 bits. A 4-byte entry has 32 bits, so 14 bits remain for valid, dirty, protection and similar flags. A flat table of 2^20 entries would take 4 MB for every process, even a tiny one. In the two-level scheme the 20 bits split into 10 and 10. A second-level table holds 2^10 = 1024 entries of 4 bytes, which is exactly 4 KB, one page, and the top level also has 1024 entries. Each second-level table maps 1024 pages, which is 4 MB. The 8 MB region needs 2048 pages, so 2 second-level tables are used. Adding the one top-level table gives 3 tables of 4 KB, which is 12 KB, instead of 4 MB. Unused regions need no second-level tables.',
      rubric: [
        'Frame number needs 18 bits, leaving 14 bits of each 32-bit entry for flags.',
        'Address split is 10 + 10 + 12 bits.',
        'Second-level table is 1024 entries times 4 bytes, which is exactly one page.',
        'An 8 MB region needs 2048 pages, so 2 second-level tables plus 1 top-level, 12 KB.',
        'Notes that unused regions need no second-level tables.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'processes-and-threads',
      prompt:
        'Consider: int x = 10; pid = fork(); if (pid == 0) { x = x + 5; print(x); } else { wait(NULL); print(x); }. (a) State the output of the two processes and the order in which it appears. (b) Explain why the parent still sees 10. (c) Now suppose that the child is a second thread of the same process instead, doing x = x + 5, and the main thread prints x after joining it. What does the main thread print, and why? (d) Give one reason that thread creation is cheaper than process creation.',
      modelAnswer:
        'The child prints 15. The parent calls wait, so it prints only after the child ends, and it prints 10. The order is 15 then 10. After fork, the child receives its own copy of the address space, usually copy-on-write, so the child writing x creates a private page and the parent copy of x stays at 10. If the child were a thread of the same process, both would share one address space and one variable x. The thread adds 5 to the shared x, so the main thread prints 15 after the join. Creating a thread is cheaper because it needs no new address space or page tables and no copy of the open file table, only a stack and a register context.',
      rubric: [
        'Output is 15 from the child, then 10 from the parent after wait.',
        'Separate address spaces after fork, usually copy-on-write.',
        'Threads share the address space, so the shared x becomes 15 for both.',
        'Explains that wait in the parent makes the child output appear first, so the order is 15 then 10.',
        'Thread creation avoids a new address space and copying, needing only a stack and registers.',
      ],
      marks: 7,
    },
  ],
};
