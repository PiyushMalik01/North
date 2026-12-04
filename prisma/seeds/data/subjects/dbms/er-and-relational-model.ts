import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'er-and-relational-model',
  name: 'ER model and the relational model',
  description:
    'Entities, relationships and constraints in the ER model, the relational model with its keys and integrity rules, and how an ER diagram becomes tables.',
  whyNow:
    'Every later topic works on tables, so you first learn how real data is modelled and what a relation, a key and a constraint are.',
  difficulty: 'beginner',
  estimatedHours: 6,
  syllabus: [
    'Entities, attributes (simple, composite, multivalued, derived) and relationship sets',
    'Cardinality ratios, participation constraints and weak entity sets',
    'Specialisation and generalisation with total, partial, disjoint and overlapping constraints',
    'Relations, tuples, domains, degree and cardinality',
    'Superkey, candidate key, primary key and foreign key',
    'Entity integrity and referential integrity, with the actions on delete',
    'Mapping an ER diagram to relational tables',
  ],
  prerequisites: [],
  choice: [
    {
      key: 'dbms:er-and-relational-model:q01',
      kind: 'QUIZ',
      prompt:
        'R(A, B, C, D) has exactly two candidate keys: {A} and {B, C}. How many superkeys does R have?',
      options: ['8', '10', '12', '6'],
      answer: 1,
      explanation:
        'Supersets of {A} number 2^3 = 8; the only supersets of {B, C} without A are {B, C} and {B, C, D}, giving 10 in all.',
    },
    {
      key: 'dbms:er-and-relational-model:q02',
      kind: 'QUIZ',
      prompt:
        'Emp(eid, did) has a foreign key did referencing Dept(did), with the default NO ACTION rule. A Dept row that some Emp rows refer to is deleted. What happens?',
      options: [
        'It succeeds and sets those foreign keys to NULL',
        'It succeeds and deletes the referring Emp rows',
        'It is rejected, since Emp rows still refer to it',
        'It succeeds and leaves dangling references',
      ],
      answer: 2,
      explanation:
        'With NO ACTION the delete would break referential integrity, so it is refused; SET NULL and CASCADE must be asked for explicitly.',
    },
    {
      key: 'dbms:er-and-relational-model:q03',
      kind: 'QUIZ',
      prompt:
        'Student and Course are entity sets with a many-to-many relationship Enrol that has the attribute grade. What is the smallest number of tables in the relational mapping?',
      options: [
        'Three, including one for the relationship',
        'Two, with the grade kept in Student',
        'Two, with the grade kept in Course',
        'Four, with one for the grade alone',
      ],
      answer: 0,
      explanation:
        'A many-to-many relationship needs its own table holding both keys and the grade, because neither entity table can hold many values.',
    },
    {
      key: 'dbms:er-and-relational-model:q04',
      kind: 'QUIZ',
      prompt: 'A weak entity set is uniquely identified by',
      options: [
        'Its own primary key alone',
        'The key of its owner entity alone',
        'Any foreign key it holds to a table',
        'Its partial key plus the owner key',
      ],
      answer: 3,
      explanation:
        'A weak entity has no key of its own, so its partial key is combined with the primary key of the owner entity.',
    },
    {
      key: 'dbms:er-and-relational-model:q05',
      kind: 'QUIZ',
      prompt:
        'Table T has primary key id. The rows with id 1, 2, NULL and 2 are inserted one after another. Which inserts are rejected?',
      options: [
        'Only the insert of NULL',
        'Only the second insert of 2',
        'Both the NULL and the second 2',
        'None, since each row is valid alone',
      ],
      answer: 2,
      explanation:
        'Entity integrity forbids NULL in a primary key, and key uniqueness forbids the second 2, so both inserts fail.',
    },
    {
      key: 'dbms:er-and-relational-model:q06',
      kind: 'QUIZ',
      prompt:
        'Every employee must be exactly one of Manager or Engineer, never both and never neither. This specialisation is',
      options: [
        'Total and disjoint',
        'Partial and disjoint',
        'Total and overlapping',
        'Partial and overlapping',
      ],
      answer: 0,
      explanation:
        'Every employee belongs to a subclass (total) and to only one of them (disjoint).',
    },
    {
      key: 'dbms:er-and-relational-model:q07',
      kind: 'RAPID_FIRE',
      prompt: 'In the usual ER notation, total participation is drawn as',
      options: ['A dashed line', 'A double line', 'An arrow head', 'A diamond'],
      answer: 1,
      explanation: 'A double line from the entity set to the relationship means every entity must take part.',
    },
    {
      key: 'dbms:er-and-relational-model:q08',
      kind: 'RAPID_FIRE',
      prompt: 'A Student entity stores date of birth. Which attribute is best modelled as derived?',
      options: ['Roll number', 'Date of birth', 'Phone number', 'Age'],
      answer: 3,
      explanation: 'Age can be computed from the date of birth, so it need not be stored.',
    },
    {
      key: 'dbms:er-and-relational-model:q09',
      kind: 'RAPID_FIRE',
      prompt: 'A one-to-many relationship from Dept to Emp is usually mapped by',
      options: [
        'Adding the Dept key as a foreign key in Emp',
        'Adding the Emp key as a foreign key in Dept',
        'Making a new table whose key is both keys together',
        'Merging Dept and Emp into one table',
      ],
      answer: 0,
      explanation: 'Each employee has one department, so a single foreign key column in Emp is enough.',
    },
    {
      key: 'dbms:er-and-relational-model:q10',
      kind: 'RAPID_FIRE',
      prompt: 'The number of tuples in a relation is its',
      options: ['Degree', 'Domain', 'Cardinality', 'Arity'],
      answer: 2,
      explanation: 'Cardinality counts tuples, while degree or arity counts attributes.',
    },
    {
      key: 'dbms:er-and-relational-model:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Can a foreign key column hold NULL?',
      options: [
        'No, the SQL standard forbids it',
        'Only when it is also the primary key',
        'Only if the referenced table is empty',
        'Yes, unless it is declared NOT NULL',
      ],
      answer: 3,
      explanation: 'A NULL foreign key means no reference, which referential integrity allows unless the column is NOT NULL.',
    },
    {
      key: 'dbms:er-and-relational-model:q12',
      kind: 'RAPID_FIRE',
      prompt: 'A multivalued attribute such as the phone numbers of an employee is mapped to',
      options: [
        'Extra columns in the employee table, one per number',
        'A new table of employee key and one number per row',
        'One column holding a comma separated list',
        'A derived column in the employee table',
      ],
      answer: 1,
      explanation: 'A relation cannot hold a set in one cell, so each value gets a row in a table keyed to the employee.',
    },
  ],
  reasoning: [
    {
      key: 'dbms:er-and-relational-model:r01',
      prompt:
        'Define superkey, candidate key, primary key and foreign key. Use a table Student(roll, email, name, dept_id) to show which attributes could play each role, and say what rule a foreign key must obey.',
      rubric: [
        'Defines a superkey as any attribute set that uniquely identifies tuples, and a candidate key as a minimal superkey',
        'Says the primary key is one chosen candidate key and may not be NULL',
        'Identifies roll and email as candidate keys when both are unique, and shows that {roll, name} is a superkey but not a candidate key',
        'Explains that dept_id is a foreign key whose values must match a key in the referenced table or be NULL',
      ],
    },
    {
      key: 'dbms:er-and-relational-model:r02',
      prompt:
        'An ER diagram has Employee (id, name), a weak entity Dependent (name, age) owned by Employee, and a many-to-many relationship Works_on between Employee and Project (pid, title) with the attribute hours. Map it to tables and name the key and foreign keys of each.',
      rubric: [
        'Gives Employee(id, name) and Project(pid, title) with their primary keys',
        'Gives Dependent with the owner key id, so that its primary key is id plus the partial key name, and id is a foreign key to Employee',
        'Gives a separate Works_on(id, pid, hours) table with primary key (id, pid) and two foreign keys',
        'Explains why the weak entity and the many-to-many relationship cannot be folded into the entity tables',
      ],
    },
  ],
  practice: [
    {
      key: 'dbms:er-and-relational-model:p01',
      kind: 'QUIZ',
      prompt:
        'Student(roll, email, name) has two attributes that are each unique: roll and email. Name can repeat. How many candidate keys does it have?',
      options: ['1', '3', '2', '4'],
      answer: 2,
      explanation: 'Only {roll} and {email} are minimal; any set that adds another attribute to them is a superkey but not a candidate key.',
    },
    {
      key: 'dbms:er-and-relational-model:p02',
      kind: 'QUIZ',
      prompt: 'Which operation can never violate referential integrity?',
      options: [
        'Inserting a row into the referenced table',
        'Inserting a row into the referencing table',
        'Deleting a row from the referenced table',
        'Updating the key of a referenced row',
      ],
      answer: 0,
      explanation: 'A new parent row is referred to by nobody yet, while the other three can leave or create a reference to a missing row.',
    },
    {
      key: 'dbms:er-and-relational-model:p03',
      kind: 'QUIZ',
      prompt:
        'A ternary relationship among E1, E2 and E3 is many-to-many-to-many. What is the primary key of its table?',
      options: [
        'The key of any one of the three entities',
        'The keys of any two of the three entities',
        'The key of the entity on the many side only',
        'The union of the keys of all three entities',
      ],
      answer: 3,
      explanation: 'With no cardinality limit, only the full combination of the three keys identifies a relationship instance.',
    },
    {
      key: 'dbms:er-and-relational-model:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Entity integrity forbids NULL in',
      options: ['A foreign key', 'A primary key', 'Any unique column', 'Any column'],
      answer: 1,
      explanation: 'Entity integrity says no part of a primary key may be NULL.',
    },
    {
      key: 'dbms:er-and-relational-model:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Every candidate key is also a',
      options: ['Foreign key', 'Primary key', 'Superkey', 'Composite key'],
      answer: 2,
      explanation: 'A candidate key is a minimal superkey, so it is a superkey.',
    },
    {
      key: 'dbms:er-and-relational-model:p06',
      kind: 'RAPID_FIRE',
      prompt: 'The set of values an attribute may take is its',
      options: ['Domain', 'Degree', 'Schema', 'Instance'],
      answer: 0,
      explanation: 'A domain is the set of permitted atomic values for an attribute.',
    },
  ],
};
