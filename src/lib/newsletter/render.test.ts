import { describe, expect, it } from 'vitest';
import { renderIssueEmail } from './render';
import { readItems } from './types';

const base = {
  title: 'Hooks <deep> dive',
  summary: 'First para.\n\nSecond & last.',
  items: [{ title: 'useEffect', url: 'https://react.dev/x?a=1&b="2"', note: 'Read <this>' }],
  skillName: 'React',
  readUrl: 'https://north.dev/ping/newsletter',
  unsubscribeUrl: 'https://north.dev/api/newsletter/unsubscribe?u=1',
};

describe('renderIssueEmail', () => {
  it('escapes everything a curator typed', () => {
    const { html, subject } = renderIssueEmail(base);
    expect(subject).toBe('React: Hooks <deep> dive');
    expect(html).toContain('Hooks &lt;deep&gt; dive');
    expect(html).toContain('Second &amp; last.');
    expect(html).toContain('href="https://react.dev/x?a=1&amp;b=&quot;2&quot;"');
    expect(html).not.toContain('<this>');
  });

  it('always carries the unsubscribe link in both parts', () => {
    const { html, text } = renderIssueEmail(base);
    expect(text).toContain(base.unsubscribeUrl);
    expect(html).toContain(base.unsubscribeUrl);
  });
});

describe('readItems', () => {
  it('drops malformed stored items', () => {
    expect(
      readItems([
        { title: 'ok', url: 'https://x.dev', note: '' },
        { title: 'bad', url: 'javascript:alert(1)' },
        7,
      ])
    ).toEqual([{ title: 'ok', url: 'https://x.dev', note: '' }]);
    expect(readItems(null)).toEqual([]);
  });
});
