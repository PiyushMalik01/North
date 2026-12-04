import { randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { siteUrl } from '@/lib/site-url';
import { activeKey, issuerUrl, methodId } from './keys';
import { addProof } from './proof';

export const VC_CONTEXT = [
  'https://www.w3.org/ns/credentials/v2',
  'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
];

interface Input {
  credentialId: string;
  learner: { name: string; username: string | null };
  skill: { id: string; slug: string; name: string; description: string; passPercent: number };
  scorePercent: number;
  passedAt: Date;
}

/** The unsigned Open Badges 3.0 credential for one passed skill test. */
export function buildDocument(i: Input) {
  const site = siteUrl();
  return {
    '@context': VC_CONTEXT,
    id: `${site}/c/${i.credentialId}`,
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    issuer: { id: issuerUrl(), type: ['Profile'], name: 'North', url: site },
    validFrom: i.passedAt.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    name: `${i.skill.name}: skill test passed`,
    credentialSubject: {
      ...(i.learner.username ? { id: `${site}/u/${i.learner.username}` } : {}),
      type: ['AchievementSubject'],
      name: i.learner.name,
      achievement: {
        id: `${site}/skills/${i.skill.slug}`,
        type: ['Achievement'],
        achievementType: 'Competency',
        name: i.skill.name,
        description: i.skill.description,
        criteria: {
          narrative: `Pass North's server-graded skill test for ${i.skill.name} with at least ${i.skill.passPercent}%. Answers and hidden tests never reach the browser.`,
        },
      },
      result: [{ type: ['Result'], value: `${i.scorePercent}%` }],
    },
    credentialStatus: {
      id: `${site}/api/credentials/${i.credentialId}/status`,
      type: 'NorthRevocationStatus',
    },
  };
}

/**
 * Issues a credential for every skill the learner has passed and holds none
 * for yet, from their best passing attempt. Safe to call on every read: the
 * unique (userId, skillId) and attemptId make a race issue at most one.
 * Returns how many were issued; 0 when signing is not configured.
 */
export async function syncCredentials(userId: string): Promise<number> {
  const passes = await prisma.assessmentAttempt.findMany({
    where: {
      userId,
      passed: true,
      assessment: {
        type: 'SKILL',
        skillId: { not: null },
        skill: { credentials: { none: { userId } } },
      },
    },
    orderBy: [{ scorePercent: 'desc' }, { gradedAt: 'asc' }],
    select: {
      id: true,
      scorePercent: true,
      gradedAt: true,
      submittedAt: true,
      assessment: {
        select: {
          skill: {
            select: { id: true, slug: true, name: true, description: true, passPercent: true },
          },
        },
      },
    },
  });
  if (passes.length === 0) return 0;
  const key = await activeKey();
  if (!key) return 0;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, profile: { select: { username: true } } },
  });
  if (!user) return 0;

  const best = new Map<string, (typeof passes)[number]>();
  for (const p of passes) {
    const skill = p.assessment.skill!;
    if (!best.has(skill.id)) best.set(skill.id, p);
  }
  let issued = 0;
  for (const p of best.values()) {
    const skill = p.assessment.skill!;
    // The id goes inside the signed document, so it is chosen before the row exists.
    const id = `cr_${randomBytes(12).toString('base64url')}`;
    const doc = buildDocument({
      credentialId: id,
      learner: { name: user.name ?? 'A North learner', username: user.profile?.username ?? null },
      skill,
      scorePercent: p.scorePercent ?? 0,
      passedAt: p.gradedAt ?? p.submittedAt ?? new Date(),
    });
    const signed = addProof(doc, key.privateKey, methodId(key.id));
    const row = await prisma.credential
      .create({
        data: {
          id,
          userId,
          skillId: skill.id,
          attemptId: p.id,
          scorePercent: p.scorePercent ?? 0,
          document: signed as Prisma.InputJsonValue,
          keyId: key.id,
        },
        select: { id: true },
      })
      .catch(() => null); // lost a race: the other caller issued it
    if (!row) continue;
    issued++;
  }
  return issued;
}
