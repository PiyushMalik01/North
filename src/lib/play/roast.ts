/**
 * Roast my code: ten static readability rules over JavaScript source text.
 * No parser: a small scanner blanks strings, template literals, regex literals and
 * comments first, so a rule about code never fires on text that is not code.
 */

export interface RoastLine {
  rule: string;
  /** 1-based. */
  line: number;
  roast: string;
  fix: string;
}

interface Scanned {
  /** Same length and line breaks as the source, with strings, regex literals and comments blanked. */
  code: string[];
  /** `code`, with every line over 1000 characters blanked: what the regex rules read. */
  safe: string[];
  raw: string[];
  /** Per line: characters of strings and comments, which a length check ignores. */
  removed: number[];
  /** Text of each `//` comment, by 1-based line. */
  comments: { line: number; text: string }[];
}

interface Rule {
  id: string;
  roast: string;
  fix: string;
  /** The 1-based line it fires on, or null. */
  detect(s: Scanned): number | null;
}

/** At most this many roasts come back. */
export const MAX_ROASTS = 5;
const MAX_FUNCTION_LINES = 40;
const MAX_DEPTH = 4;
const MAX_LINE = 120;
/** A longer line is minified or generated: the pattern rules skip it, so time stays linear. */
const MAX_SCANNED_LINE = 1000;

/** After one of these a `/` starts a regex. After `)`, `]`, `}`, a name, a number or `++` it divides. */
const REGEX_PREV = '(,=:[!&|?{};+-*%<>~^';
const REGEX_WORDS = new Set(['return', 'typeof', 'case', 'in', 'of', 'do', 'else', 'void', 'delete', 'throw', 'new', 'instanceof', 'yield', 'await']);
const isWord = (c: string) => /[\w$]/.test(c);

/** End of a template literal that starts after its backtick, nested `${ }` and templates included. */
function skipTemplate(text: string, start: number, depth: number): { end: number; closed: boolean } {
  const n = text.length;
  // shortcut: a template nested over 20 deep is blanked to the end of the file, which hides code but never invents it
  if (depth > 20) return { end: n, closed: false };
  let j = start;
  while (j < n) {
    const c = text[j];
    if (c === '\\') j += 2;
    else if (c === '`') return { end: j + 1, closed: true };
    else if (c === '$' && text[j + 1] === '{') {
      j += 2;
      let braces = 1;
      while (j < n && braces > 0) {
        const e = text[j];
        if (e === '{') braces++;
        else if (e === '}') braces--;
        else if (e === '`') {
          const inner = skipTemplate(text, j + 1, depth + 1);
          if (!inner.closed) return { end: n, closed: false };
          j = inner.end;
          continue;
        } else if (e === '"' || e === "'") {
          j++;
          while (j < n && text[j] !== e && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
        }
        j++;
      }
    } else j++;
  }
  return { end: n, closed: false };
}

// shortcut: a `/` after `)` or `}` is read as division, and `${ }` comments are not understood, upgrade to a real tokenizer if either bites
function scan(source: string): Scanned {
  const text = source.replace(/\r\n?/g, '\n');
  const n = text.length;
  const raw = text.split('\n');
  const removed = raw.map(() => 0);
  const out: string[] = [];
  const comments: { line: number; text: string }[] = [];
  let line = 0;
  let last = '';
  let before = '';
  let word = '';
  let gap = false;
  /** Blank text[from, to): newlines stay, everything else becomes a space. */
  const blank = (from: number, to: number) => {
    for (let k = from; k < to; k++) {
      if (text[k] === '\n') {
        out.push('\n');
        line++;
      } else {
        out.push(' ');
        removed[line]++;
      }
    }
  };
  const settle = (c: string) => {
    before = last;
    last = c;
    word = '';
    gap = false;
  };
  let i = 0;
  while (i < n) {
    const c = text[i];
    const d = text[i + 1];
    if (c === '/' && d === '/') {
      let end = text.indexOf('\n', i);
      if (end < 0) end = n;
      comments.push({ line: line + 1, text: text.slice(i + 2, end) });
      blank(i, end);
      i = end;
    } else if (c === '/' && d === '*') {
      const close = text.indexOf('*/', i + 2);
      const end = close < 0 ? n : close + 2;
      blank(i, end);
      i = end;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      // An unterminated string ends at the line break, which it never consumes.
      while (j < n && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      j = Math.min(j, n);
      out.push(c);
      blank(i + 1, j);
      if (text[j] === c) {
        out.push(c);
        j++;
      }
      i = j;
      settle(c);
    } else if (c === '`') {
      const { end, closed } = skipTemplate(text, i + 1, 0);
      out.push(c);
      blank(i + 1, closed ? end - 1 : end);
      if (closed) out.push(c);
      i = end;
      settle(c);
    } else if (c === '/') {
      const regexAllowed =
        last === '' ||
        (REGEX_PREV.includes(last) && !((last === '+' || last === '-') && before === last)) ||
        REGEX_WORDS.has(word);
      let j = i + 1;
      let inClass = false;
      if (regexAllowed) {
        while (j < n && text[j] !== '\n' && (inClass || text[j] !== '/')) {
          if (text[j] === '\\') j++;
          else if (text[j] === '[') inClass = true;
          else if (text[j] === ']') inClass = false;
          j++;
        }
      }
      if (regexAllowed && text[j] === '/') {
        out.push('/');
        blank(i + 1, j);
        out.push('/');
        i = j + 1;
        settle('a');
      } else {
        out.push('/');
        i++;
        settle('/');
      }
    } else if (c === '\n') {
      out.push(c);
      line++;
      i++;
      gap = true;
    } else if (/\s/.test(c)) {
      out.push(c);
      i++;
      gap = true;
    } else {
      out.push(c);
      i++;
      if (isWord(c)) {
        word = isWord(last) && !gap ? word + c : c;
        before = last;
        last = c;
        gap = false;
      } else settle(c);
    }
  }
  const code = out.join('').split('\n');
  const safe = code.map((l) => (l.length > MAX_SCANNED_LINE ? ' '.repeat(l.length) : l));
  return { code, safe, raw, removed, comments };
}

const firstLine = (s: Scanned, re: RegExp) => {
  const at = s.safe.findIndex((l) => re.test(l));
  return at < 0 ? null : at + 1;
};

/** Find the index a `{` at `open` of the joined code closes on, or null. */
function closing(joined: string, open: number): number | null {
  let depth = 0;
  for (let i = open; i < joined.length; i++) {
    if (joined[i] === '{') depth++;
    else if (joined[i] === '}' && --depth === 0) return i;
  }
  return null;
}

const lineOf = (joined: string, index: number) => joined.slice(0, index).split('\n').length;

function longFunction(s: Scanned): number | null {
  const joined = s.safe.join('\n');
  // shortcut: class and object methods are not checked, only `function` and `=> {`
  for (const m of joined.matchAll(/\bfunction\b[^{;]*\{|=>\s*\{/g)) {
    const open = m.index + m[0].length - 1;
    const close = closing(joined, open);
    if (close !== null && lineOf(joined, close) - lineOf(joined, open) + 1 > MAX_FUNCTION_LINES) {
      return lineOf(joined, m.index);
    }
  }
  return null;
}

const CONTROL_HEAD = /\b(?:if|for|while|switch|catch)\s*\([^{}]*\)\s*$|\b(?:else|try|finally|do)\s*$/;

/** The first line where control flow (if, for, while, switch, try) is nested deeper than four levels. */
function deepNesting(s: Scanned): number | null {
  const joined = s.safe.join('\n');
  const stack: boolean[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < joined.length; i++) {
    const c = joined[i];
    if (c === '{') {
      const isControl = CONTROL_HEAD.test(joined.slice(Math.max(from, i - 300), i));
      stack.push(isControl);
      from = i + 1;
      if (isControl && ++depth > MAX_DEPTH) return lineOf(joined, i);
    } else if (c === '}') {
      if (stack.pop()) depth--;
      from = i + 1;
    }
  }
  return null;
}

/** HTTP status codes are named by the protocol, not magic. */
const STATUS_CODES = new Set(['100', '200', '201', '204', '301', '302', '400', '401', '403', '404', '409', '422', '429', '500', '503']);
const STATUS_CALL = /\b(?:status|sendStatus|writeHead)\s*\(\s*$/;

function magicNumber(s: Scanned): number | null {
  const seen = new Map<string, number>();
  for (const [n, l] of s.safe.entries()) {
    if (/^\s*(?:export\s+)?(?:const|let|var)\s+[A-Z][A-Z0-9_]*\s*=/.test(l)) continue;
    for (const m of l.matchAll(/(?<![\w.$])\d+(?:\.\d+)?(?![\w.])/g)) {
      // Only literals of three characters or more: 1000, 0.07, 365. Small numbers are mostly data or indexes.
      if (m[0].length < 3 || STATUS_CODES.has(m[0]) || STATUS_CALL.test(l.slice(0, m.index))) continue;
      const first = seen.get(m[0]);
      if (first === undefined) seen.set(m[0], n + 1);
      else return first;
    }
  }
  return null;
}

/**
 * True when a `?` opens a ternary inside the branch of another one: `a ? b ? c : d : e`,
 * `a ? b : c ? d : e`, or a ternary in brackets inside a branch. Sibling ternaries, optional
 * chaining (`?.`), `??` and optional parameters (`x?: T`) do not count. One line only.
 */
function nestedTernary(code: string): boolean {
  interface Frame {
    open: number;
    other: boolean;
    inBranch: boolean;
  }
  const frames: Frame[] = [{ open: 0, other: false, inBranch: false }];
  const top = () => frames[frames.length - 1];
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    const f = top();
    if (c === '(' || c === '[' || c === '{') {
      frames.push({ open: 0, other: false, inBranch: f.open > 0 || f.other || f.inBranch });
    } else if (c === ')' || c === ']' || c === '}') {
      if (frames.length > 1) frames.pop();
    } else if (c === ',' || c === ';') {
      f.open = 0;
      f.other = false;
    } else if (c === ':') {
      if (f.open > 0) {
        f.open--;
        f.other = true;
      }
    } else if (c === '?') {
      const next = code.slice(i + 1).trimStart()[0] ?? '';
      if (code[i + 1] === '?') i++;
      else if (code[i + 1] === '.' || ':),=]'.includes(next)) continue;
      else {
        if (f.open > 0 || f.other || f.inBranch) return true;
        f.open++;
      }
    }
  }
  return false;
}

const CODE_START = /^\s*(?:(?:const|let|var|return|if|for|while|function|import|export|await|throw)\b|console\.|[\w$.[\]]+\s*=[^=]|[\w$.]+\()/;

const hasReturnValue = (s: Scanned) => s.safe.some((l) => /\breturn\s*[^\s;}]/.test(l));

const RULES: Rule[] = [
  {
    id: 'var',
    roast: 'var is still here: it predates let and const, and it leaks out of every block it is written in.',
    fix: 'Use const, and let only where the value really changes.',
    detect: (s) => firstLine(s, /(?<![.\w$])var\s+(?!in\b|instanceof\b)[A-Za-z_$[{]/),
  },
  {
    id: 'loose-equality',
    roast: 'This == will quietly turn both sides into the same type before comparing, which is generous of it and rarely what you meant.',
    fix: 'Use === and !==. The loose check against null (x == null) is accepted, since it covers null and undefined together, so it is not flagged.',
    detect: (s) => firstLine(s, /(?<!\bnull\s*)(?:(?<![=!<>])==|!=)(?!=)(?!\s*null\b)/),
  },
  {
    id: 'nested-ternary',
    roast: 'A ternary inside a ternary: a puzzle box with a question mark on every side.',
    fix: 'Use if / else if, or a small lookup object, so each case gets its own line.',
    detect: (s) => {
      const at = s.safe.findIndex(nestedTernary);
      return at < 0 ? null : at + 1;
    },
  },
  {
    id: 'long-function',
    roast: `This function runs past ${MAX_FUNCTION_LINES} lines, which is less a function and more a short story.`,
    fix: 'Pull a few steps out into small functions with names that say what they do.',
    detect: longFunction,
  },
  {
    id: 'deep-nesting',
    roast: 'This is nested more than four levels deep, and the code is starting to look like a staircase to nowhere.',
    fix: 'Return early on the failing cases, or move the inner block into its own function.',
    detect: deepNesting,
  },
  {
    id: 'console-log',
    roast: 'A console.log is still hanging around, probably waiting for the debugging session that ended long ago.',
    fix: 'Delete it now that the code works, or keep a real logger for what you want to keep.',
    // A program that prints its answer has nothing else to say it with, so only a log beside a returned value is a leftover.
    detect: (s) => (hasReturnValue(s) ? firstLine(s, /\bconsole\.log\s*\(/) : null),
  },
  {
    id: 'single-letter-name',
    roast: 'A one-letter variable name: the code knows what it is, but nobody else does.',
    fix: 'Name it for what it holds, like total, user or index.',
    detect: (s) => {
      const at = s.safe.findIndex((l) => /\b(?:const|let|var)\s+(?!(?:[ijk])\b)[A-Za-z]\b/.test(l) && !/\bfor\s*\(/.test(l));
      return at < 0 ? null : at + 1;
    },
  },
  {
    id: 'magic-number',
    roast: 'The same number shows up more than once with no name, so changing it later means a treasure hunt.',
    fix: 'Give it one named constant, such as const TAX_RATE = 0.18, and use that.',
    detect: magicNumber,
  },
  {
    id: 'commented-out-code',
    roast: 'Some code is commented out instead of deleted, like a spare key nobody remembers the lock for.',
    fix: 'Delete it. Version control remembers the old code for you.',
    detect: (s) =>
      s.comments.find((c) => c.text.length <= MAX_SCANNED_LINE && CODE_START.test(c.text) && /[;{}]\s*$/.test(c.text))?.line ?? null,
  },
  {
    id: 'long-line',
    roast: `A line longer than ${MAX_LINE} characters: you have to scroll sideways to read the ending.`,
    fix: 'Break it at an operator or after a comma, or give the middle part its own variable.',
    detect: (s) => {
      const at = s.raw.findIndex((l, i) => l.length - s.removed[i] > MAX_LINE);
      return at < 0 ? null : at + 1;
    },
  },
];

/** For tests: the blanked lines. */
export const scanForTest = scan;

export const ROAST_RULE_IDS = RULES.map((r) => r.id);

/** One kind line for source that no rule fires on. */
export const CLEAN_NOTE = 'Nothing to roast. This is tidy, readable code, and that is the hard part.';

/** The roast for one source text: the same lines every time, at most five, in rule order. */
export function roast(source: string): { lines: RoastLine[]; clean: boolean; note?: string } {
  const scanned = scan(source);
  const lines: RoastLine[] = [];
  for (const rule of RULES) {
    const line = rule.detect(scanned);
    if (line !== null) lines.push({ rule: rule.id, line, roast: rule.roast, fix: rule.fix });
    if (lines.length === MAX_ROASTS) break;
  }
  return lines.length ? { lines, clean: false } : { lines, clean: true, note: CLEAN_NOTE };
}
