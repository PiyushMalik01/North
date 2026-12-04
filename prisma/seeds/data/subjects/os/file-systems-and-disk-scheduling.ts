import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'file-systems-and-disk-scheduling',
  name: 'File systems and disk scheduling',
  description:
    'How files are stored on disk (allocation methods, inodes, directories) and in what order the OS serves disk requests (FCFS, SSTF, SCAN, C-SCAN, LOOK).',
  whyNow:
    'Memory management and virtual memory lean on the disk, so the last step is to see how files are laid out and how disk requests are ordered.',
  difficulty: 'intermediate',
  estimatedHours: 8,
  syllabus: [
    'File concepts, attributes and operations',
    'Directory structures: single-level, two-level, tree and acyclic graph',
    'Allocation methods: contiguous, linked, FAT and indexed',
    'Unix inodes with direct and indirect pointers, hard links',
    'Disk structure: seek time, rotational latency and transfer time',
    'Disk scheduling: FCFS, SSTF, SCAN, C-SCAN and LOOK',
  ],
  prerequisites: ['memory-management'],
  choice: [
    {
      key: 'os:file-systems-and-disk-scheduling:q01',
      kind: 'QUIZ',
      prompt:
        'A disk has cylinders 0 to 199, the head is at 53, and the queue is 98, 183, 37, 122, 14, 124, 65, 67. What is the total head movement under FCFS?',
      options: ['236', '640', '382', '331'],
      answer: 1,
      explanation: 'The moves are 45, 85, 146, 85, 108, 110, 59 and 2, which add up to 640 cylinders.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q02',
      kind: 'QUIZ',
      prompt:
        'A disk has cylinders 0 to 199, the head is at 53, and the queue is 98, 183, 37, 122, 14, 124, 65, 67. What is the total head movement under SSTF?',
      options: ['640', '382', '236', '208'],
      answer: 2,
      explanation: 'The order is 65, 67, 37, 14, 98, 122, 124, 183 with moves 12, 2, 30, 23, 84, 24, 2 and 59, which total 236.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q03',
      kind: 'QUIZ',
      prompt:
        'A disk has cylinders 0 to 199, the head is at 53, moving toward lower cylinders, and the queue is 98, 183, 37, 122, 14, 124, 65, 67. LOOK reverses at the last request in each direction. What is the total head movement?',
      options: ['208', '236', '299', '331'],
      answer: 0,
      explanation: 'The head goes 53 to 14 (39 cylinders), reverses, and goes 14 to 183 (169 cylinders), so 39 + 169 = 208.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q04',
      kind: 'QUIZ',
      prompt:
        'Same disk, head at 53, queue 98, 183, 37, 122, 14, 124, 65, 67. C-SCAN moves toward higher cylinders to 199, then jumps to 0 (this return seek is counted), then continues up. What is the total head movement?',
      options: ['183', '322', '331', '382'],
      answer: 3,
      explanation: 'Going up from 53 to 199 is 146, the return to 0 is 199, and then going from 0 up to 37 is 37, so the total is 382.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q05',
      kind: 'QUIZ',
      prompt:
        'An inode has 12 direct pointers, one single indirect and one double indirect pointer. Blocks are 4 KB and pointers are 4 bytes. What is the largest file reachable with only the direct and single indirect pointers?',
      options: ['48 KB', '4 MB', '4 MB + 48 KB', '4 GB + 4 MB + 48 KB'],
      answer: 2,
      explanation: 'Direct pointers cover 12 * 4 KB = 48 KB, and the indirect block holds 1024 pointers covering 1024 * 4 KB = 4 MB.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q06',
      kind: 'QUIZ',
      prompt: 'Which allocation method gives efficient direct access to any block and has no external fragmentation?',
      options: ['Contiguous allocation', 'Linked allocation', 'Indexed allocation', 'Extent allocation'],
      answer: 2,
      explanation: 'An index block lets the OS find any block in one lookup, and blocks can sit anywhere on the disk.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which directory structure lets a file be shared through links, but forbids cycles?',
      options: ['Single-level', 'Two-level', 'Tree-structured', 'Acyclic graph'],
      answer: 3,
      explanation: 'An acyclic graph allows several directory entries to point to one file, and a rule against cycles keeps traversal safe.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which policy always serves the pending request closest to the current head position?',
      options: ['FCFS', 'SSTF', 'SCAN', 'C-SCAN'],
      answer: 1,
      explanation: 'Shortest seek time first picks the smallest seek distance from where the head is now.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which policy can starve a request that is far from the head?',
      options: ['SSTF', 'SCAN', 'C-SCAN', 'LOOK'],
      answer: 0,
      explanation: 'New requests close to the head can keep arriving and being chosen, so a far request may wait indefinitely.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which policy treats the cylinders as a circular list and serves requests in one direction only?',
      options: ['C-SCAN policy', 'LOOK policy', 'SSTF policy', 'FCFS policy'],
      answer: 0,
      explanation: 'After reaching the end, C-SCAN returns to the other end without serving requests, so the wait time is more uniform.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these is NOT stored in a Unix inode?',
      options: ['File size', 'Owner', 'Block pointers', 'File name'],
      answer: 3,
      explanation: 'The name lives in the directory entry, which maps the name to an inode number.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:q12',
      kind: 'RAPID_FIRE',
      prompt: 'A disk spins at 7200 rpm. What is its average rotational latency?',
      options: ['2.08 ms', '4.17 ms', '8.33 ms', '16.7 ms'],
      answer: 1,
      explanation: 'One revolution takes 60 / 7200 s = 8.33 ms, and on average the sector is half a revolution away, 4.17 ms.',
    },
  ],
  reasoning: [
    {
      key: 'os:file-systems-and-disk-scheduling:r01',
      prompt:
        'Compare contiguous, linked and indexed allocation on direct access, fragmentation and space overhead. Say which one a Unix file system uses.',
      rubric: [
        'Says contiguous allocation gives fast sequential and direct access but suffers external fragmentation and growth problems',
        'Says linked allocation has no external fragmentation but poor direct access, since the chain must be followed, and a lost pointer breaks the file',
        'Says indexed allocation supports direct access without external fragmentation but costs an index block per file',
        'Says Unix uses an inode with direct and indirect index pointers, which is indexed allocation',
      ],
    },
    {
      key: 'os:file-systems-and-disk-scheduling:r02',
      prompt:
        'Explain how SSTF, SCAN and C-SCAN choose the next request, and compare them on average seek distance, starvation and fairness.',
      rubric: [
        'Says SSTF picks the nearest request, giving a short average seek but possible starvation of far requests',
        'Says SCAN moves in one direction serving requests, then reverses at the end, like an elevator',
        'Says C-SCAN serves in one direction only and returns without serving, which gives a more uniform wait than SCAN',
        'Notes that SCAN and C-SCAN do not starve requests, and that LOOK variants reverse at the last request',
      ],
    },
  ],
  practice: [
    {
      key: 'os:file-systems-and-disk-scheduling:p01',
      kind: 'QUIZ',
      prompt:
        'A disk has cylinders 0 to 199, the head is at 50, and the queue is 82, 170, 43, 140, 24, 16, 190. What is the total head movement under SSTF?',
      options: ['208', '240', '314', '642'],
      answer: 0,
      explanation: 'The order is 43, 24, 16, 82, 140, 170, 190 with moves 7, 19, 8, 66, 58, 30 and 20, which total 208.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:p02',
      kind: 'QUIZ',
      prompt:
        'Disk blocks are 512 bytes and each holds a 4-byte pointer to the next block of the file. How many blocks does a 2040-byte file need with linked allocation?',
      options: ['4', '5', '6', '3'],
      answer: 1,
      explanation: 'Each block carries 508 bytes of data, and 2040 / 508 is a little over 4, so 5 blocks are needed.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:p03',
      kind: 'QUIZ',
      prompt: 'A file has two hard links, and one of them is deleted with rm. What happens?',
      options: [
        'The data stays and the link count falls to 1',
        'The data is erased and the other name breaks',
        'The inode is freed but the other name is kept',
        'Both names are removed from their directories',
      ],
      answer: 0,
      explanation: 'The data and inode are freed only when the link count reaches zero, so the other name still works.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:p04',
      kind: 'RAPID_FIRE',
      prompt: 'SCAN is also known as the',
      options: ['Elevator algorithm', 'Greedy algorithm', 'Nearest-first algorithm', 'Circular algorithm'],
      answer: 0,
      explanation: 'The head sweeps in one direction and then the other, like an elevator serving floors.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which allocation method suffers from external fragmentation?',
      options: ['Linked', 'Indexed', 'Contiguous', 'FAT chain'],
      answer: 2,
      explanation: 'Contiguous files need one run of free blocks, so free space breaks into holes that may be too small.',
    },
    {
      key: 'os:file-systems-and-disk-scheduling:p06',
      kind: 'RAPID_FIRE',
      prompt: 'In a FAT file system, the chain of blocks of a file is kept in',
      options: ['The inode table', 'The FAT table', 'The superblock', 'The boot block'],
      answer: 1,
      explanation: 'Each FAT entry gives the next block of the file, so following entries follows the file.',
    },
  ],
};
