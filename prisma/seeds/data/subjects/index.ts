import type { SubjectData } from './types';
import { subject as dsa } from './dsa';
import { subject as maths } from './maths';

/** Every subject tree the seed writes. Add a subject here; the data test and the seeder pick it up. */
export const subjects: SubjectData[] = [dsa, maths];
