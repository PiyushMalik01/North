/**
 * Guard for scheduled routes. Vercel cron calls them with
 * `Authorization: Bearer $CRON_SECRET`; without the secret configured the
 * routes refuse everything, so they are inert until the owner sets it.
 */
import { timingSafeEqual } from 'node:crypto';
import { HttpError } from '@/lib/api/errors';

export function requireCron(req: Request): void {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new HttpError(503, 'Scheduled jobs are not configured');
  const given = Buffer.from(req.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new HttpError(401, 'Not a scheduled call');
  }
}
