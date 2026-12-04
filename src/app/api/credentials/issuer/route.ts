import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { siteUrl } from '@/lib/site-url';
import { issuerUrl, methodId } from '@/lib/credentials/keys';
import { publicKeyFromPem, publicKeyMultibase } from '@/lib/credentials/proof';

export const dynamic = 'force-dynamic';

/**
 * North's issuer profile: who signs credentials and with which public keys
 * (Multikey, Ed25519). A verifier resolves `proof.verificationMethod` here.
 */
export const GET = route(async (req: Request) => {
  await enforce(`issuer:${callerKey(req)}`, 60, 60_000);
  const keys = await prisma.issuerKey.findMany({ orderBy: { createdAt: 'asc' } });
  const id = issuerUrl();
  return NextResponse.json({
    '@context': ['https://www.w3.org/ns/credentials/v2', 'https://w3id.org/security/multikey/v1'],
    id,
    type: ['Profile'],
    name: 'North',
    url: siteUrl(),
    verificationMethod: keys.map((k) => ({
      id: methodId(k.id),
      type: 'Multikey',
      controller: id,
      publicKeyMultibase: publicKeyMultibase(publicKeyFromPem(k.publicKeyPem)),
      ...(k.retiredAt ? { revoked: k.retiredAt.toISOString() } : {}),
    })),
    assertionMethod: keys.filter((k) => !k.retiredAt).map((k) => methodId(k.id)),
  });
});
