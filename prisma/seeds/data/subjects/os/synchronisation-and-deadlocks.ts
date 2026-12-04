import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'synchronisation-and-deadlocks',
  name: 'Synchronisation and deadlocks',
  description:
    'How cooperating processes share data safely with locks, semaphores and monitors, and how a set of processes can get stuck waiting for each other.',
  whyNow:
    'Once several processes run at once and share data, you need rules for taking turns, and those rules bring the risk of deadlock.',
  difficulty: 'intermediate',
  estimatedHours: 10,
  syllabus: [
    'Race conditions and the critical-section problem, with its three requirements',
    'Hardware support: test-and-set and compare-and-swap, and spinlocks',
    'Semaphores: wait and signal, binary and counting semaphores',
    'Monitors and condition variables',
    'Classic problems: bounded buffer, readers and writers, dining philosophers',
    'Deadlock: the four necessary conditions, prevention, avoidance with the Banker algorithm, detection',
  ],
  prerequisites: ['processes-and-threads'],
  choice: [
    {
      key: 'os:synchronisation-and-deadlocks:q01',
      kind: 'QUIZ',
      prompt: 'Which of these is NOT one of the three requirements of a solution to the critical-section problem?',
      options: ['Mutual exclusion', 'Progress', 'Strict turn taking', 'Bounded waiting'],
      answer: 2,
      explanation: 'A solution needs mutual exclusion, progress and bounded waiting; forcing strict turns would itself violate progress.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q02',
      kind: 'QUIZ',
      prompt:
        'A counting semaphore starts at 2. Three processes each call wait() once, with no signal() in between. How many of them are blocked?',
      options: ['0', '1', '2', '3'],
      answer: 1,
      explanation: 'The first two calls take the two available units, so only the third process has to wait.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q03',
      kind: 'QUIZ',
      prompt:
        'A bounded-buffer producer does wait(mutex) before wait(empty), by mistake. Consumers are correct. When can this deadlock?',
      options: [
        'Buffer full: producer holds mutex, sleeps on empty',
        'Buffer empty and a consumer sleeping on full',
        'Two producers meet a half-full buffer',
        'Buffer has exactly one free slot left',
      ],
      answer: 0,
      explanation: 'The producer sleeps on empty while holding mutex, so no consumer can enter to free a slot, and both wait forever.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q04',
      kind: 'QUIZ',
      prompt: 'A rule says a process must request all its resources at once before it starts. Which deadlock condition does it break?',
      options: ['Mutual exclusion', 'Hold and wait', 'No preemption', 'Circular wait'],
      answer: 1,
      explanation: 'If a process gets everything in one request, it never holds some resources while waiting for others.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q05',
      kind: 'QUIZ',
      prompt:
        'One resource type, 10 units. Allocated: P0 3, P1 2, P2 2. Maximum: P0 9, P1 4, P2 7. Available: 3. Which is a safe sequence?',
      options: ['<P1, P2, P0>', '<P1, P0, P2>', '<P2, P1, P0>', '<P0, P1, P2>'],
      answer: 0,
      explanation:
        'Needs are 6, 2 and 5. P1 can finish (2 <= 3) and frees 2, so 5 are free; P2 needs 5 and frees 2, so 7 are free; P0 needs 6, which now fits.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q06',
      kind: 'QUIZ',
      prompt: 'In a resource-allocation graph where every resource type has a single instance, a cycle means',
      options: [
        'The system is in a safe state',
        'Deadlock is possible but not certain',
        'Only starvation, never deadlock',
        'Deadlock has definitely occurred',
      ],
      answer: 3,
      explanation: 'With single-instance resources every process on the cycle waits for the next one, so none can proceed.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q07',
      kind: 'RAPID_FIRE',
      prompt: 'In Dijkstra notation, P() is which semaphore operation?',
      options: ['signal', 'wait', 'initialise', 'broadcast'],
      answer: 1,
      explanation: 'P (from the Dutch proberen, to test) is the wait operation, and V is signal.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Five philosophers each need two chopsticks. What is the largest number allowed to sit at once that guarantees no deadlock?',
      options: ['2', '3', '4', '5'],
      answer: 2,
      explanation: 'With at most four seated, at least one philosopher can always pick up both chopsticks.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q09',
      kind: 'RAPID_FIRE',
      prompt: 'How many processes can be active inside a monitor at the same time?',
      options: ['One', 'Two', 'Four', 'Any number'],
      answer: 0,
      explanation: 'A monitor guarantees mutual exclusion: only one process may be active in it at any instant.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Numbering the resources and requesting them only in increasing order prevents which condition?',
      options: ['Mutual exclusion', 'Hold and wait', 'No preemption', 'Circular wait'],
      answer: 3,
      explanation: 'A cycle of waits would need some process to request a lower number while holding a higher one, which the rule forbids.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q11',
      kind: 'RAPID_FIRE',
      prompt: 'A race condition is a situation where',
      options: [
        'Two processes wait on each other forever',
        'One process never gets the CPU again',
        'Results depend on the order of accesses',
        'A semaphore counter falls below zero',
      ],
      answer: 2,
      explanation: 'When concurrent accesses to shared data are not controlled, the outcome depends on how they interleave.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which hardware instruction reads and updates a memory word atomically, so it can build a lock?',
      options: ['Test-and-set', 'Load word', 'Store word', 'Jump if zero'],
      answer: 0,
      explanation: 'Test-and-set returns the old value and sets the word as one indivisible step, so only one process sees it as free.',
    },
  ],
  reasoning: [
    {
      key: 'os:synchronisation-and-deadlocks:r01',
      prompt:
        'Describe the semaphore solution to the bounded-buffer producer-consumer problem. Name the semaphores, say what each is initialised to, and show why one more semaphore besides the two counting ones is needed.',
      rubric: [
        'Names mutex initialised to 1, empty initialised to the buffer size N, and full initialised to 0',
        'Shows the producer doing wait(empty), wait(mutex), insert, signal(mutex), signal(full), and the consumer the mirror image',
        'Explains that mutex protects the buffer data structure from two processes changing it at once',
        'Notes that the order of the waits matters, since waiting on mutex first can deadlock',
      ],
    },
    {
      key: 'os:synchronisation-and-deadlocks:r02',
      prompt:
        'State the four necessary conditions for deadlock. For each, say how a system could prevent it, and explain how the Banker algorithm differs from prevention.',
      rubric: [
        'Lists mutual exclusion, hold and wait, no preemption and circular wait',
        'Gives a prevention idea for each, such as request everything at once, allow preemption, or order the resources',
        'Notes that mutual exclusion cannot be removed for resources like printers',
        'Explains that the Banker algorithm avoids deadlock by granting a request only if the resulting state is safe',
      ],
    },
  ],
  practice: [
    {
      key: 'os:synchronisation-and-deadlocks:p01',
      kind: 'QUIZ',
      prompt:
        'One resource type, 12 units. Allocated: P0 5, P1 2, P2 2. Maximum: P0 10, P1 4, P2 9. Available: 3, a safe state. P2 asks for 1 more unit. What does the Banker algorithm do?',
      options: [
        'Grants it, because a safe sequence still exists',
        'Denies it, because the new state would be unsafe',
        'Grants it, because Available is positive',
        'Denies it, because P2 would exceed its Max',
      ],
      answer: 1,
      explanation:
        'After granting, 2 units are free: P1 (needs 2) can finish and free 4, but P0 needs 5 and P2 needs 6, so no safe sequence remains.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:p02',
      kind: 'QUIZ',
      prompt: 'In the first readers-writers solution, no reader waits just because a writer is waiting. Which group can starve?',
      options: ['Readers can starve', 'Writers can starve', 'Both groups equally', 'Neither group'],
      answer: 1,
      explanation: 'If readers keep arriving, the room is never empty of readers, so a waiting writer may never get in.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:p03',
      kind: 'QUIZ',
      prompt:
        'Three processes each need at most 2 units of one resource type. What is the smallest number of units that makes deadlock impossible?',
      options: ['2', '3', '4', '6'],
      answer: 2,
      explanation: 'With 3 units each process can hold 1 and wait for another; with 4 units at least one process can always get its second unit.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:p04',
      kind: 'RAPID_FIRE',
      prompt: 'To use a semaphore as a mutual-exclusion lock, what is its initial value?',
      options: ['1', '0', '2', 'N'],
      answer: 0,
      explanation: 'A value of 1 lets exactly one process pass wait() and enter, while the next one blocks.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Taking a resource away from a waiting process breaks which condition?',
      options: ['Mutual exclusion', 'Circular wait', 'Hold and wait', 'No preemption'],
      answer: 3,
      explanation: 'The condition says resources cannot be forcibly taken, so allowing preemption removes it.',
    },
    {
      key: 'os:synchronisation-and-deadlocks:p06',
      kind: 'RAPID_FIRE',
      prompt: 'A low-priority process never gets a resource while others keep using it and finishing. This is',
      options: ['Deadlock', 'Race condition', 'Starvation', 'Thrashing'],
      answer: 2,
      explanation: 'The system still makes progress, but one process waits indefinitely, which is starvation rather than deadlock.',
    },
  ],
};
