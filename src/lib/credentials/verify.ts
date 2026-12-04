import { prisma } from '@/lib/prisma';
import { publicKey } from './keys';
import { verifyProof } from './proof';

export interface Verification {
  /** The signature matches North's key for this credential. */
  signatureValid: boolean;
  revoked: boolean;
  revokedAt: string | null;
  revokeReason: string | null;
}

/** Checks a stored credential: its proof against the key that signed it, and its revocation state. */
export async function verifyCredential(id: string) {
  const row = await prisma.credential.findUnique({
    where: { id },
    select: {
      id: true,
      document: true,
      keyId: true,
      revokedAt: true,
      revokeReason: true,
      issuedAt: true,
      scorePercent: true,
    },
  });
  if (!row) return null;
  const key = await publicKey(row.keyId);
  const verification: Verification = {
    signatureValid: !!key && verifyProof(row.document as Record<string, unknown>, key),
    revoked: !!row.revokedAt,
    revokedAt: row.revokedAt?.toISOString() ?? null,
    revokeReason: row.revokeReason,
  };
  return {
    document: row.document as Record<string, unknown>,
    verification,
    issuedAt: row.issuedAt.toISOString(),
  };
}
