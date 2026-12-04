# Writing a North practice paper

One practice paper per subject tree, in `<subject-slug>.ts`, exporting `paper: SeedPaper` (types in `types.ts`).
Register it in `papers/index.ts`.
The seeder (`prisma/seeds/papers.ts`) writes it with source `NORTH_PRACTICE`.

## What it is, and what it is not

- It is a practice paper written by North in the style of a second-year B.Tech end-semester exam.
- It is never a real exam paper.
  Do not put a college name, a university name, an exam year or a course code in the title or in any question.
- The title is `North practice paper: <subject name>`.

## Shape, exactly

- 60 minutes, 40 marks.
- Section A: 12 multiple-choice questions, 1 mark each, four options, one correct.
- Section B: 4 written questions, 7 marks each, with a model answer and a rubric of 3 to 5 marking points.
- Every question names a `topic`: the slug of a topic in the same subject tree.
- Cover every topic of the subject at least twice across the paper, and no topic more than four times.

## Quality bar

- Every question is new: not a copy or a rewording of a question in the subject's bank under `../subjects/<subject>/`.
  Read the bank's prompts for the topics you use before you write.
- One unambiguously correct answer; distractors are plausible mistakes, never jokes; no "all of the above" or "none of the above".
- The keyed option may not be much longer than the others, and the correct position is spread across 0 to 3.
- State every assumption and convention in the prompt (tie-breaks, units, which textbook definition).
- Work out every numeric answer twice before you write it.
  A wrong key is the worst defect here.
- A written question asks for something a student can answer in 8 to 10 minutes: a derivation, a worked example, a comparison with reasons.
- The model answer is complete enough to mark against, 80 to 200 words, and earns every rubric point.
- A rubric point is one checkable statement, and no point rewards anything false.

## Characters

- ASCII only: no em dash, no curly quotes, no special symbols.
  Write `<=`, `^`, `sqrt`, `Theta`.
- Prefer wording without apostrophes, or use double quotes for that string.

## Run the data test

`npx vitest run prisma/seeds/data/papers`
