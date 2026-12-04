import { badRequest } from '@/lib/api/errors';

export interface Cursor {
  at: Date;
  id: string;
}

/** Opaque keyset cursor: base64url of "<createdAt ms>:<id>". */
export function encodeCursor(c: Cursor): string {
  return Buffer.from(`${c.at.getTime()}:${c.id}`).toString('base64url');
}

export function decodeCursor(raw: string): Cursor {
  const text = Buffer.from(raw, 'base64url').toString();
  const m = /^(\d{1,15}):([A-Za-z0-9_-]{1,64})$/.exec(text);
  const at = m ? new Date(Number(m[1])) : null;
  if (!m || !at || Number.isNaN(at.getTime())) throw badRequest('Invalid cursor');
  return { at, id: m[2] };
}
