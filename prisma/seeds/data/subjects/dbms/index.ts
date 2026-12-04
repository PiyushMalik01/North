import type { SubjectData } from '../types';
import { topic as erAndRelationalModel } from './er-and-relational-model';
import { topic as relationalAlgebraAndSql } from './relational-algebra-and-sql';
import { topic as functionalDependenciesAndNormalisation } from './functional-dependencies-and-normalisation';
import { topic as transactionsAndConcurrencyControl } from './transactions-and-concurrency-control';
import { topic as indexingAndFileOrganisation } from './indexing-and-file-organisation';
import { topic as queryProcessingAndRecovery } from './query-processing-and-recovery';

export const subject: SubjectData = {
  slug: 'dbms',
  name: 'Database Management Systems',
  description:
    'The core database course: the ER and relational models, SQL, normalisation, transactions and concurrency, indexing, query processing and recovery.',
  category: 'Computer Science',
  units: [
    {
      name: 'Data modelling and queries',
      description: 'How data is modelled, how it is queried with algebra and SQL, and how a schema is made sound.',
      topics: [erAndRelationalModel, relationalAlgebraAndSql, functionalDependenciesAndNormalisation],
    },
    {
      name: 'Transactions and storage',
      description: 'Concurrent transactions, indexes and file organisation, and how queries run and recover after a crash.',
      topics: [transactionsAndConcurrencyControl, indexingAndFileOrganisation, queryProcessingAndRecovery],
    },
  ],
};
