import type { SubjectData } from './types';
import { subject as dsa } from './dsa';
import { subject as dbms } from './dbms';
import { subject as os } from './os';
import { subject as cn } from './cn';
import { subject as maths } from './maths';
import { subject as webTech } from './web-tech';

/** Every subject tree the seed writes. Add a subject here; the data test and the seeder pick it up. */
export const subjects: SubjectData[] = [dsa, dbms, os, cn, maths, webTech];
