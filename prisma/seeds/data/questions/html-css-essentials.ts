import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'html-css-essentials',
  choice: [
    {
      key: 'html-css-essentials:q01',
      kind: 'QUIZ',
      prompt:
        'An input has `id="email"` and sits next to a `<label>` with the text Email. How do you tie them together so clicking the label focuses the input?',
      options: [
        '`<label for="email">Email</label>`',
        '`<label name="email">Email</label>`',
        '`<label id="email">Email</label>`',
        '`<label class="email">Email</label>`',
      ],
      answer: 0,
      explanation:
        'The for attribute must match the input id, which also lets screen readers announce the label.',
    },
    {
      key: 'html-css-essentials:q02',
      kind: 'QUIZ',
      prompt:
        'A grid is `display: grid; grid-template-columns: repeat(3, 1fr);` and holds 7 children. How many rows does it create?',
      options: [
        '2 rows, with the second row holding the last item',
        '7 rows, one per child',
        '3 rows, with the last row holding 1 item',
        '1 row, with extra items overflowing sideways',
      ],
      answer: 2,
      explanation:
        'Three columns fill rows of three, so 7 items need 3 rows, the last holding the single leftover item.',
    },
    {
      key: 'html-css-essentials:q03',
      kind: 'QUIZ',
      prompt: 'A Buy control is `<div onclick="buy()">Buy</div>`. What is the best fix?',
      options: [
        'Add `class="button"` and `cursor: pointer` so it looks and feels clickable',
        'Add `aria-label="Buy"` so assistive tech announces a proper name for it',
        'Add `role="button"` because the role supplies Enter and Space handling',
        'Use `<button type="button">Buy</button>` for built-in keyboard and screen reader support',
      ],
      answer: 3,
      explanation:
        'A native button is focusable and activates with Enter and Space, whereas a role only changes what is announced.',
    },
    {
      key: 'html-css-essentials:q04',
      kind: 'QUIZ',
      prompt:
        'On a 360px phone a page scrolls sideways because `.card { width: 400px; }`. Which fix is best?',
      options: [
        'Put `overflow-x: hidden` on the body so the scrollbar disappears',
        '`.card { width: 100%; max-width: 400px; }`',
        'Add `html { zoom: 0.8; }` so everything fits',
        'Set the viewport meta tag to `width=1200`',
      ],
      answer: 1,
      explanation:
        'Letting the card shrink to its container removes the overflow instead of hiding it.',
    },
    {
      key: 'html-css-essentials:q05',
      kind: 'QUIZ',
      prompt:
        'A page has `dir="rtl"` and `.icon { margin-inline-start: 8px; }`. Which side gets the margin?',
      options: [
        'The left side, because margins are always physical offsets',
        'The top side, because inline runs down the page',
        'The right side, because inline-start follows text direction',
        'Both sides, because direction is ignored here',
      ],
      answer: 2,
      explanation:
        'Logical properties map to physical sides using writing mode and direction, and in RTL the start is on the right.',
    },
    {
      key: 'html-css-essentials:q06',
      kind: 'QUIZ',
      prompt: 'Which heading structure is best for a page about a recipe?',
      options: [
        'One h1 for the title, h2 for sections, h3 inside them, with CSS controlling the look',
        'Choose heading levels by the font size you want, such as h4 under the h1 for a small title',
        'Use bold `<div>` elements for headings so CSS has full control',
        'Use only h1 everywhere so every title has equal rank',
      ],
      answer: 0,
      explanation:
        'Heading levels describe the document outline for assistive tech and should not be picked for their size.',
    },
    {
      key: 'html-css-essentials:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which element best wraps the primary navigation of a site?',
      options: ['`<div>`', '`<section>`', '`<aside>`', '`<nav>`'],
      answer: 3,
      explanation: '`<nav>` exposes a navigation landmark to assistive technology.',
    },
    {
      key: 'html-css-essentials:q08',
      kind: 'RAPID_FIRE',
      prompt: 'What does the `alt` attribute on an image provide?',
      options: ['A hover tooltip text', 'A text alternative', 'A visible caption', 'Lazy loading'],
      answer: 1,
      explanation: 'alt is read by screen readers and shown if the image fails to load.',
    },
    {
      key: 'html-css-essentials:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these is block-level by default?',
      options: ['`<span>`', '`<a>`', '`<p>`', '`<strong>`'],
      answer: 2,
      explanation:
        'A paragraph starts on a new line and fills the width, while the others are inline.',
    },
    {
      key: 'html-css-essentials:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which declaration makes a flex container stack its items in a column?',
      options: [
        '`flex-wrap: wrap`',
        '`flex-direction: column`',
        '`align-items: stretch`',
        '`justify-content: center`',
      ],
      answer: 1,
      explanation: 'flex-direction sets the main axis, and column makes it vertical.',
    },
    {
      key: 'html-css-essentials:q11',
      kind: 'RAPID_FIRE',
      prompt: 'In CSS grid, what does `1fr` mean?',
      options: [
        'One pixel of track width',
        'One rem of root font size',
        '100 percent of the parent',
        'One share of free space',
      ],
      answer: 3,
      explanation: 'The fr unit distributes the space left after fixed tracks are placed.',
    },
    {
      key: 'html-css-essentials:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which selector is the most specific?',
      options: ['`#card`', '`.card.hot`', '`div.card`', '`p span`'],
      answer: 0,
      explanation: 'An id selector outranks class, type and universal selectors.',
    },
  ],
  reasoning: [
    {
      key: 'html-css-essentials:r01',
      prompt:
        'A signup form looks fine to a mouse user, but a keyboard and screen reader user cannot finish it. Describe how you would find the problems and what you would change.',
      rubric: [
        'Tests by tabbing through the form: order, visible focus, reaching every control',
        'Checks that every input has an associated label (for and id), not just placeholder text',
        'Uses native elements (button, proper input types) instead of div click handlers',
        'Ties error messages to fields with text, not color alone',
        'Confirms with a screen reader or an audit tool such as axe or Lighthouse',
      ],
    },
    {
      key: 'html-css-essentials:r02',
      prompt:
        'A card grid looks right on desktop, but at 360px the page scrolls sideways. Explain your debugging path and the layout fix you would try, and why it works.',
      rubric: [
        'Uses DevTools to find the element wider than the viewport',
        'Names likely causes such as fixed widths, long unbroken text or images without max-width',
        'Fix uses fluid layout like repeat(auto-fit, minmax(...)) or max-width: 100%, not hiding overflow',
        'Explains why: items can shrink to the container instead of forcing a minimum width',
        'Verifies at several widths including 360px',
      ],
    },
  ],
};
