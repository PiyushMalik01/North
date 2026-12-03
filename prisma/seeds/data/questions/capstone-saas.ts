import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'capstone-saas',
  choice: [
    {
      key: 'capstone-saas:q01',
      kind: 'QUIZ',
      prompt:
        'You have eight weeks to build a solo SaaS and a list of 15 feature ideas. What is the best scoping decision?',
      options: [
        'Ship one core workflow end to end and cut the rest',
        'Build all 15 features at a basic level of quality',
        'Start with the admin panel since every product needs one',
        'Delay launch until the full list is finished and polished',
      ],
      answer: 0,
      explanation:
        'A complete core workflow gives real users value and real feedback, while a wide half-built product gives neither.',
    },
    {
      key: 'capstone-saas:q02',
      kind: 'QUIZ',
      prompt:
        'Your AI feature takes about 90 seconds, but serverless request time limits are shorter. Which architecture fits best?',
      options: [
        'Keep the request open and ask users not to close the tab',
        'Split the work into five requests the browser chains together',
        'Queue a background job and let the client poll for its status',
        'Move the whole product to a single long-lived server',
      ],
      answer: 2,
      explanation:
        'A background job with a status check keeps requests short, survives page reloads and can be retried.',
    },
    {
      key: 'capstone-saas:q03',
      kind: 'QUIZ',
      prompt:
        'Your beta has 10 users. Which metric tells you the most about whether the product is working?',
      options: [
        'Total page views across the marketing site',
        'How many users come back and finish the core action',
        'The number of followers on your launch post',
        'How fast the landing page loads on your laptop',
      ],
      answer: 1,
      explanation:
        'Repeat use of the core action shows real value, whereas traffic and followers can be high with no product fit.',
    },
    {
      key: 'capstone-saas:q04',
      kind: 'QUIZ',
      prompt:
        'After checkout, Stripe redirects users to `/success`. When should you mark the account as paid?',
      options: [
        'As soon as the success page loads in the browser',
        'When the client sends a request saying payment finished',
        'After the user confirms by email that they paid',
        'When a webhook with a verified signature arrives',
      ],
      answer: 3,
      explanation:
        'The redirect and any client message can be faked or missed, while a signed webhook is the provider confirming the event.',
    },
    {
      key: 'capstone-saas:q05',
      kind: 'QUIZ',
      prompt: 'Post-launch you have 20 feature requests. Which one should you build first?',
      options: [
        'The one blocking the core workflow for many users, backed by usage data',
        'The one requested most loudly by the first user who wrote in',
        'The one that is the most fun and technically interesting',
        'The one that is quickest, regardless of who it helps',
      ],
      answer: 0,
      explanation:
        'Prioritizing what blocks many users on the main path ties your work to the outcome that matters.',
    },
    {
      key: 'capstone-saas:q06',
      kind: 'QUIZ',
      prompt:
        'It is the day before launch and you can do one more thing. Which is the most valuable?',
      options: [
        'Add a dark mode toggle to the settings page',
        'Add a second, more expensive pricing tier',
        'Trigger a test error in production and confirm it reaches alerting',
        'Redesign the logo and landing page headline',
      ],
      answer: 2,
      explanation:
        'Knowing that production failures reach you is a launch blocker, while the other items can wait until after launch.',
    },
    {
      key: 'capstone-saas:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What does the capstone lesson say to pick as a project?',
      options: [
        'Another todo app to learn the basics',
        'A Twitter clone with all the features',
        'Whatever is trending that week',
        'A niche tool a real person would use weekly',
      ],
      answer: 3,
      explanation: 'A small, sharp tool for a known person gives you real feedback from the start.',
    },
    {
      key: 'capstone-saas:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Why verify the signature on a billing webhook?',
      options: [
        'To make the payload smaller',
        'To confirm it really came from the provider',
        'To translate it to your language',
        'To speed up database writes',
      ],
      answer: 1,
      explanation: 'Without it, anyone could post a fake payment event to your endpoint.',
    },
    {
      key: 'capstone-saas:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What is an MVP?',
      options: [
        'The smallest version that delivers core value to real users',
        'A prototype that is never shown to anyone',
        'The final version with every planned feature',
        'A design file with no working code',
      ],
      answer: 0,
      explanation:
        'An MVP is the minimum that still lets real users get the main benefit and give feedback.',
    },
    {
      key: 'capstone-saas:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which is the strongest sign that your beta is working?',
      options: [
        'Many sign-ups from a launch day post',
        'Compliments from friends',
        'Users returning on their own without being asked',
        'A long feature request list',
      ],
      answer: 2,
      explanation: 'Unprompted return visits show the product solves a recurring problem.',
    },
    {
      key: 'capstone-saas:q11',
      kind: 'RAPID_FIRE',
      prompt: 'How should a post-mortem treat the person who made the mistake?',
      options: [
        'Name them first and assign blame',
        'Leave the incident out of the write-up',
        'Wait for a customer to complain first',
        'Blamelessly, focusing on system causes and fixes',
      ],
      answer: 3,
      explanation:
        'Blameless reviews surface the process gaps that let a normal mistake cause an outage.',
    },
    {
      key: 'capstone-saas:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Where should paid-plan limits be enforced?',
      options: [
        'Only by hiding buttons in the UI',
        'On the server, on every relevant request',
        'In a note on the pricing page',
        'In the browser local storage',
      ],
      answer: 1,
      explanation:
        'Anything enforced only in the client can be bypassed, so the server must check the plan.',
    },
  ],
  reasoning: [
    {
      key: 'capstone-saas:r01',
      prompt:
        'Three weeks after launch, 200 people signed up, but only 12 came back twice and 2 paid. Explain how you would work out what to build next, what data and conversations you would use, and what you would deliberately not do.',
      rubric: [
        'Looks at where users drop off between sign-up and the core action, using product analytics or session evidence.',
        'Talks to users, including those who left, to learn why instead of guessing.',
        'Defines one metric to move, such as activation or week-two return, and picks a change aimed at it.',
        'Avoids adding many new features or chasing more traffic before fixing the leaky funnel.',
        'Plans to measure the result of the change and iterate in small steps.',
      ],
    },
    {
      key: 'capstone-saas:r02',
      prompt:
        'You are planning the architecture for an eight-week solo capstone with sign-in, a database, an AI feature and paid plans. Decide what you would build yourself and what you would buy or reuse, and explain how you would keep the first version simple enough to ship.',
      rubric: [
        'Chooses managed or established services for commodity parts such as auth and billing, and explains the time and security reasons.',
        'Spends custom effort on the unique value of the product, such as the AI workflow.',
        'Keeps the stack small, for example one app and one database, and avoids premature complexity.',
        'Accounts for operations: monitoring, error tracking, backups or a rollback path.',
        'Names a concrete scope cut or a trade-off accepted to hit the deadline.',
      ],
    },
  ],
};
