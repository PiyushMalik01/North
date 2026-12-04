import { NextResponse } from 'next/server';
import { notFound, route } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';
import { verifyCredential } from '@/lib/credentials/verify';

export const dynamic = 'force-dynamic';

/** The signed credential, exactly as issued, for anyone holding its link. */
export const GET = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await enforce(`credential:${callerKey(req)}`, 60, 60_000);
  const found = await verifyCredential((await ctx.params).id.slice(0, 64));
  if (!found) throw notFound('Credential not found');
  return NextResponse.json(found.document, {
    headers: { 'Content-Type': 'application/vc+ld+json' },
  });
});
