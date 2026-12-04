import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { syncCredentials } from '@/lib/credentials/issue';
import { isEncryptionConfigured } from '@/lib/crypto/secrets';

export const dynamic = 'force-dynamic';

/** The caller's credentials. Issues any that are owed first (one per passed skill). */
export const GET = route(async () => {
  const me = await requireUser();
  await enforce(`credentials:${me.id}`, 30, 60_000);
  await syncCredentials(me.id);
  const rows = await prisma.credential.findMany({
    where: { userId: me.id },
    orderBy: { issuedAt: 'desc' },
    select: {
      id: true,
      scorePercent: true,
      issuedAt: true,
      revokedAt: true,
      revokeReason: true,
      skill: { select: { slug: true, name: true } },
    },
  });
  return NextResponse.json({ signing: isEncryptionConfigured(), items: rows });
});
