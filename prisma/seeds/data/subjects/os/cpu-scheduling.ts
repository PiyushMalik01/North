import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'cpu-scheduling',
  name: 'CPU scheduling',
  description:
    'How the short-term scheduler picks the next process: FCFS, SJF, SRTF, priority and round robin, and how to compute waiting and turnaround times.',
  whyNow:
    'Once you know what a process is and how it changes state, the next question is which ready process gets the CPU, and what each answer costs.',
  difficulty: 'intermediate',
  estimatedHours: 8,
  syllabus: [
    'Scheduling criteria: utilisation, throughput, turnaround, waiting and response time',
    'Preemptive and non-preemptive scheduling, and the dispatcher',
    'First-come first-served and the convoy effect',
    'Shortest job first and shortest remaining time first',
    'Priority scheduling, starvation and aging',
    'Round robin and the effect of the time quantum, multilevel feedback queues',
  ],
  prerequisites: ['processes-and-threads'],
  choice: [
    {
      key: 'os:cpu-scheduling:q01',
      kind: 'QUIZ',
      prompt:
        'Processes (arrival, burst): P1 (0, 8), P2 (1, 4), P3 (2, 9), P4 (3, 5). Under SRTF (preemptive SJF), what is the average waiting time?',
      options: ['5.5', '7.75', '6.5', '8.75'],
      answer: 2,
      explanation:
        'Order of execution is P1 0-1, P2 1-5, P4 5-10, P1 10-17, P3 17-26; waiting times are 9, 0, 15, 2, which total 26, and 26 / 4 = 6.5.',
    },
    {
      key: 'os:cpu-scheduling:q02',
      kind: 'QUIZ',
      prompt:
        'Four processes with bursts P1 = 6, P2 = 8, P3 = 7, P4 = 3 all arrive at time 0. What is the average waiting time under non-preemptive SJF?',
      options: ['6.0', '7.0', '10.25', '16.0'],
      answer: 1,
      explanation: 'The order is P4, P1, P3, P2 with waiting times 0, 3, 9, 16, which total 28, and 28 / 4 = 7.',
    },
    {
      key: 'os:cpu-scheduling:q03',
      kind: 'QUIZ',
      prompt:
        'P1, P2 and P3 arrive at time 0 in that order with bursts 24, 3 and 3. Round robin with quantum 4 is used. What is the average waiting time?',
      options: ['17.00', '15.67', '3.00', '5.67'],
      answer: 3,
      explanation:
        'P1 runs 0-4, P2 4-7, P3 7-10, then P1 finishes at 30. Waiting times are 30 - 24 = 6, 4 and 7, so the average is 17 / 3 = 5.67.',
    },
    {
      key: 'os:cpu-scheduling:q04',
      kind: 'QUIZ',
      prompt: 'A low-priority process may wait forever while higher-priority processes keep arriving. What is the standard remedy?',
      options: [
        'Aging, which raises priority as waiting time grows',
        'A larger time quantum for every process',
        'Switching to shortest job first ordering',
        'Turning off preemption in the scheduler',
      ],
      answer: 0,
      explanation: 'Aging gradually increases the priority of a waiting process, so it must eventually reach the CPU.',
    },
    {
      key: 'os:cpu-scheduling:q05',
      kind: 'QUIZ',
      prompt: 'As the time quantum of round robin grows larger than every CPU burst, the algorithm behaves like',
      options: ['SJF', 'SRTF', 'FCFS', 'Priority scheduling'],
      answer: 2,
      explanation: 'If no process ever uses its whole quantum, each runs to completion in arrival order, which is FCFS.',
    },
    {
      key: 'os:cpu-scheduling:q06',
      kind: 'QUIZ',
      prompt:
        'A process arrives at time 2, needs 5 units of CPU, does no I/O, and completes at time 14. What is its waiting time?',
      options: ['7', '5', '12', '9'],
      answer: 0,
      explanation: 'Turnaround is 14 - 2 = 12, and waiting is turnaround minus burst, 12 - 5 = 7.',
    },
    {
      key: 'os:cpu-scheduling:q07',
      kind: 'RAPID_FIRE',
      prompt: 'For a set of processes all available at time 0, which algorithm gives the minimum average waiting time?',
      options: ['FCFS', 'SJF', 'Round robin', 'Priority'],
      answer: 1,
      explanation: 'Running the shortest job first minimises the total time other jobs spend waiting, and SJF is provably optimal here.',
    },
    {
      key: 'os:cpu-scheduling:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these is inherently non-preemptive?',
      options: ['Round robin', 'SRTF', 'FCFS', 'Multilevel feedback queue'],
      answer: 2,
      explanation: 'FCFS lets a process keep the CPU until it finishes or blocks; the others can take the CPU away.',
    },
    {
      key: 'os:cpu-scheduling:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Turnaround time of a process is',
      options: [
        'First CPU time minus arrival time',
        'Arrival time plus burst time',
        'Time spent only in the ready queue',
        'Completion time minus arrival time',
      ],
      answer: 3,
      explanation: 'Turnaround is the whole time from arrival to completion.',
    },
    {
      key: 'os:cpu-scheduling:q10',
      kind: 'RAPID_FIRE',
      prompt: 'The time from arrival until the process first gets the CPU is its',
      options: ['Waiting time', 'Turnaround time', 'Throughput', 'Response time'],
      answer: 3,
      explanation: 'Response time stops at the first dispatch, whereas waiting time counts all time spent in the ready queue.',
    },
    {
      key: 'os:cpu-scheduling:q11',
      kind: 'RAPID_FIRE',
      prompt: 'The module that hands the CPU to the process chosen by the short-term scheduler is the',
      options: ['Dispatcher', 'Long-term scheduler', 'Loader', 'Swapper'],
      answer: 0,
      explanation: 'The dispatcher performs the context switch and jumps to the right place in the chosen process.',
    },
    {
      key: 'os:cpu-scheduling:q12',
      kind: 'RAPID_FIRE',
      prompt: 'In a multilevel feedback queue, a process that uses its whole quantum is normally',
      options: [
        'Moved to a higher-priority queue',
        'Moved to a lower-priority queue',
        'Removed from the system',
        'Left in the same queue forever',
      ],
      answer: 1,
      explanation: 'CPU-bound processes sink to lower queues, which keeps short and interactive jobs responsive.',
    },
  ],
  reasoning: [
    {
      key: 'os:cpu-scheduling:r01',
      prompt:
        'Compare FCFS, SJF and round robin on average waiting time, fairness and practical difficulty. Say which one suits an interactive time-sharing system and why.',
      rubric: [
        'Says FCFS is simple and fair in order but suffers the convoy effect, giving long average waiting',
        'Says SJF gives the minimum average waiting time but needs the next burst length, which must be predicted, and can starve long jobs',
        'Says round robin gives each process the CPU in turns, bounding response time',
        'Chooses round robin or a feedback queue for interactive systems because of good response time',
      ],
    },
    {
      key: 'os:cpu-scheduling:r02',
      prompt:
        'Explain how the time quantum of round robin affects performance. What goes wrong if the quantum is very small, and what if it is very large?',
      rubric: [
        'Says a very small quantum causes many context switches, so overhead becomes a large part of the time',
        'Says a very large quantum makes round robin behave like FCFS, hurting response time for short jobs',
        'States the rule of thumb that most CPU bursts should be shorter than the quantum',
        'Mentions that the quantum must be large compared with the context switch time',
      ],
    },
  ],
  practice: [
    {
      key: 'os:cpu-scheduling:p01',
      kind: 'QUIZ',
      prompt:
        'Processes (arrival, burst): P1 (0, 7), P2 (2, 4), P3 (4, 1), P4 (5, 4). Under non-preemptive SJF, with ties broken by earlier arrival, what is the average waiting time?',
      options: ['3.5', '4.0', '4.75', '16'],
      answer: 1,
      explanation:
        'P1 runs 0-7, then P3 7-8, P2 8-12, P4 12-16; waiting times are 0, 6, 3 and 7, which total 16, and 16 / 4 = 4.0.',
    },
    {
      key: 'os:cpu-scheduling:p02',
      kind: 'QUIZ',
      prompt:
        'P1, P2 and P3 arrive at time 0 with bursts 4, 3 and 2. Round robin with quantum 2 is used, in the order P1, P2, P3. When does P2 complete?',
      options: ['6', '7', '8', '9'],
      answer: 3,
      explanation: 'The order is P1 0-2, P2 2-4, P3 4-6, P1 6-8, P2 8-9, so P2 completes at 9.',
    },
    {
      key: 'os:cpu-scheduling:p03',
      kind: 'QUIZ',
      prompt:
        'Five processes arrive at time 0 as (burst, priority): P1 (10, 3), P2 (1, 1), P3 (2, 4), P4 (1, 5), P5 (5, 2). A lower number means higher priority, non-preemptive. What is the average waiting time?',
      options: ['7.0', '9.6', '3.8', '8.2'],
      answer: 3,
      explanation: 'The order is P2, P5, P1, P3, P4 with waiting times 0, 1, 6, 16, 18, which total 41, and 41 / 5 = 8.2.',
    },
    {
      key: 'os:cpu-scheduling:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which algorithm can starve a long job when short jobs keep arriving?',
      options: ['FCFS', 'Round robin', 'SRTF', 'Aging priority'],
      answer: 2,
      explanation: 'SRTF always prefers the job with the least remaining time, so a long job can wait indefinitely.',
    },
    {
      key: 'os:cpu-scheduling:p05',
      kind: 'RAPID_FIRE',
      prompt: 'What is the main drawback of a very small round robin quantum?',
      options: [
        'Excess context switch overhead',
        'Starvation of short jobs',
        'Longer response time for all jobs',
        'Loss of preemption',
      ],
      answer: 0,
      explanation: 'With a tiny quantum the CPU spends a large share of its time switching instead of running processes.',
    },
    {
      key: 'os:cpu-scheduling:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these scheduling criteria should be maximised?',
      options: ['Waiting time', 'Turnaround time', 'Throughput', 'Response time'],
      answer: 2,
      explanation: 'Throughput is the number of processes completed per time unit, so more is better; the others should be minimised.',
    },
  ],
};
