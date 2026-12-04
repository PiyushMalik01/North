import type { SubjectData } from './types';
import { subject as dsa } from './dsa';
import { subject as dbms } from './dbms';

/** Every subject tree the seed writes. Add a subject here; the data test and the seeder pick it up. */
export const subjects: SubjectData[] = [dsa, dbms];
