import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'html-css-essentials',
  choice: [
    {
      key: 'html-css-essentials:p01',
      kind: 'QUIZ',
      prompt:
        'A form has `<input type="email" required>` and the user submits it empty. What happens before any JavaScript runs?',
      options: [
        'The form is sent to the server with an empty value for that field',
        'The browser blocks the submit and shows its own validation message',
        'The field is filled with the email the user saved last time',
        'The page reloads and clears every field in the form without warning',
      ],
      answer: 1,
      explanation:
        'Built-in constraint validation stops a form with an empty required field from submitting.',
    },
    {
      key: 'html-css-essentials:p02',
      kind: 'QUIZ',
      prompt:
        '`.bar { display: flex; justify-content: space-between; }` holds three items. Where do they sit along the main axis?',
      options: [
        'All three packed together at the start edge of the bar',
        'All three packed together in the centre of the bar',
        'Equal space around every item, with half-size gaps at both edges',
        'First item at the start, last at the end, equal gaps between',
      ],
      answer: 3,
      explanation:
        'space-between pushes the first and last items to the edges and splits the remaining space between the items.',
    },
    {
      key: 'html-css-essentials:p03',
      kind: 'QUIZ',
      prompt:
        'You write `.note { color: blue; }` first and `p { color: red; }` after it. What colour is `<p class="note">`?',
      options: [
        'Red, because the rule written later in the file always wins',
        'Red, because an element selector beats a class selector',
        'Blue, because a class is more specific than an element name',
        'Blue, because the first rule in the file always takes priority',
      ],
      answer: 2,
      explanation:
        'Specificity is compared before source order, and a class selector outranks an element selector.',
    },
    {
      key: 'html-css-essentials:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which attribute makes a link open in a new tab?',
      options: ['`target="_blank"`', '`rel="new-tab"`', '`href="_blank"`', '`open="new-tab"`'],
      answer: 0,
      explanation: 'target="_blank" tells the browser to open the link in a new browsing context.',
    },
    {
      key: 'html-css-essentials:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which element sets the text shown in the browser tab?',
      options: ['`<h1>`', '`<title>`', '`<header>`', '`<caption>`'],
      answer: 1,
      explanation: 'The title element inside the head gives the page its tab and bookmark name.',
    },
    {
      key: 'html-css-essentials:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which CSS unit is relative to the root element font size?',
      options: ['`px`', '`em`', '`rem`', '`vmin`'],
      answer: 2,
      explanation: 'rem stands for root em, so it scales with the font size of the html element.',
    },
  ],
};
