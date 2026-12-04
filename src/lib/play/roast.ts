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
  /** Same length and line breaks as the source, with strings and comments blanked. */
  code: string[];
  raw: string[];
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

const REGEX_PREV = '(,=:[!&|?{};+-*%<>~^';
const REGEX_WORDS = /\b(?:return|typeof|case|in|of|do|else|void|delete|throw|new)\s*$/;

// shortcut: `${...}` inside a template is blanked with the text, and a `/` after `)` is read as division, upgrade to a real tokenizer if either bites
function scan(source: string): Scanned {
  const raw = source.replace(/\r\n?/g, '\n').split('\n');
  const text = raw.join('\n');
  const out: string[] = [];
  const comments: { line: number; text: string }[] = [];
  let line = 1;
  let i = 0;
  const blank = (c: string) => (c === '\n' ? '\n' : ' ');
  const prevCode = () => out.join('').replace(/\s+$/, '');
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '\n') line++;
    if (c === '/' && next === '/') {
      let end = text.indexOf('\n', i);
      if (end < 0) end = text.length;
      comments.push({ line, text: text.slice(i + 2, end) });
      out.push(' '.repeat(end - i));
      i = end;
    } else if (c === '/' && next === '*') {
      let end = text.indexOf('*/', i + 2);
      end = end < 0 ? text.length : end + 2;
      const chunk = text.slice(i, end);
      out.push([...chunk].map(blank).join(''));
      line += (chunk.match(/\n/g) ?? []).length;
      i = end;
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < text.length && text[j] !== c && (c === '`' || text[j] !== '\n')) j += text[j] === '\\' ? 2 : 1;
      const end = Math.min(j + 1, text.length);
      const chunk = text.slice(i + 1, Math.max(i + 1, end - 1));
      out.push(c + [...chunk].map(blank).join('') + (text[j] === c ? c : ''));
      line += (chunk.match(/\n/g) ?? []).length;
      i = end;
    } else if (c === '/') {
      const before = prevCode();
      const last = before.slice(-1);
      if (before === '' || REGEX_PREV.includes(last) || REGEX_WORDS.test(before)) {
        let j = i + 1;
        let inClass = false;
        while (j < text.length && text[j] !== '\n' && (inClass || text[j] !== '/')) {
          if (text[j] === '\\') j++;
          else if (text[j] === '[') inClass = true;
          else if (text[j] === ']') inClass = false;
          j++;
        }
        const end = text[j] === '/' ? j + 1 : j;
        out.push('/' + ' '.repeat(Math.max(0, end - i - 2)) + (text[j] === '/' ? '/' : ' '));
        i = end;
      } else {
        out.push(c);
        i++;
      }
    } else {
      out.push(c);
      i++;
    }
  }
  return { code: out.join('').split('\n'), raw, comments };
}

const firstLine = (s: Scanned, re: RegExp, skip?: (line: string) => boolean) => {
  const at = s.code.findIndex((l) => re.test(l) && !skip?.(l));
  return at < 0 ? null : at + 1;
};

/** Find the line a `{` at `index` of the joined code closes on, or null. */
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
  const joined = s.code.join('\n');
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
  const joined = s.code.join('\n');
  const stack: boolean[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < joined.length; i++) {
    const c = joined[i];
    if (c === '{') {
      const isControl = CONTROL_HEAD.test(joined.slice(from, i));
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

function magicNumber(s: Scanned): number | null {
  const seen = new Map<string, number>();
  for (const [n, l] of s.code.entries()) {
    if (/^\s*(?:export\s+)?(?:const|let|var)\s+[A-Z][A-Z0-9_]*\s*=/.test(l)) continue;
    for (const m of l.matchAll(/(?<![\w.$])\d+(?:\.\d+)?(?![\w.])/g)) {
      // Only literals of three characters or more: 1000, 0.07, 365. Small numbers are mostly data or indexes.
      if (m[0].length < 3 || m[0] === '100') continue;
      const first = seen.get(m[0]);
      if (first === undefined) seen.set(m[0], n + 1);
      else return first;
    }
  }
  return null;
}

const CODE_START = /^\s*(?:(?:const|let|var|return|if|for|while|function|import|export|await|throw)\b|console\.|[\w$.[\]]+\s*=[^=]|[\w$.]+\()/;

// A ? inside a ? branch, or a second ? in the else branch, on one line and in one expression.
const NESTED_TERNARY = /\?[^;,]*\?[^;,]*:|\?[^;,?]*:[^;,]*\?[^;,]*:/;

const RULES: Rule[] = [
  {
    id: 'var',
    roast: 'var is still here, a keyword from 2009 that leaks out of every block it is written in.',
    fix: 'Use const, and let only where the value really changes.',
    detect: (s) => firstLine(s, /\bvar\s+[A-Za-z_$[{]/),
  },
  {
    id: 'loose-equality',
    roast: 'This == will quietly turn both sides into the same type before comparing, which is generous of it and rarely what you meant.',
    fix: 'Use === and !== (x == null is the one accepted exception).',
    detect: (s) => firstLine(s, /(?<![=!<>])==(?!=)(?!\s*null\b)|!=(?!=)(?!\s*null\b)/),
  },
  {
    id: 'nested-ternary',
    roast: 'A ternary inside a ternary: a puzzle box with a question mark on every side.',
    fix: 'Use if / else if, or a small lookup object, so each case gets its own line.',
    detect: (s) => firstLine({ ...s, code: s.code.map((l) => l.replace(/\?\?=?|\?\./g, '  ')) }, NESTED_TERNARY),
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
    detect: (s) => firstLine(s, /\bconsole\.log\s*\(/),
  },
  {
    id: 'single-letter-name',
    roast: 'A one-letter variable name: the code knows what it is, but nobody else does.',
    fix: 'Name it for what it holds, like total, user or index.',
    detect: (s) =>
      firstLine(s, /\b(?:const|let|var)\s+(?!(?:[ijk])\b)[A-Za-z$]\b/, (l) => /\bfor\s*\(/.test(l)),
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
      s.comments.find((c) => CODE_START.test(c.text) && /[;{}]\s*$/.test(c.text))?.line ?? null,
  },
  {
    id: 'long-line',
    roast: `A line longer than ${MAX_LINE} characters: you have to scroll sideways to read the ending.`,
    fix: 'Break it at an operator or after a comma, or give the middle part its own variable.',
    detect: (s) => {
      const at = s.raw.findIndex((l, i) => l.length > MAX_LINE && s.code[i].trim() !== '');
      return at < 0 ? null : at + 1;
    },
  },
];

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
