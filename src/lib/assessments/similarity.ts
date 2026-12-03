/**
 * Code similarity signal for coding submissions.
 *
 * A fingerprint is the set of hashed 5-token windows of the source after
 * comments and whitespace are dropped and names, strings and numbers are
 * reduced to a placeholder. Two submissions that share most windows have the
 * same structure. It is a signal for a reviewer, never a verdict.
 */

const KEYWORDS = new Set(
  (
    'async await break case catch class const continue debugger default delete do else export extends ' +
    'finally for function if import in instanceof let new return super switch this throw try typeof ' +
    'var void while with yield of null true false undefined'
  ).split(' ')
);

const TOKEN =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|("(?:[^"\\n]|\.)*"|'(?:[^'\\n]|\.)*'|`(?:[^`\]|\[\s\S])*`)|(\d[\w.]*)|([A-Za-z_$][\w$]*)|(=>|===|!==|==|!=|<=|>=|&&|\|\||\?\?|\+\+|--|\.\.\.|\S)/g;

const GRAM = 5;

function tokenize(source: string): string[] {
  const tokens: string[] = [];
  for (const m of source.matchAll(TOKEN)) {
    if (m[1] !== undefined) tokens.push('"');
    else if (m[2] !== undefined) tokens.push('0');
    else if (m[3] !== undefined) tokens.push(KEYWORDS.has(m[3]) ? m[3] : '_');
    else if (m[4] !== undefined) tokens.push(m[4]);
  }
  return tokens;
}

/** FNV-1a, returned as a signed 32-bit integer so it fits a Postgres INTEGER. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  return h | 0;
}

/** The sorted, distinct hashes of every 5-token window of `source`. */
export function fingerprint(source: string): number[] {
  const tokens = tokenize(source);
  const grams = new Set<number>();
  for (let i = 0; i + GRAM <= tokens.length; i++) {
    grams.add(hash(tokens.slice(i, i + GRAM).join(' ')));
  }
  return [...grams].sort((a, b) => a - b);
}

/** Jaccard overlap of two fingerprints, 0 to 1. 0 when either is empty. */
export function similarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const inB = new Set(b);
  let shared = 0;
  for (const h of new Set(a)) if (inB.has(h)) shared++;
  return shared / (new Set(a).size + inB.size - shared);
}
