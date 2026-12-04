/** The forgot-password email. Pure: no database, no environment. */
import { escapeHtml } from '@/lib/email/html';

export function renderResetEmail(input: { name: string | null; url: string; minutes: number }): {
  subject: string;
  text: string;
  html: string;
} {
  const hello = input.name ? `Hi ${input.name},` : 'Hi,';
  const subject = 'Set a new North password';
  const lines = [
    hello,
    '',
    'Someone asked to reset the password for this North account. If it was you, open this link to choose a new one:',
    '',
    input.url,
    '',
    `The link works once and stops working after ${input.minutes} minutes.`,
    'If you did not ask for this, ignore this email. Your password has not changed.',
  ];
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;line-height:1.5;color:#1a1a1a">
<p>${escapeHtml(hello)}</p>
<p>Someone asked to reset the password for this North account. If it was you, choose a new one here:</p>
<p><a href="${escapeHtml(input.url)}">Set a new password</a></p>
<p>The link works once and stops working after ${input.minutes} minutes.</p>
<p>If you did not ask for this, ignore this email. Your password has not changed.</p>
</body></html>`;
  return { subject, text: lines.join('\n'), html };
}
