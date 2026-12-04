import type { SeedPaper } from './types';
import { paper as dsa } from './dsa';
import { paper as dbms } from './dbms';
import { paper as os } from './os';
import { paper as cn } from './cn';

/** Every practice paper the seed writes. Add a paper here; the data test and the seeder pick it up. */
export const papers: SeedPaper[] = [dsa, dbms, os, cn];
