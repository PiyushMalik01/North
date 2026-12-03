import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'modern-css',
  choice: [
    {
      key: 'modern-css:p01',
      kind: 'QUIZ',
      prompt:
        'A reset is written `:where(.card) a { color: gray; }` so that later rules can override it easily. Why does `:where()` help?',
      options: [
        'It loads the rule before every other stylesheet on the page',
        'It raises specificity so the rule wins against every other rule',
        'It adds zero specificity, so any later simple rule can override it',
        'It applies the rule only when it is placed inside a cascade layer',
      ],
      answer: 2,
      explanation:
        ':where() contributes no specificity at all, which keeps defaults easy to override.',
    },
    {
      key: 'modern-css:p02',
      kind: 'QUIZ',
      prompt: 'Which cards does `.card:not(:has(img)) { padding: 2rem; }` style?',
      options: [
        'Cards that have no image inside them',
        'Cards that contain an image',
        'Images that are not inside a card',
        'Cards whose first child is not an image',
      ],
      answer: 0,
      explanation:
        ':has(img) matches a card that contains an image, and :not() flips that to cards that do not.',
    },
    {
      key: 'modern-css:p03',
      kind: 'QUIZ',
      prompt:
        'With cross-page view transitions enabled, a thumbnail on a list page and a large photo on the detail page both have `view-transition-name: hero`. What does a view transition do with them?',
      options: [
        'It fades the whole page out and in and ignores the shared name',
        'It copies the thumbnail styles onto the large photo for good',
        'It throws an error because the name appears on two pages',
        'It morphs the element from its old position and size to the new',
      ],
      answer: 3,
      explanation:
        'Matching names tell the browser that two states show the same element, so it morphs one into the other.',
    },
    {
      key: 'modern-css:p04',
      kind: 'RAPID_FIRE',
      prompt:
        'Which feature lets you write child rules inside a parent rule, like `.card { .title { } }`?',
      options: [
        'Container query units',
        'Native CSS nesting',
        'Cascade layer ordering',
        'Custom property fallbacks',
      ],
      answer: 1,
      explanation: 'Native nesting lets a rule contain other rules without a preprocessor.',
    },
    {
      key: 'modern-css:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'Which at-rule registers a custom property with a type, so it can be animated smoothly?',
      options: ['`@register`', '`@variable`', '`@property`', '`@custom`'],
      answer: 2,
      explanation:
        '@property gives a custom property a syntax, an initial value and inheritance, so the browser can animate it.',
    },
    {
      key: 'modern-css:p06',
      kind: 'RAPID_FIRE',
      prompt: 'In `oklch(0.7 0.15 250)`, which value is the hue angle?',
      options: ['`0.7`', '`0.15`', 'None, hue is given by a keyword', '`250`'],
      answer: 3,
      explanation: 'oklch takes lightness, then chroma, then hue as an angle.',
    },
  ],
};
