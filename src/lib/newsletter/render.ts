/** One newsletter issue as an email. Pure: no database, no environment. */
import type { IssueItem } from './types';

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export interface RenderInput {
  title: string;
  summary: string;
  items: IssueItem[];
  skillName: string;
  readUrl: string;
  unsubscribeUrl: string;
}

export function renderIssueEmail(i: RenderInput): { subject: string; text: string; html: string } {
  const subject = `${i.skillName}: ${i.title}`;
  const text = [
    i.title,
    '',
    i.summary,
    '',
    ...i.items.flatMap((it) => [
      `- ${it.title}`,
      `  ${it.url}`,
      ...(it.note ? [`  ${it.note}`] : []),
    ]),
    '',
    `Read it on North: ${i.readUrl}`,
    `You get this because you follow ${i.skillName} on North. Unsubscribe: ${i.unsubscribeUrl}`,
  ].join('\n');

  // Inline styles only: mail clients ignore stylesheets. Plain colours keep it readable everywhere.
  const items = i.items
    .map(
      (it) =>
        `<li style="margin:0 0 14px"><a href="${esc(it.url)}" style="color:#1B1917;font-weight:700">${esc(it.title)}</a>` +
        (it.note ? `<br><span style="color:#55524E">${esc(it.note)}</span>` : '') +
        '</li>'
    )
    .join('');
  const paragraphs = i.summary
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12px">${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
  const html =
    `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.55;color:#1B1917;max-width:600px">` +
    `<p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#55524E">${esc(i.skillName)} on North</p>` +
    `<h1 style="margin:0 0 16px;font-size:22px">${esc(i.title)}</h1>${paragraphs}` +
    (items ? `<ul style="padding-left:18px;margin:16px 0">${items}</ul>` : '') +
    `<p style="margin:20px 0 0"><a href="${esc(i.readUrl)}" style="color:#1B1917">Read it on North</a></p>` +
    `<p style="margin:24px 0 0;font-size:12px;color:#55524E">You get this because you follow ${esc(i.skillName)} on North. ` +
    `<a href="${esc(i.unsubscribeUrl)}" style="color:#55524E">Unsubscribe</a></p></div>`;
  return { subject, text, html };
}
