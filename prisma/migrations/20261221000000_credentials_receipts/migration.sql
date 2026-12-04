-- Signed credentials (W3C VC 2.0 / Open Badges 3.0, Ed25519) and broadcast
-- read receipts.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- The signing keys. The private half is AES-256-GCM ciphertext from src/lib/crypto/secrets.ts.
CREATE TABLE IF NOT EXISTS "IssuerKey" (
    "id" TEXT NOT NULL,
    "publicKeyPem" TEXT NOT NULL,
    "privateKeyEnc" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "IssuerKey_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "IssuerKey" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "Credential" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "scorePercent" INTEGER NOT NULL,
    "document" JSONB NOT NULL,
    "keyId" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokeReason" TEXT,

    CONSTRAINT "Credential_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "Credential" ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX IF NOT EXISTS "Credential_attemptId_key" ON "Credential"("attemptId");
CREATE UNIQUE INDEX IF NOT EXISTS "Credential_userId_skillId_key" ON "Credential"("userId", "skillId");
CREATE INDEX IF NOT EXISTS "Credential_skillId_idx" ON "Credential"("skillId");

SELECT pg_temp.add_constraint('Credential', 'Credential_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Credential', 'Credential_skillId_fkey',
  'FOREIGN KEY ("skillId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Credential', 'Credential_score_check',
  'CHECK ("scorePercent" BETWEEN 0 AND 100)');
-- A withdrawn credential always says why.
SELECT pg_temp.add_constraint('Credential', 'Credential_revoke_reason_check',
  'CHECK ("revokedAt" IS NULL OR "revokeReason" IS NOT NULL)');

-- Read receipts count a broadcast's inbox rows by key across every member.
CREATE INDEX IF NOT EXISTS "Notification_key_idx" ON "Notification"("key");
