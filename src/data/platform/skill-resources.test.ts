import { describe, it, expect } from 'vitest';
import { traceNodes } from './trace';
import { SKILL_RESOURCES } from './skill-resources';

/**
 * Guards the "verified" promise in code. Liveness of each link is checked
 * separately before a release; these rules stop an unvetted link slipping in.
 */
const TRUSTED_HOSTS = [
  'developer.mozilla.org',
  'www.freecodecamp.org',
  'web.dev',
  'css-tricks.com',
  'javascript.info',
  'eloquentjavascript.net',
  'react.dev',
  'nextjs.org',
  'www.typescriptlang.org',
  'www.totaltypescript.com',
  'basarat.gitbook.io',
  'martinfowler.com',
  'vitest.dev',
  'testing-library.com',
  'playwright.dev',
  'cheatsheetseries.owasp.org',
  'authjs.dev',
  'cs50.harvard.edu',
  'docs.python.org',
  'developers.google.com',
  'www.coursera.org',
  'www.kaggle.com',
  'scikit-learn.org',
  'course.fast.ai',
  'karpathy.ai',
  'cs231n.github.io',
  'www.deeplearningbook.org',
  'arxiv.org',
  'jalammar.github.io',
  'nlp.seas.harvard.edu',
  'huggingface.co',
  'docs.anthropic.com',
  'www.deeplearning.ai',
];

const all = Object.entries(SKILL_RESOURCES).flatMap(([node, list]) =>
  list.map((r) => ({ node, ...r }))
);

describe('skill resources', () => {
  it('covers every skill on the map with at least three sources', () => {
    for (const n of traceNodes) {
      expect(SKILL_RESOURCES[n.id]?.length ?? 0, n.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('only lists skills that exist', () => {
    const ids = new Set(traceNodes.map((n) => n.id));
    for (const key of Object.keys(SKILL_RESOURCES)) expect(ids.has(key), key).toBe(true);
  });

  it('uses https links on trusted hosts only', () => {
    for (const r of all) {
      const u = new URL(r.url);
      expect(u.protocol, r.url).toBe('https:');
      expect(TRUSTED_HOSTS, r.url).toContain(u.hostname);
    }
  });

  it('never repeats a link within a skill', () => {
    for (const [node, list] of Object.entries(SKILL_RESOURCES)) {
      expect(new Set(list.map((r) => r.url)).size, node).toBe(list.length);
    }
  });

  it('points transformers at the original paper', () => {
    expect(
      SKILL_RESOURCES.transformers.some((r) => r.url === 'https://arxiv.org/abs/1706.03762')
    ).toBe(true);
  });
});
