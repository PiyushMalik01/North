/**
 * Drafts an issue's summary from the curated links with the AI connection the
 * admin already set up. The admin edits the draft before sending; nothing is
 * sent unseen.
 */
import { createChatStream, isAIConnected } from '@/lib/ai/openai-client';
import { conflict } from '@/lib/api/errors';
import type { IssueItem } from './types';

const SYSTEM =
  'You write the short intro of a skill newsletter for college students learning to code. ' +
  'Given a skill and a list of curated links with notes, write two short paragraphs, under 120 words in all: ' +
  'what is worth reading this week and why it matters for someone learning the skill. Plain text, no headings, ' +
  'no lists, no links, no em dashes, no hype. Only describe what the titles and notes say; never invent facts.';

export const SUMMARY_MAX = 4000;

export async function draftSummary(skillName: string, items: IssueItem[]): Promise<string> {
  if (!(await isAIConnected())) throw conflict('Connect an AI provider in admin first');
  const list = items
    .map((i, n) => `${n + 1}. ${i.title}${i.note ? ` - ${i.note}` : ''}`)
    .join('\n');
  const stream = await createChatStream(
    [{ role: 'user', content: `Skill: ${skillName}\nLinks:\n${list}` }],
    SYSTEM,
    AbortSignal.timeout(45_000)
  );
  let out = '';
  for await (const chunk of stream) {
    out += chunk;
    if (out.length > SUMMARY_MAX) break;
  }
  return out.trim().slice(0, SUMMARY_MAX);
}
