import type { SubjectData } from '../types';
import { topic as processesAndThreads } from './processes-and-threads';
import { topic as cpuScheduling } from './cpu-scheduling';
import { topic as synchronisationAndDeadlocks } from './synchronisation-and-deadlocks';
import { topic as memoryManagement } from './memory-management';
import { topic as virtualMemory } from './virtual-memory';
import { topic as fileSystemsAndDiskScheduling } from './file-systems-and-disk-scheduling';

export const subject: SubjectData = {
  slug: 'os',
  name: 'Operating Systems',
  description:
    'The core second-year operating systems course: processes, scheduling, synchronisation, memory management, virtual memory, file systems and disk scheduling.',
  category: 'Computer Science',
  units: [
    {
      name: 'Processes and concurrency',
      description: 'What a process is, how the CPU is shared among processes, and how they coordinate without getting stuck.',
      topics: [processesAndThreads, cpuScheduling, synchronisationAndDeadlocks],
    },
    {
      name: 'Memory and storage',
      description: 'How main memory is divided among processes, how virtual memory extends it, and how files and disk requests are managed.',
      topics: [memoryManagement, virtualMemory, fileSystemsAndDiskScheduling],
    },
  ],
};
