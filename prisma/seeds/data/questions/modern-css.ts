import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'modern-css',
  choice: [
    {
      key: 'modern-css:q01',
      kind: 'QUIZ',
      prompt:
        'CSS: `.wrap { container-type: inline-size; } @container (min-width: 400px) { .card { display: grid; } }`. The card sits in a 300px sidebar on a 1400px wide screen. What layout does it get?',
      options: [
        'The grid layout, because the 1400px viewport is wider than 400px',
        'The grid layout, because container queries fall back to the viewport width',
        'No styles at all, because `.card` needs its own container-type',
        'The stacked layout, because the query measures `.wrap`, not the viewport',
      ],
      answer: 3,
      explanation:
        'A container query compares against the nearest container ancestor, which is only 300px wide here.',
    },
    {
      key: 'modern-css:q02',
      kind: 'QUIZ',
      prompt: 'What does `.form:has(input:invalid) .submit { opacity: 0.5; }` select?',
      options: [
        'Any `.submit` inside a `.form` that contains an invalid input',
        'Any `.submit` button that is itself in an invalid state',
        'Any `.form` that sits inside an invalid input element',
        'Every `.submit` on the page once any input is invalid',
      ],
      answer: 0,
      explanation:
        ':has() matches the form by what it contains, and the descendant selector then picks the submit inside it.',
    },
    {
      key: 'modern-css:q03',
      kind: 'QUIZ',
      prompt:
        'Given `@layer base, utilities;` then `@layer base { #nav a { color: red; } }` and `@layer utilities { a { color: blue; } }`, what color is a link inside `#nav`?',
      options: [
        'Red, because the id selector is more specific',
        'Red, because base was declared first',
        'Blue, because the later layer wins before specificity is compared',
        'The browser default link color, because layered rules do not apply to anchors',
      ],
      answer: 2,
      explanation:
        'Layer order is checked before specificity, so a rule in a later layer beats an earlier layer even with a weaker selector.',
    },
    {
      key: 'modern-css:q04',
      kind: 'QUIZ',
      prompt: 'In native CSS nesting, what does `.card { &:hover { color: red; } }` match?',
      options: [
        '`.card :hover`, any hovered descendant',
        '`.card:hover`',
        '`.cardhover`',
        '`:hover .card`',
      ],
      answer: 1,
      explanation:
        'The ampersand stands for the parent selector, so the pseudo-class attaches to the card itself.',
    },
    {
      key: 'modern-css:q05',
      kind: 'QUIZ',
      prompt: 'What happens when you call `document.startViewTransition(() => updateDom())`?',
      options: [
        'The browser runs the callback, then replays the whole update in slow motion so every change can be seen',
        'The browser freezes the page until every CSS animation on it has finished running',
        'The browser clones the DOM and swaps in the new copy without any animation at all',
        'The browser snapshots the old state, runs the callback, snapshots the new state, then animates',
      ],
      answer: 3,
      explanation:
        'View transitions animate between captured snapshots using pseudo-elements that you can style.',
    },
    {
      key: 'modern-css:q06',
      kind: 'QUIZ',
      prompt: 'What does `color-mix(in oklch, var(--brand) 30%, white)` produce?',
      options: [
        'A color made of 30% white and 70% brand, which is a deep shade',
        'The brand color at 30% opacity, so it stays see-through',
        'A color made of 30% brand and 70% white, which is a light tint',
        'An invalid value, because white cannot be mixed with a custom property',
      ],
      answer: 2,
      explanation:
        'The percentage belongs to the first color, and the rest is filled by the second.',
    },
    {
      key: 'modern-css:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which at-rule applies styles based on the size of a parent component?',
      options: ['`@media`', '`@container`', '`@supports`', '`@starting-style`'],
      answer: 1,
      explanation: '@container queries the nearest container, while @media looks at the viewport.',
    },
    {
      key: 'modern-css:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which CSS function blends two colors?',
      options: ['`color-mix()`', '`blend()`', '`mix-color()`', '`color-merge()`'],
      answer: 0,
      explanation: 'color-mix() takes a color space and two colors with optional percentages.',
    },
    {
      key: 'modern-css:q09',
      kind: 'RAPID_FIRE',
      prompt: 'How is `:has()` best described?',
      options: [
        'A pseudo-element that inserts generated content',
        'A state selector for elements that have focus',
        'A selector matching an element by what it contains',
        'A selector that matches only direct parents of text nodes',
      ],
      answer: 2,
      explanation:
        ':has() looks inside or after an element, which allows a parent to be styled by its children.',
    },
    {
      key: 'modern-css:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'A normal declaration outside any `@layer` competes with one inside a layer. Which wins?',
      options: [
        'The layered declaration, since layers are stronger',
        'Whichever has the higher specificity only',
        'Whichever file loads first',
        'The unlayered declaration',
      ],
      answer: 3,
      explanation:
        'Unlayered normal styles beat all layered normal styles, regardless of specificity.',
    },
    {
      key: 'modern-css:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which property ties an animation to scroll position?',
      options: [
        '`animation-timeline`',
        '`scroll-behavior`',
        '`animation-trigger`',
        '`scroll-padding-inline`',
      ],
      answer: 0,
      explanation:
        'animation-timeline: scroll() or view() drives progress from scrolling instead of time.',
    },
    {
      key: 'modern-css:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which declaration lets an element be queried by its inline size?',
      options: [
        '`display: query-container`',
        '`container-type: inline-size`',
        '`contain-type: inline-size`',
        '`query-type: inline-width`',
      ],
      answer: 1,
      explanation: 'container-type marks the element as a query container for its descendants.',
    },
  ],
  reasoning: [
    {
      key: 'modern-css:r01',
      prompt:
        'The same card component appears in a wide main column and in a narrow sidebar. Explain why media queries struggle with this, how container queries solve it, and one trade-off you would watch for.',
      rubric: [
        'Media queries respond to the viewport, so the same viewport gives both placements the same layout',
        'Container queries respond to the width of the parent, so each card adapts where it sits',
        'Says the parent needs container-type set to be queried',
        'Names a trade-off such as containment affecting sizing, or children not being able to query themselves',
      ],
    },
    {
      key: 'modern-css:r02',
      prompt:
        'A third-party stylesheet keeps beating your styles, so a teammate suggests adding !important everywhere. Explain how cascade layers could solve it and why that is better.',
      rubric: [
        'Explains that layers are ordered, and a later layer wins over an earlier one regardless of specificity',
        'Proposes putting vendor CSS in an early layer and your styles in a later one, or vice versa with a declared order',
        'Notes unlayered styles beat layered ones, which must be accounted for',
        'Says !important makes later overrides harder and spreads, while layers give a predictable order',
      ],
    },
  ],
};
