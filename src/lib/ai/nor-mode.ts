import type { NorMode } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { RESUME_WINDOW_MS } from '@/lib/assessments/node';

/**
 * ASSESSMENT while the learner has an unfinished, unexpired test attempt, else
 * ASSIST. Decided here from the database, never from a flag the browser sends.
 * The expiry is the same window the assessments service uses to resume.
 */
export async function norModeFor(userId: string): Promise<NorMode> {
  const open = await prisma.assessmentAttempt.findFirst({
    where: {
      userId,
      status: 'IN_PROGRESS',
      startedAt: { gt: new Date(Date.now() - RESUME_WINDOW_MS) },
    },
    select: { id: true },
  });
  return open ? 'ASSESSMENT' : 'ASSIST';
}

export const CODE_HIDDEN = '(code hidden while your test is open)';
const MAX_CODE_LINES = 3;
const FENCE_LINE = /^\s{0,3}(`{3,}|~{3,})(.*)$/;

/**
 * Replace every fenced code block longer than 3 lines. A block closes only on
 * a line of the same character, at least as long as the opener, with no info
 * string (CommonMark), so a nested or longer fence cannot end it early. A block
 * the reply never closed (a cut-off answer) counts too. Indented code and
 * inline code are left alone: this is a guard rail on top of the prompt.
 */
export function cutLongCode(text: string): string {
  const out: string[] = [];
  let block: string[] | null = null;
  let opener = '';
  for (const line of text.split('\n')) {
    const m = FENCE_LINE.exec(line);
    if (block === null) {
      if (m) {
        block = [line];
        opener = m[1];
      } else out.push(line);
    } else if (m && m[1][0] === opener[0] && m[1].length >= opener.length && !m[2].trim()) {
      out.push(...(block.length - 1 > MAX_CODE_LINES ? [CODE_HIDDEN] : [...block, line]));
      block = null;
    } else {
      block.push(line);
    }
  }
  if (block) out.push(...(block.length - 1 > MAX_CODE_LINES ? [CODE_HIDDEN] : block));
  return cutIndentedCode(out).join('\n');
}

const INDENTED = /^( {4}|\t)/;

/**
 * A run of more than 3 indented lines right after a blank line (or the start)
 * is Markdown indented code, so it is cut like a long fenced block.
 * shortcut: a long indented list continuation after a blank line is cut too,
 * which fails safe in test mode.
 */
function cutIndentedCode(lines: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < lines.length; ) {
    if (INDENTED.test(lines[i]) && (i === 0 || !lines[i - 1].trim())) {
      let j = i;
      while (j < lines.length && INDENTED.test(lines[j])) j++;
      if (j - i > MAX_CODE_LINES) {
        out.push(CODE_HIDDEN);
        i = j;
        continue;
      }
    }
    out.push(lines[i++]);
  }
  return out;
}
