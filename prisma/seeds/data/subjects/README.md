# Writing a subject tree

A subject is a platform tree of kind SUBJECT: units become branches and topics become nodes.
Copy the `dsa` folder, which is the template, and change the content.
Read two or three of its topic files before you write anything.

## Layout

- `<tree-slug>/<topic-slug>.ts` exports `topic: SubjectTopic`, with the topic details and its whole bank.
- `<tree-slug>/index.ts` exports `subject: SubjectData`: the tree name, description, category and the units in teaching order.
- Register the subject in `subjects/index.ts`. The data test and the seeder find it from there.
- Types are in `types.ts`. Do not add lesson links: lessons are added later through the admin review flow.
- `npm run db:seed` writes the trees through `prisma/seeds/subjects.ts`. It is safe to run twice.

## Counts, exactly, for every topic

- 5 to 7 syllabus bullets.
- 6 QUIZ and 6 RAPID_FIRE test questions, keys `q01` to `q12` (QUIZ first).
- 2 reasoning tasks, keys `r01` and `r02`, each with a 3 to 5 point rubric.
- 6 practice questions, 3 QUIZ then 3 RAPID_FIRE, keys `p01` to `p06`.
- Practice questions must be different questions from the test bank, not rewordings.

## Keys

- Every key is `<tree-slug>:<topic-slug>:<q|r|p><nn>`, for example `dsa:graphs:q03`.
- Topic slugs are unique only inside a tree, so the tree slug in the key is what keeps keys unique across trees.
- Never reuse a key for a different question: the seeder overwrites by key.

## Quality bar

- One unambiguously correct answer, and four distinct options.
- Distractors are plausible mistakes a student really makes, never jokes.
- No "all of the above" or "none of the above".
- Do not let length or wording give the answer away: the keyed option may not be much longer than the others (the test checks this).
- If the keyed option uses backticks, so must at least one other option.
- Spread the correct position: all of 0 to 3 appear in a topic, and none for more than half the questions.
- The explanation says why the right answer is right, in one or two sentences.
- Exam style at second-year B.Tech level, from standard textbooks.
- State complexities with their case (worst, average, amortised). Do not offer a looser bound that is also true as a distractor.
- Code is language-neutral pseudocode or C-like, short enough for a phone.
- Work out every numeric answer and every complexity twice before you write it. A wrong key is the worst defect here.
- Prerequisites point at topics in the same subject and must not form a cycle.

## Characters

- ASCII only: no em dash, no curly quotes, no special symbols. Write `<=`, `^`, `sqrt`, `Theta`.
- Prefer wording without apostrophes, or use double quotes for that string.

## Run the data test

`npx vitest run prisma/seeds/data/subjects`

The database test needs a local Postgres: `TEST_DATABASE_URL=... npx vitest run --config vitest.db.config.ts src/test/db/seed-subjects.db.test.ts`.
