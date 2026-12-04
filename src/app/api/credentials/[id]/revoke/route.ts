import { NextResponse } from 'next/server';
import { z } from 'zod';
import { forbidden, notFound, readJson, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const body = z.strictObject({ reason: z.string().trim().min(3).max(300) });

/**
 * Revoke a credential: its owner can withdraw it, an admin can pull it (for
 * example after a cheating finding). The signed document is kept; the status
 * endpoint and the public page report it as revoked from then on.
 */
export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await requireUser();
  await enforce(`credential-revoke:${me.id}`, 10, 60_000);
  const { reason } = body.parse(await readJson(req));
  const id = (await ctx.params).id.slice(0, 64);
  const row = await prisma.credential.findUnique({ where: { id }, select: { userId: true } });
  if (!row) throw notFound('Credential not found');
  if (row.userId !== me.id && me.role !== 'ADMIN')
    throw forbidden('Only the holder or an admin can revoke this');
  await prisma.credential.updateMany({
    where: { id, revokedAt: null },
    data: { revokedAt: new Date(), revokeReason: reason },
  });
  await prisma.activityLog.create({
    data: { userId: me.id, action: 'credential.revoke', details: { credentialId: id, reason } },
  });
  return NextResponse.json({ ok: true });
});
