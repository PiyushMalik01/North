/**
 * Verified learning sources for every skill on the map.
 *
 * "Verified" means two things, and both are checked rather than assumed:
 * - the source is a primary or long-standing reputable one: official docs
 *   (MDN, react.dev, nextjs.org, typescriptlang.org, docs.python.org),
 *   non-profit curricula (freeCodeCamp), university courses (Harvard CS50,
 *   Stanford CS231n), standards bodies (OWASP), or the original paper;
 * - every link answered HTTP 200 on the date in RESOURCES_VERIFIED_ON.
 *   `skill-resources.test.ts` enforces https, a known provider and no duplicates;
 *   re-run the link check before a release.
 *
 * Moves to the database with the rest of the skill tree (capstone item 6).
 */

export type ResourceKind = 'docs' | 'course' | 'interactive' | 'book' | 'guide' | 'video' | 'paper';

export interface SkillResource {
  title: string;
  provider: string;
  url: string;
  kind: ResourceKind;
  free: boolean;
  /** One line on why this one, shown under the title. */
  note: string;
}

export const RESOURCES_VERIFIED_ON = '2026-11-10';

export const RESOURCE_KIND_LABEL: Record<ResourceKind, string> = {
  docs: 'Docs',
  course: 'Course',
  interactive: 'Interactive',
  book: 'Book',
  guide: 'Guide',
  video: 'Video',
  paper: 'Paper',
};

export const SKILL_RESOURCES: Record<string, SkillResource[]> = {
  html: [
    {
      title: 'Structuring content with HTML',
      provider: 'MDN',
      url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content',
      kind: 'course',
      free: true,
      note: 'The reference curriculum for semantic markup.',
    },
    {
      title: 'Responsive Web Design certification',
      provider: 'freeCodeCamp',
      url: 'https://www.freecodecamp.org/learn/2022/responsive-web-design/',
      kind: 'interactive',
      free: true,
      note: 'Build real pages in the browser, step by step.',
    },
    {
      title: 'Learn HTML',
      provider: 'web.dev (Google)',
      url: 'https://web.dev/learn/html',
      kind: 'course',
      free: true,
      note: 'Accessibility and semantics from the Chrome team.',
    },
    {
      title: 'HTML element reference',
      provider: 'MDN',
      url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element',
      kind: 'docs',
      free: true,
      note: 'Which element to reach for, and why.',
    },
  ],
  css: [
    {
      title: 'Learn CSS',
      provider: 'web.dev (Google)',
      url: 'https://web.dev/learn/css',
      kind: 'course',
      free: true,
      note: 'Box model to grid, with live demos.',
    },
    {
      title: 'CSS layout',
      provider: 'MDN',
      url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout',
      kind: 'course',
      free: true,
      note: 'Flexbox, grid and positioning, with exercises.',
    },
    {
      title: 'A complete guide to flexbox',
      provider: 'CSS-Tricks',
      url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/',
      kind: 'guide',
      free: true,
      note: 'The visual cheat sheet everyone keeps open.',
    },
    {
      title: 'A complete guide to CSS grid',
      provider: 'CSS-Tricks',
      url: 'https://css-tricks.com/snippets/css/complete-guide-grid/',
      kind: 'guide',
      free: true,
      note: 'Every grid property, drawn.',
    },
  ],
  js: [
    {
      title: 'The Modern JavaScript Tutorial',
      provider: 'javascript.info',
      url: 'https://javascript.info/',
      kind: 'book',
      free: true,
      note: 'Deep and current; closures and the event loop done right.',
    },
    {
      title: 'JavaScript Algorithms and Data Structures',
      provider: 'freeCodeCamp',
      url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
      kind: 'interactive',
      free: true,
      note: 'Hundreds of graded exercises and five projects.',
    },
    {
      title: 'JavaScript Guide',
      provider: 'MDN',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
      kind: 'docs',
      free: true,
      note: 'The language, chapter by chapter, from the source.',
    },
    {
      title: 'Eloquent JavaScript (4th edition)',
      provider: 'Marijn Haverbeke',
      url: 'https://eloquentjavascript.net/',
      kind: 'book',
      free: true,
      note: 'A free book with exercises at the end of every chapter.',
    },
  ],
  async: [
    {
      title: 'Promises, async/await',
      provider: 'javascript.info',
      url: 'https://javascript.info/async',
      kind: 'book',
      free: true,
      note: 'From callbacks to async iteration, with tasks.',
    },
    {
      title: 'Asynchronous JavaScript',
      provider: 'MDN',
      url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS',
      kind: 'course',
      free: true,
      note: 'Promises, workers and a hands-on sequencing task.',
    },
    {
      title: 'Using the Fetch API',
      provider: 'MDN',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch',
      kind: 'docs',
      free: true,
      note: 'Requests, errors and streaming responses.',
    },
  ],
  'react-basics': [
    {
      title: 'Quick start',
      provider: 'react.dev',
      url: 'https://react.dev/learn',
      kind: 'docs',
      free: true,
      note: 'The official docs, written by the React team.',
    },
    {
      title: 'Tutorial: tic-tac-toe',
      provider: 'react.dev',
      url: 'https://react.dev/learn/tutorial-tic-tac-toe',
      kind: 'interactive',
      free: true,
      note: 'Build a whole app and learn state on the way.',
    },
    {
      title: 'Front End Development Libraries',
      provider: 'freeCodeCamp',
      url: 'https://www.freecodecamp.org/learn/front-end-development-libraries/',
      kind: 'interactive',
      free: true,
      note: 'React and Redux with five certification projects.',
    },
  ],
  hooks: [
    {
      title: 'Built-in React hooks',
      provider: 'react.dev',
      url: 'https://react.dev/reference/react/hooks',
      kind: 'docs',
      free: true,
      note: 'Every hook, with pitfalls called out.',
    },
    {
      title: 'You might not need an effect',
      provider: 'react.dev',
      url: 'https://react.dev/learn/you-might-not-need-an-effect',
      kind: 'guide',
      free: true,
      note: 'The page that fixes most useEffect bugs.',
    },
    {
      title: 'Reusing logic with custom hooks',
      provider: 'react.dev',
      url: 'https://react.dev/learn/reusing-logic-with-custom-hooks',
      kind: 'guide',
      free: true,
      note: 'When and how to extract your own hook.',
    },
  ],
  'app-router': [
    {
      title: 'Learn Next.js',
      provider: 'nextjs.org (Vercel)',
      url: 'https://nextjs.org/learn',
      kind: 'course',
      free: true,
      note: 'The official course: build a dashboard end to end.',
    },
    {
      title: 'App Router documentation',
      provider: 'nextjs.org (Vercel)',
      url: 'https://nextjs.org/docs/app',
      kind: 'docs',
      free: true,
      note: 'Layouts, routing and data fetching.',
    },
    {
      title: 'Server and client components',
      provider: 'nextjs.org (Vercel)',
      url: 'https://nextjs.org/docs/app/getting-started/server-and-client-components',
      kind: 'guide',
      free: true,
      note: 'Where each component runs, and why it matters.',
    },
  ],
  'server-actions': [
    {
      title: 'Mutating data',
      provider: 'nextjs.org (Vercel)',
      url: 'https://nextjs.org/docs/app/getting-started/mutating-data',
      kind: 'guide',
      free: true,
      note: 'Server functions for writes, with revalidation.',
    },
    {
      title: 'Server functions',
      provider: 'react.dev',
      url: 'https://react.dev/reference/rsc/server-functions',
      kind: 'docs',
      free: true,
      note: 'The React primitive underneath server actions.',
    },
    {
      title: 'Forms',
      provider: 'nextjs.org (Vercel)',
      url: 'https://nextjs.org/docs/app/guides/forms',
      kind: 'guide',
      free: true,
      note: 'Validation, pending states and errors.',
    },
  ],
  ts: [
    {
      title: 'The TypeScript Handbook',
      provider: 'typescriptlang.org (Microsoft)',
      url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      kind: 'docs',
      free: true,
      note: 'The official guide from the language team.',
    },
    {
      title: 'Beginner TypeScript',
      provider: 'Total TypeScript',
      url: 'https://www.totaltypescript.com/tutorials/beginners-typescript',
      kind: 'interactive',
      free: true,
      note: 'Free exercises that fail until your types are right.',
    },
    {
      title: 'TypeScript Deep Dive',
      provider: 'Basarat Ali Syed',
      url: 'https://basarat.gitbook.io/typescript',
      kind: 'book',
      free: true,
      note: 'A free book on the parts the handbook skims.',
    },
  ],
  testing: [
    {
      title: 'The practical test pyramid',
      provider: 'martinfowler.com',
      url: 'https://martinfowler.com/articles/practical-test-pyramid.html',
      kind: 'guide',
      free: true,
      note: 'What to test at which level, and why.',
    },
    {
      title: 'Vitest guide',
      provider: 'vitest.dev',
      url: 'https://vitest.dev/guide/',
      kind: 'docs',
      free: true,
      note: 'The test runner this project itself uses.',
    },
    {
      title: 'Testing Library docs',
      provider: 'testing-library.com',
      url: 'https://testing-library.com/docs/',
      kind: 'docs',
      free: true,
      note: 'Test components the way users use them.',
    },
    {
      title: 'Playwright: getting started',
      provider: 'playwright.dev (Microsoft)',
      url: 'https://playwright.dev/docs/intro',
      kind: 'docs',
      free: true,
      note: 'End-to-end tests in a real browser.',
    },
  ],
  'auth-flow': [
    {
      title: 'Authentication cheat sheet',
      provider: 'OWASP',
      url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
      kind: 'guide',
      free: true,
      note: 'The security standard for passwords and login.',
    },
    {
      title: 'Session management cheat sheet',
      provider: 'OWASP',
      url: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html',
      kind: 'guide',
      free: true,
      note: 'Cookies, expiry and session fixation.',
    },
    {
      title: 'Authentication in Next.js',
      provider: 'nextjs.org (Vercel)',
      url: 'https://nextjs.org/docs/app/guides/authentication',
      kind: 'guide',
      free: true,
      note: 'Sessions, authorization and protecting routes.',
    },
    {
      title: 'Auth.js: getting started',
      provider: 'authjs.dev',
      url: 'https://authjs.dev/getting-started',
      kind: 'docs',
      free: true,
      note: 'The library this project uses for sign-in.',
    },
  ],

  // ai engineering
  python: [
    {
      title: 'CS50’s Introduction to Programming with Python',
      provider: 'Harvard (CS50)',
      url: 'https://cs50.harvard.edu/python/',
      kind: 'course',
      free: true,
      note: 'Lectures, problem sets and a final project.',
    },
    {
      title: 'The Python Tutorial',
      provider: 'docs.python.org',
      url: 'https://docs.python.org/3/tutorial/',
      kind: 'docs',
      free: true,
      note: 'The official tutorial from the Python project.',
    },
    {
      title: 'Scientific Computing with Python',
      provider: 'freeCodeCamp',
      url: 'https://www.freecodecamp.org/learn/scientific-computing-with-python/',
      kind: 'interactive',
      free: true,
      note: 'Interactive lessons with certification projects.',
    },
  ],
  'ml-foundations': [
    {
      title: 'Machine Learning Crash Course',
      provider: 'Google',
      url: 'https://developers.google.com/machine-learning/crash-course',
      kind: 'course',
      free: true,
      note: 'Regression to neural nets, with interactive visuals.',
    },
    {
      title: 'Machine Learning Specialization',
      provider: 'DeepLearning.AI and Stanford (Coursera)',
      url: 'https://www.coursera.org/specializations/machine-learning-introduction',
      kind: 'course',
      free: false,
      note: 'Andrew Ng’s course; free to audit, paid certificate.',
    },
    {
      title: 'Intro to Machine Learning',
      provider: 'Kaggle',
      url: 'https://www.kaggle.com/learn/intro-to-machine-learning',
      kind: 'interactive',
      free: true,
      note: 'Short notebooks on real data.',
    },
    {
      title: 'Getting started',
      provider: 'scikit-learn',
      url: 'https://scikit-learn.org/stable/getting_started.html',
      kind: 'docs',
      free: true,
      note: 'The standard library for classical ML.',
    },
  ],
  'deep-learning': [
    {
      title: 'Practical Deep Learning for Coders',
      provider: 'fast.ai',
      url: 'https://course.fast.ai/',
      kind: 'course',
      free: true,
      note: 'Top-down: train real models from lesson one.',
    },
    {
      title: 'Neural Networks: Zero to Hero',
      provider: 'Andrej Karpathy',
      url: 'https://karpathy.ai/zero-to-hero.html',
      kind: 'video',
      free: true,
      note: 'Build backprop and a GPT from scratch in code.',
    },
    {
      title: 'CS231n course notes',
      provider: 'Stanford',
      url: 'https://cs231n.github.io/',
      kind: 'course',
      free: true,
      note: 'The classic notes on CNNs and optimisation.',
    },
    {
      title: 'Deep Learning',
      provider: 'Goodfellow, Bengio and Courville (MIT Press)',
      url: 'https://www.deeplearningbook.org/',
      kind: 'book',
      free: true,
      note: 'The reference textbook, free to read online.',
    },
  ],
  transformers: [
    {
      title: 'Attention Is All You Need',
      provider: 'Vaswani et al., 2017 (arXiv)',
      url: 'https://arxiv.org/abs/1706.03762',
      kind: 'paper',
      free: true,
      note: 'The paper that introduced the transformer.',
    },
    {
      title: 'The Illustrated Transformer',
      provider: 'Jay Alammar',
      url: 'https://jalammar.github.io/illustrated-transformer/',
      kind: 'guide',
      free: true,
      note: 'Read this alongside the paper; it draws every step.',
    },
    {
      title: 'The Annotated Transformer',
      provider: 'Harvard NLP',
      url: 'https://nlp.seas.harvard.edu/annotated-transformer/',
      kind: 'guide',
      free: true,
      note: 'The paper as runnable PyTorch, line by line.',
    },
    {
      title: 'BERT: Pre-training of Deep Bidirectional Transformers',
      provider: 'Devlin et al., 2018 (arXiv)',
      url: 'https://arxiv.org/abs/1810.04805',
      kind: 'paper',
      free: true,
      note: 'How pre-training made transformers general.',
    },
    {
      title: 'LLM Course',
      provider: 'Hugging Face',
      url: 'https://huggingface.co/learn/llm-course',
      kind: 'course',
      free: true,
      note: 'Use and fine-tune transformers with the transformers library.',
    },
  ],
  'llm-apps': [
    {
      title: 'AI Agents Course',
      provider: 'Hugging Face',
      url: 'https://huggingface.co/learn/agents-course',
      kind: 'course',
      free: true,
      note: 'Tools, planning and agent frameworks, with a certificate.',
    },
    {
      title: 'Prompt engineering overview',
      provider: 'Anthropic',
      url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview',
      kind: 'docs',
      free: true,
      note: 'Practical prompting from a model provider.',
    },
    {
      title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP',
      provider: 'Lewis et al., 2020 (arXiv)',
      url: 'https://arxiv.org/abs/2005.11401',
      kind: 'paper',
      free: true,
      note: 'The paper that named RAG.',
    },
    {
      title: 'Short courses',
      provider: 'DeepLearning.AI',
      url: 'https://www.deeplearning.ai/short-courses/',
      kind: 'course',
      free: true,
      note: 'One-hour courses on RAG, agents and evaluation.',
    },
  ],
};

export function resourcesFor(nodeId: string): SkillResource[] {
  return SKILL_RESOURCES[nodeId] ?? [];
}
