export interface PreviewFile {
  filename: string;
  content: string;
}

export interface ConsoleLine {
  level: 'log' | 'warn' | 'error';
  text: string;
}

const MAX_TEXT = 500;
export const MAX_LINES = 200;

const ext = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';

/** Web files the preview can run. TSX and JSX need a build step, so they switch it off. */
export function isPreviewable(files: PreviewFile[]): boolean {
  const exts = files.map((f) => ext(f.filename));
  if (exts.some((e) => e === 'tsx' || e === 'jsx')) return false;
  return exts.some((e) => ['html', 'css', 'js', 'ts'].includes(e));
}

/** A real head tag, not `<header>`. */
const HEAD_TAG = /<head(\s[^>]*)?>/i;

/** File content can not close the tag it is placed in. */
const inScript = (code: string) => code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const inStyle = (css: string) => css.replace(/<\/(style)/gi, '<\\/$1');

/** Runs first in the document: forwards console output and errors to the parent as plain text. */
const BRIDGE = `(function(){
  function send(level, text){ parent.postMessage({ northPreview: true, level: level, text: String(text).slice(0, ${MAX_TEXT}) }, '*'); }
  function show(v){ try { var s = typeof v === 'string' ? v : JSON.stringify(v); return s === undefined ? String(v) : s; } catch (e) { return String(v); } }
  ['log', 'warn', 'error'].forEach(function(level){
    console[level] = function(){ send(level, Array.prototype.map.call(arguments, show).join(' ')); };
  });
  window.onerror = function(message, source, line){ send('error', message + (line ? ' (line ' + line + ')' : '')); };
  window.addEventListener('unhandledrejection', function(e){ send('error', 'Unhandled rejection: ' + show(e.reason)); });
})();`;

/**
 * Builds the srcDoc for the preview iframe from the learner's files.
 * `files` must already hold JavaScript (TypeScript is compiled by the caller).
 */
export function buildPreviewDoc(files: PreviewFile[]): string {
  const of = (e: string) => files.filter((f) => ext(f.filename) === e);
  const css = of('css').map((f) => inStyle(f.content)).join('\n');
  const style = css ? `<style>${css}</style>` : '';
  const scripts = of('js').map((f) => `<script>${inScript(f.content)}</script>`).join('\n');
  const head = `<script>${BRIDGE}</script>${style}`;

  const html = of('html')[0]?.content;
  if (html === undefined) {
    return `<!doctype html><html><head><meta charset="utf-8">${head}</head><body>${scripts}</body></html>`;
  }
  // Replacement functions, so `$` in the learner's files is never read as a pattern.
  const withHead = HEAD_TAG.test(html) ? html.replace(HEAD_TAG, (m) => m + head) : head + html;
  return /<\/body>/i.test(withHead)
    ? withHead.replace(/<\/body>/i, () => `${scripts}</body>`)
    : withHead + scripts;
}

/** Accepts a message only in the exact shape the bridge sends; anything else is null. */
export function parsePreviewMessage(data: unknown): ConsoleLine | null {
  if (typeof data !== 'object' || data === null) return null;
  const m = data as Record<string, unknown>;
  if (m.northPreview !== true || typeof m.text !== 'string') return null;
  const level = m.level === 'warn' || m.level === 'error' ? m.level : 'log';
  return { level, text: m.text.slice(0, MAX_TEXT) };
}
