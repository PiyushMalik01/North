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

const GRAM = 5;

const isDigit = (c: string) => c >= '0' && c <= '9';
const isWord = (c: string) =>
  (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || isDigit(c) || c === '_' || c === '$';

/**
 * One pass over the characters, no backtracking. Regex literals are not
 * recognised: they come out as punctuation and identifiers, which is fine for
 * a similarity signal.
 */
function tokenize(source: string): string[] {
  const tokens: string[] = [];
  const n = source.length;
  let i = 0;
  while (i < n) {
    const c = source[i];
    const next = source[i + 1];
    if (c === '/' && next === '/') {
      while (i < n && source[i] !== '\n') i++;
    } else if (c === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end < 0 ? n : end + 2;
    } else if (c === '"' || c === "'" || c === '`') {
      i++;
      while (i < n && source[i] !== c && (c === '`' || source[i] !== '\n')) {
        i += source[i] === '\\' ? 2 : 1;
      }
      // A closing quote is consumed; an unterminated string stops at the newline.
      if (source[i] === c) i++;
      tokens.push('"');
    } else if (isDigit(c)) {
      while (i < n && (isWord(source[i]) || source[i] === '.')) i++;
      tokens.push('0');
    } else if (isWord(c)) {
      const start = i;
      while (i < n && isWord(source[i])) i++;
      const word = source.slice(start, i);
      tokens.push(KEYWORDS.has(word) ? word : '_');
    } else {
      if (!/\s/.test(c)) tokens.push(c);
      i++;
    }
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
