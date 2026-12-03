import { createHmac, timingSafeEqual } from 'node:crypto';

/** How long a placement token stays valid. */
export const TOKEN_TTL_MS = 15 * 60_000;

interface Claims {
  u: string;
  n: string;
  q: string[];
  t: number;
}

const key = () => {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET is not set');
  return secret;
};

const mac = (body: string, secret: string) =>
  createHmac('sha256', secret).update(body).digest('base64url');

/** Binds a learner, a node and the exact questions drawn, so none of it needs storing. */
export function signPlacement(
  userId: string,
  nodeId: string,
  questionIds: string[],
  now = Date.now(),
  secret = key()
): string {
  const body = Buffer.from(JSON.stringify({ u: userId, n: nodeId, q: questionIds, t: now } satisfies Claims)).toString(
    'base64url'
  );
  return `${body}.${mac(body, secret)}`;
}

/** The question ids when the token is genuine, fresh and for this learner and node; otherwise null. */
export function verifyPlacement(
  token: string,
  userId: string,
  nodeId: string,
  now = Date.now(),
  secret = key()
): string[] | null {
  const [body, sig, extra] = token.split('.');
  if (!body || !sig || extra !== undefined) return null;
  const want = Buffer.from(mac(body, secret));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;

  let claims: Claims;
  try {
    claims = JSON.parse(Buffer.from(body, 'base64url').toString()) as Claims;
  } catch {
    return null;
  }
  if (claims.u !== userId || claims.n !== nodeId) return null;
  if (!Number.isFinite(claims.t) || now < claims.t || now - claims.t > TOKEN_TTL_MS) return null;
  return Array.isArray(claims.q) ? claims.q : null;
}
