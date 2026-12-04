/**
 * Email, provider-agnostic. Every sender calls `sendEmail`; which transport
 * carries it is decided here from the environment:
 *
 *  - RESEND_API_KEY and EMAIL_FROM set: Resend's HTTP API over fetch (free
 *    tier, no package).
 *  - otherwise: the log transport, which sends nothing, keeps the last few
 *    messages in memory for tests and logs one line per message.
 *
 * Adding another provider means one more `EmailTransport` and one more branch
 * in `transportFromEnv`.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Extra headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
}

export interface EmailTransport {
  readonly name: string;
  /** Resolves with the provider's message id; throws when the provider refuses. */
  send(message: EmailMessage): Promise<string>;
}

const OUTBOX_MAX = 50;
/** What the log transport "sent", newest last. Tests read it. */
export const outbox: EmailMessage[] = [];

export const logTransport: EmailTransport = {
  name: 'log',
  async send(message) {
    outbox.push(message);
    if (outbox.length > OUTBOX_MAX) outbox.shift();
    const masked = message.to.replace(/^(.).*(@.*)$/, '$1***$2');
    console.info(`[email:log] to=${masked} subject="${message.subject}"`);
    // On a developer's machine, print the body so links (a password reset, an
    // unsubscribe) can be followed without an email provider. Never in production.
    if (process.env.NODE_ENV === 'development') console.info(message.text);
    return `log-${Date.now()}-${outbox.length}`;
  },
};

export function resendTransport(apiKey: string, from: string): EmailTransport {
  return {
    name: 'resend',
    async send(message) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
          headers: message.headers,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`resend ${res.status}`);
      const body = (await res.json().catch(() => ({}))) as { id?: string };
      return body.id ?? 'resend';
    },
  };
}

export function transportFromEnv(
  env: Record<string, string | undefined> = process.env
): EmailTransport {
  if (env.RESEND_API_KEY && env.EMAIL_FROM)
    return resendTransport(env.RESEND_API_KEY, env.EMAIL_FROM);
  return logTransport;
}

export function sendEmail(
  message: EmailMessage,
  transport: EmailTransport = transportFromEnv()
): Promise<string> {
  return transport.send(message);
}
