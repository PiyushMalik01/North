import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'capstone-saas',
  choice: [
    {
      key: 'capstone-saas:p01',
      kind: 'QUIZ',
      prompt: 'Why try to take a first small payment during the beta instead of keeping it free?',
      options: [
        'Paying shows real demand, while free users may be polite',
        'Payments make the app run faster for every user on it',
        'Stripe will not let you go live before the first payment',
        'Free products can never have their bugs fixed properly',
      ],
      answer: 0,
      explanation:
        'Someone who pays has shown the product is worth money, which free sign ups do not prove.',
    },
    {
      key: 'capstone-saas:p02',
      kind: 'QUIZ',
      prompt:
        'Your payment provider sometimes sends the same webhook twice. How do you avoid giving the customer two months of access?',
      options: [
        'Ignore every webhook that arrives after the first one',
        'Ask the user to click a confirm button for each one',
        'Store each event id and skip events you already processed',
        'Add a delay of ten seconds before handling each webhook',
      ],
      answer: 2,
      explanation: 'Recording event ids makes the handler safe to run again for the same event.',
    },
    {
      key: 'capstone-saas:p03',
      kind: 'QUIZ',
      prompt: 'On launch day the site is slow with 200 users. What do you do first?',
      options: [
        'Rewrite the slowest page of the whole app',
        'Check logs and monitoring for the bottleneck',
        'Buy a bigger server and hope for the best',
        'Switch off all new sign ups until it is fixed',
      ],
      answer: 1,
      explanation: 'Measuring first shows where the time goes, so you fix the real cause.',
    },
    {
      key: 'capstone-saas:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What is churn?',
      options: [
        'New users who sign up each week',
        'Money earned from each paying user',
        'The time that a page takes to load',
        'Users who stop using or paying',
      ],
      answer: 3,
      explanation: 'Churn is the rate at which customers leave.',
    },
    {
      key: 'capstone-saas:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Why put up a landing page with a signup form before the product exists?',
      options: [
        'To test demand before you build',
        'To speed up your database queries',
        'To accept payments from customers',
        'To find bugs earlier in the build',
      ],
      answer: 0,
      explanation:
        'A signup page shows whether anyone wants the product, which costs far less than building it.',
    },
    {
      key: 'capstone-saas:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What does dogfooding mean?',
      options: [
        'Selling food products to pet shops',
        'Using your own product yourself',
        'Copying the features of a competitor',
        'Hiding the bugs from real users',
      ],
      answer: 1,
      explanation:
        'Dogfooding means the team relies on its own product, so they feel its problems first.',
    },
  ],
};
