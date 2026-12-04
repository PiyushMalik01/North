import type { SeedPaper } from './types';
import { paper as dsa } from './dsa';
import { paper as dbms } from './dbms';

/** Every practice paper the seed writes. Add a paper here; the data test and the seeder pick it up. */
export const papers: SeedPaper[] = [dsa, dbms];
