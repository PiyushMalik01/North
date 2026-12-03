import { prisma } from '@/lib/prisma';
import { fingerprint, similarity } from '@/lib/assessments/similarity';

/** Submissions are capped well below anything a real answer needs. */
export const MAX_SOURCE = 20_000;

/** The columns of a `CodeSubmission` that come from comparing a pass with other learners' passes. */
export interface SimilaritySignal {
  fingerprint: number[];
  similarity: number;
  similarToId: string | null;
}

/**
 * Overlap with other learners' earlier passes. A signal for a reviewer only: it
 * never touches the verdict, the XP or the response, and a failure here leaves
 * the grade intact. Call it before the write transaction so a failed query
 * cannot abort it.
 */
export async function similaritySignal(
  userId: string,
  challengeId: string,
  source: string,
  starter: string
): Promise<SimilaritySignal> {
  let prints: number[] = [];
  try {
    prints = fingerprint(source);
    // Starter code is shared by everyone, so it is taken out of both sides.
    const boilerplate = new Set(fingerprint(starter));
    const strip = (p: number[]) => p.filter((h) => !boilerplate.has(h));
    const mine = strip(prints);
    // shortcut: compares against the latest 200 passes in memory, move to an indexed lookup when a challenge has thousands of passes
    const others = await prisma.codeSubmission.findMany({
      where: { challengeId, userId: { not: userId } },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { id: true, fingerprint: true },
    });
    let best = 0;
    let similarToId: string | null = null;
    for (const other of others) {
      const score = similarity(mine, strip(other.fingerprint));
      if (score > best) {
        best = score;
        similarToId = other.id;
      }
    }
    return { fingerprint: prints, similarity: best, similarToId };
  } catch {
    return { fingerprint: prints, similarity: 0, similarToId: null };
  }
}
