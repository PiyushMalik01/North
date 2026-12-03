/** Keys must match `QUEST_RULES` in src/lib/quests/rules.ts, which holds the targets. */
export const quests = [
  {
    key: 'daily-lessons',
    title: 'Finish 2 lessons',
    description: 'Complete two lessons or course materials today.',
    reward: 40,
  },
  {
    key: 'daily-test',
    title: 'Sit a skill test',
    description: 'Submit one skill test today, pass or not.',
    reward: 60,
  },
  {
    key: 'weekly-lessons',
    title: 'Finish 8 lessons',
    description: 'Complete eight lessons or course materials this week.',
    reward: 150,
  },
  {
    key: 'weekly-active-days',
    title: 'Be active on 4 days',
    description: 'Learn on four different days this week.',
    reward: 150,
  },
  {
    key: 'weekly-pass-test',
    title: 'Pass a skill test',
    description: 'Pass one skill test this week.',
    reward: 200,
  },
  {
    key: 'weekly-runs',
    title: 'Do a run on 3 days',
    description: 'Finish three of the four run steps on three different days this week.',
    reward: 200,
  },
  {
    key: 'weekly-echoes',
    title: 'Answer 10 echoes right',
    description: 'Answer ten echoes right this week.',
    reward: 150,
  },
  {
    key: 'weekly-one-shots',
    title: 'Solve the One-Shot 3 times',
    description: 'Solve the Daily One-Shot on three days this week.',
    reward: 150,
  },
  {
    key: 'prove-first-skill',
    title: 'Prove your first skill',
    description: 'Pass a skill test to prove a skill.',
    reward: 250,
  },
  {
    key: 'prove-five-skills',
    title: 'Prove 5 skills',
    description: 'Prove five skills in total.',
    reward: 600,
  },
];
