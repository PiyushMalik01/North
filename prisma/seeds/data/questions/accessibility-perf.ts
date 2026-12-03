import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'accessibility-perf',
  choice: [
    {
      key: 'accessibility-perf:q01',
      kind: 'QUIZ',
      prompt:
        'A menu trigger is written as `<div onClick={open}>Menu</div>`, and keyboard users cannot open it. What is the best fix?',
      options: [
        'Add `tabIndex={-1}` to the div so it takes focus',
        'Use a `<button>` with the same handler',
        'Add `role="menu"` to the div and keep `onClick`',
        'Add `aria-label="Menu"` to the div element',
      ],
      answer: 1,
      explanation:
        'A native button is focusable and responds to Enter and Space by default, so keyboard users get the behavior for free.',
    },
    {
      key: 'accessibility-perf:q02',
      kind: 'QUIZ',
      prompt:
        'A page jumps down when the hero image finishes loading. Which change prevents the shift?',
      options: [
        'Add `loading="lazy"` to the hero image',
        'Serve the image at a larger resolution',
        'Preload the image with `fetchpriority="low"`',
        'Set `width` and `height` to reserve space',
      ],
      answer: 3,
      explanation:
        'With dimensions set, the browser reserves the box before the image arrives, so nothing moves when it loads.',
    },
    {
      key: 'accessibility-perf:q03',
      kind: 'QUIZ',
      prompt:
        'A click handler runs a 400 ms loop, and the page feels frozen after every tap. Which metric suffers most?',
      options: [
        'INP, because the next paint is delayed',
        'CLS, because the layout moves around',
        'LCP, because the largest element is late',
        'FID, because it is the current metric',
      ],
      answer: 0,
      explanation:
        'INP measures the delay between an interaction and the next paint, and long handlers push that paint back.',
    },
    {
      key: 'accessibility-perf:q04',
      kind: 'QUIZ',
      prompt:
        'A form shows the text "Saved" after submit, but screen reader users hear nothing. What fixes it?',
      options: [
        'Make the text bold and green so it stands out',
        'Add `title="Saved"` to the submit button',
        'Put it in an `aria-live="polite"` region',
        'Set `aria-hidden="true"` on the message',
      ],
      answer: 2,
      explanation:
        'A live region tells assistive technology to announce text changes without moving focus.',
    },
    {
      key: 'accessibility-perf:q05',
      kind: 'QUIZ',
      prompt:
        'A modal dialog opens, but keyboard focus stays on the page behind it. What should happen when it opens?',
      options: [
        'Disable the Tab key on the page until the modal closes',
        'Move focus into the modal and keep Tab inside it',
        'Leave focus alone and only add `aria-modal`',
        'Move focus to the browser address bar',
      ],
      answer: 1,
      explanation:
        'Focus must move into the dialog and stay within it, then return to the trigger when it closes.',
    },
    {
      key: 'accessibility-perf:q06',
      kind: 'QUIZ',
      prompt:
        'You want zero layout shift from web fonts and you accept showing the fallback font on a slow connection. Which `font-display` value fits?',
      options: ['`block`', '`swap`', '`fallback`', '`optional`'],
      answer: 3,
      explanation:
        'optional uses the web font only if it is ready almost at once, so the text never swaps and nothing shifts.',
    },
    {
      key: 'accessibility-perf:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which key moves keyboard focus to the next control?',
      options: ['Tab', 'Enter', 'Space', 'Arrow Down'],
      answer: 0,
      explanation: 'Tab moves forward through focusable elements, and Shift+Tab moves back.',
    },
    {
      key: 'accessibility-perf:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which Core Web Vital measures visual stability?',
      options: ['LCP', 'INP', 'CLS', 'TTFB'],
      answer: 2,
      explanation: 'CLS, Cumulative Layout Shift, scores how much content moves unexpectedly.',
    },
    {
      key: 'accessibility-perf:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which metric replaced FID as a Core Web Vital?',
      options: ['LCP', 'CLS', 'TBT', 'INP'],
      answer: 3,
      explanation: 'INP replaced FID because it measures responsiveness across the whole visit.',
    },
    {
      key: 'accessibility-perf:q10',
      kind: 'RAPID_FIRE',
      prompt: 'What should the alt text of a purely decorative image be?',
      options: ['An empty string', 'The file name', 'The word "image"', 'No alt attribute at all'],
      answer: 0,
      explanation:
        'An empty alt tells screen readers to skip the image, while a missing alt may read the file name.',
    },
    {
      key: 'accessibility-perf:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What is the WCAG AA minimum contrast ratio for normal body text?',
      options: ['3:1', '3.5:1', '4.5:1', '7:1'],
      answer: 2,
      explanation: 'AA requires 4.5:1 for normal text, while 3:1 applies to large text.',
    },
    {
      key: 'accessibility-perf:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What does LCP measure?',
      options: [
        'How long input takes to get a response',
        'When the main content finishes rendering',
        'How far content shifts while loading',
        'When the first byte arrives from the server',
      ],
      answer: 1,
      explanation: 'Largest Contentful Paint marks when the largest visible element is rendered.',
    },
  ],
  reasoning: [
    {
      key: 'accessibility-perf:r01',
      prompt:
        'A blog page shifts around while it loads: text jumps down when images and a web font appear, and a cookie banner pushes the article. Explain what causes the shifts, how you would fix each one, and why each fix works. Say which Core Web Vital you would watch to confirm the result.',
      rubric: [
        'Identifies that content without reserved space moves when late resources arrive, which is measured by CLS.',
        'Fixes images by setting width and height or an aspect ratio so the browser reserves the box.',
        'Handles the font with a fallback of similar metrics or font-display optional, and the banner by reserving space or overlaying it.',
        'Names CLS and a way to measure it, such as Lighthouse or field data.',
      ],
    },
    {
      key: 'accessibility-perf:r02',
      prompt:
        'A custom dropdown on your site only works with a mouse. A keyboard user cannot reach it, and a screen reader user hears nothing useful. Explain how you would rebuild it so it works for both, and how you would test the result with real assistive technology.',
      rubric: [
        'Prefers a native element such as a button, or adds focusability and Enter, Space, Escape and arrow key handling to the custom one.',
        'Exposes state and role with attributes like aria-expanded and a proper label, and announces changes where needed.',
        'Manages focus so it moves into the list and returns to the trigger on close.',
        'Tests with the keyboard alone and with NVDA or VoiceOver, not only an automated checker.',
      ],
    },
  ],
};
