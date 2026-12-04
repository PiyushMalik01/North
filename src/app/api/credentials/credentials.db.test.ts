import { randomBytes } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { resetKeyCache } from '@/lib/crypto/secrets';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { GET as mine } from './route';
import { GET as issuer } from './issuer/route';
import { GET as document } from './[id]/route';
import { GET as status } from './[id]/status/route';
import { POST as revoke } from './[id]/revoke/route';

const idParams = (id: string) => ({ params: Promise.resolve({ id }) });

beforeAll(() => {
  process.env.SECRETS_ENCRYPTION_KEY = randomBytes(32).toString('base64');
  resetKeyCache();
});

async function passSkill(userId: string, score = 85) {
  const { first } = await createSkillTree();
  const a = await prisma.assessment.create({
    data: { type: 'SKILL', title: 'Test', description: 'd', skillId: first.id, difficulty: 'BEGINNER' },
  });
  await prisma.assessmentAttempt.create({
    data: { userId, assessmentId: a.id, status: 'GRADED', submittedAt: new Date(), gradedAt: new Date(), scorePercent: score, passed: true },
  });
  return first;
}

describe('signed credentials', () => {
  it('issues one per passed skill, signed and verifiable, and never twice', async () => {
    const user = await createUser();
    await prisma.user.update({ where: { id: user.id }, data: { name: 'Asha' } });
    const skill = await passSkill(user.id);
    signInAs(user);

    const body = await (await mine(getRequest('/api/credentials'), NO_PARAMS)).json();
    expect(body.signing).toBe(true);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].skill.slug).toBe(skill.slug);
    await mine(getRequest('/api/credentials'), NO_PARAMS);
    expect(await prisma.credential.count({ where: { userId: user.id } })).toBe(1);

    const id = body.items[0].id as string;
    const doc = await (await document(getRequest(`/api/credentials/${id}`), idParams(id))).json();
    expect(doc.type).toEqual(['VerifiableCredential', 'OpenBadgeCredential']);
    expect(doc.credentialSubject.name).toBe('Asha');
    expect(doc.proof.cryptosuite).toBe('eddsa-jcs-2022');

    const s = await (await status(getRequest('/x'), idParams(id))).json();
    expect(s).toMatchObject({ signatureValid: true, revoked: false });

    const prof = await (await issuer(getRequest('/api/credentials/issuer'), NO_PARAMS)).json();
    expect(prof.verificationMethod[0].publicKeyMultibase).toMatch(/^z6Mk/);
    expect(doc.proof.verificationMethod).toBe(prof.verificationMethod[0].id);
  });

  it('reports tampering as an invalid signature', async () => {
    const user = await createUser();
    await passSkill(user.id);
    signInAs(user);
    const id = (await (await mine(getRequest('/x'), NO_PARAMS)).json()).items[0].id as string;
    const row = await prisma.credential.findUniqueOrThrow({ where: { id } });
    const doc = row.document as { credentialSubject: { result: { value: string }[] } };
    doc.credentialSubject.result[0].value = '100%';
    await prisma.credential.update({ where: { id }, data: { document: doc } });
    expect((await (await status(getRequest('/x'), idParams(id))).json()).signatureValid).toBe(false);
  });

  it('lets the holder or an admin revoke, nobody else', async () => {
    const user = await createUser();
    await passSkill(user.id);
    signInAs(user);
    const id = (await (await mine(getRequest('/x'), NO_PARAMS)).json()).items[0].id as string;

    signInAs(await createUser());
    expect((await revoke(jsonRequest('/x', { reason: 'not mine' }), idParams(id))).status).toBe(403);

    signInAs(await createUser('ADMIN'));
    expect((await revoke(jsonRequest('/x', { reason: 'copied answers' }), idParams(id))).status).toBe(200);
    const s = await (await status(getRequest('/x'), idParams(id))).json();
    expect(s).toMatchObject({ signatureValid: true, revoked: true, revokeReason: 'copied answers' });
  });

  it('issues nothing for a failed attempt', async () => {
    const user = await createUser();
    const { first } = await createSkillTree();
    const a = await prisma.assessment.create({
      data: { type: 'SKILL', title: 'T', description: 'd', skillId: first.id, difficulty: 'BEGINNER' },
    });
    await prisma.assessmentAttempt.create({ data: { userId: user.id, assessmentId: a.id, status: 'GRADED', scorePercent: 40, passed: false } });
    signInAs(user);
    expect((await (await mine(getRequest('/x'), NO_PARAMS)).json()).items).toHaveLength(0);
  });
});
