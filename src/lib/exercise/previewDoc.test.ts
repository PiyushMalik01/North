import { describe, expect, it } from 'vitest';
import { buildPreviewDoc, isPreviewable, parsePreviewMessage } from './previewDoc';

describe('buildPreviewDoc', () => {
  it('inlines css and js into a minimal page when there is no html file', () => {
    const doc = buildPreviewDoc([
      { filename: 'a.css', content: 'body{color:red}' },
      { filename: 'a.js', content: 'console.log(1)' },
    ]);
    expect(doc).toContain('<style>body{color:red}</style>');
    expect(doc).toContain('<script>console.log(1)</script>');
  });

  it('puts the bridge before the learner code and keeps the html file', () => {
    const doc = buildPreviewDoc([
      { filename: 'index.html', content: '<html><head></head><body><p>hi</p></body></html>' },
      { filename: 'a.js', content: 'LEARNER' },
    ]);
    expect(doc).toContain('<p>hi</p>');
    expect(doc.indexOf('northPreview')).toBeLessThan(doc.indexOf('LEARNER'));
  });

  it('does not let a closing tag in a file end the injected tag', () => {
    const doc = buildPreviewDoc([
      { filename: 'a.js', content: 'var s = "</script><b>x</b>"; // <!--' },
      { filename: 'a.css', content: 'a::after{content:"</style><i>"}' },
    ]);
    expect(doc.match(/<\/script>/g)).toHaveLength(2); // the bridge and the learner script only
    expect(doc.match(/<\/style>/g)).toHaveLength(1);
  });

  it('does not mistake <header> for <head>', () => {
    const doc = buildPreviewDoc([
      { filename: 'index.html', content: '<header>top</header><p>x</p>' },
      { filename: 'a.css', content: 'p{color:red}' },
    ]);
    expect(doc.startsWith('<script>')).toBe(true);
    expect(doc).toContain('<header>top</header>');
  });

  it('keeps dollar patterns in learner code as written', () => {
    const doc = buildPreviewDoc([
      { filename: 'index.html', content: '<head></head><body></body>' },
      { filename: 'a.js', content: "x = '$&' + '$1'" },
    ]);
    expect(doc).toContain("x = '$&' + '$1'");
  });
});

describe('isPreviewable', () => {
  it('needs a web file and no tsx or jsx', () => {
    expect(isPreviewable([{ filename: 'a.ts', content: '' }])).toBe(true);
    expect(isPreviewable([{ filename: 'a.py', content: '' }])).toBe(false);
    expect(
      isPreviewable([
        { filename: 'a.ts', content: '' },
        { filename: 'b.tsx', content: '' },
      ]),
    ).toBe(false);
  });
});

describe('parsePreviewMessage', () => {
  it('accepts the bridge shape and caps the text', () => {
    expect(parsePreviewMessage({ northPreview: true, level: 'warn', text: 'a'.repeat(900) })).toEqual({
      level: 'warn',
      text: 'a'.repeat(500),
    });
  });
  it('ignores anything else', () => {
    expect(parsePreviewMessage('x')).toBeNull();
    expect(parsePreviewMessage(null)).toBeNull();
    expect(parsePreviewMessage({ level: 'log', text: 'x' })).toBeNull();
    expect(parsePreviewMessage({ northPreview: true, text: 5 })).toBeNull();
  });
});
