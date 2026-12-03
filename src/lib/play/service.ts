import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { CARDS, type Candidate, type CardDef, type Learner } from '@/lib/play/cards';
import { recordEcho } from '@/lib/play/choice';
import {
  bestRun,
  CALM_FACTOR,
  dayKey,
  isLate,
  playDay,
  playDayStart,
  PRACTICE_XP_CAP,
  rankCandidates,
  trailingRun,
} from '@/lib/play/rules';
import type {
  AnswerResult,
  IssuedPrompt,
  JsonValue,
  OpenedPrompt,
  PlayKind,
  PlayToday,
  StackDTO,
  StackRecap,
} from '@/lib/play/types';
import { awardPractice, practiceEarned } from '@/lib/play/xp';

type Tx = Prisma.TransactionClient;

const DAY_MS = 86_400_000;
const STACK_SIZE = 12;
const STACK_ECHOES = 3;
/** 1-based position of the Wait-for-it card. */
const WAIT_POSITION = 11;

const randomVariant = () => Math.floor(Math.random() * 2 ** 31);

function cardOf(kind: PlayKind): CardDef {
  const def = CARDS[kind];
  if (!def) throw notFound('This card is not available yet.');
  return def;
}

async function learnerOf(userId: string, now: Date, skillId?: string): Promise<Learner> {
  const rows = await prisma.userSkillProgress.findMany({
    where: { userId, completedAt: { not: null } },
    select: { skillId: true },
  });
  return { userId, now, skillId, passed: new Set(rows.map((r) => r.skillId)) };
}

/** Refs dealt in the last 7 days, and each node's miss rate over the last 30. */
async function history(userId: string, now: Date) {
  const rows = await prisma.playPrompt.findMany({
    where: { userId, createdAt: { gte: new Date(now.getTime() - 30 * DAY_MS) } },
    select: { ref: true, skillId: true, correct: true, createdAt: true },
  });
  const weekAgo = now.getTime() - 7 * DAY_MS;
  const seen = new Set(rows.filter((r) => r.createdAt.getTime() >= weekAgo).map((r) => r.ref));
  const tally = new Map<string, { n: number; miss: number }>();
  for (const r of rows) {
    if (!r.skillId || r.correct === null) continue;
    const t = tally.get(r.skillId) ?? { n: 0, miss: 0 };
    t.n += 1;
    if (!r.correct) t.miss += 1;
    tally.set(r.skillId, t);
  }
  const missRate = new Map([...tally].map(([id, t]) => [id, t.miss / t.n]));
  return { seen, missRate };
}

type Planned = Candidate & { kind: PlayKind };

async function built(kind: PlayKind, c: Candidate) {
  const variant = randomVariant();
  return { kind, ...c, variant, ...(await cardOf(kind).build(c.ref, variant)) };
}

// ── Free play ───────────────────────────────────────────────────────────────

/** One standalone card of `kind` (an Echo only for a node that is due). */
export async function issuePrompt(
  userId: string,
  kind: PlayKind,
  skillId?: string
): Promise<IssuedPrompt> {
  const def = cardOf(kind);
  const now = new Date();
  const candidates = await def.candidates(await learnerOf(userId, now, skillId));
  if (candidates.length === 0) {
    throw conflict(
      kind === 'ECHO' ? 'Nothing is due for recall yet.' : 'Nothing to practise here yet.'
    );
  }
  const { seen, missRate } = await history(userId, now);
  const pick = kind === 'ECHO' ? candidates[0] : rankCandidates(candidates, seen, missRate)[0];
  const card = await built(kind, pick);
  const { id } = await prisma.playPrompt.create({
    data: {
      userId,
      kind,
      ref: card.ref,
      variant: card.variant,
      skillId: card.skillId,
      day: playDay(now),
      payload: card.payload,
      answer: card.answer,
      windowMs: card.windowMs,
    },
    select: { id: true },
  });
  return { promptId: id };
}

/** Show a card. The clock starts on the first open only; calm mode is fixed then. */
export async function openPrompt(userId: string, id: string): Promise<OpenedPrompt> {
  const found = await prisma.playPrompt.findFirst({
    where: { id, userId },
    select: { issuedAt: true },
  });
  if (!found) throw notFound('Card not found');
  if (!found.issuedAt) {
    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: { calmMode: true },
    });
    const calm = profile?.calmMode ?? false;
    // The issuedAt guard makes a second, racing open a no-op.
    await prisma.playPrompt.updateMany({
      where: { id, issuedAt: null },
      data: {
        issuedAt: new Date(),
        calm,
        ...(calm ? { windowMs: { multiply: CALM_FACTOR } } : {}),
      },
    });
  }
  const p = await prisma.playPrompt.findUniqueOrThrow({
    where: { id },
    select: { kind: true, payload: true, issuedAt: true, windowMs: true, calm: true },
  });
  return {
    kind: p.kind,
    payload: p.payload as JsonValue,
    issuedAt: p.issuedAt!.toISOString(),
    windowMs: p.windowMs ?? 0,
    calm: p.calm,
    serverNow: new Date().toISOString(),
  };
}

/**
 * Mark an answer against the stored key with the server clock, pay for it, and
 * move the echo schedule. A late answer is still marked and paid; it only breaks
 * the combo. A repeat call returns the stored result and pays nothing.
 */
export async function answerPrompt(
  userId: string,
  id: string,
  raw: unknown
): Promise<AnswerResult> {
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const p = await tx.playPrompt.findFirst({ where: { id, userId } });
    if (!p) throw notFound('Card not found');
    const def = cardOf(p.kind);
    if (p.answeredAt) return resultOf(tx, p, def);
    if (!p.issuedAt || p.windowMs === null) throw conflict('Open the card before answering it.');

    const response = def.response.parse(raw);
    const now = new Date();
    const { correct } = def.grade(p.answer, response);
    const late = isLate(p.issuedAt, p.windowMs, now);

    // An item pays once a play day; a kind with retry XP pays one retry after a miss.
    const earlier = await tx.playPrompt.findMany({
      where: { userId, kind: p.kind, ref: p.ref, answeredAt: { gte: playDayStart(now) } },
      select: { correct: true },
    });
    const xp = !correct
      ? 0
      : earlier.length === 0
        ? def.xp
        : earlier.length === 1 && earlier[0].correct === false
          ? (def.retryXp ?? 0)
          : 0;
    const { paid } = await awardPractice(tx, userId, {
      action: `play.${p.kind.toLowerCase()}`,
      xp,
      details: { promptId: p.id },
    });
    const saved = await tx.playPrompt.update({
      where: { id },
      data: {
        answeredAt: now,
        response: response as Prisma.InputJsonValue,
        correct,
        late,
        xpAwarded: paid,
      },
    });
    if (p.kind === 'ECHO' && p.skillId)
      await recordEcho(tx, userId, p.skillId, response, correct, now);
    return resultOf(tx, saved, def);
  });
}

type PromptRow = Prisma.PlayPromptGetPayload<object>;

/** The result of an answered card, as of its answer. */
async function resultOf(tx: Tx, p: PromptRow, def: CardDef): Promise<AnswerResult> {
  const now = new Date();
  const { reveal } = def.grade(p.answer, def.response.parse(p.response));
  // A deal's cards, or the day's free-play cards.
  const siblings = await tx.playPrompt.findMany({
    where: { userId: p.userId, dealId: p.dealId, ...(p.dealId ? {} : { day: p.day }) },
    orderBy: [{ answeredAt: 'asc' }, { id: 'asc' }],
    select: { answeredAt: true, correct: true, late: true, skillId: true },
  });
  const upTo = siblings.filter((s) => s.answeredAt && s.answeredAt <= p.answeredAt!);
  const result: AnswerResult = {
    correct: p.correct ?? false,
    late: p.late ?? false,
    xp: p.xpAwarded,
    practiceXp: { earned: await practiceEarned(tx, p.userId, now), cap: PRACTICE_XP_CAP },
    reveal,
    combo: trailingRun(upTo.map((s) => s.correct === true && !s.late)),
  };
  if (!p.dealId) return result;
  const answered = siblings.filter((s) => s.answeredAt).length;
  const finished = answered === siblings.length;
  if (finished) {
    await tx.stackDeal.updateMany({
      where: { id: p.dealId, finishedAt: null },
      data: { finishedAt: now },
    });
  }
  result.deal = {
    answered,
    total: siblings.length,
    finished,
    ...(finished ? { recap: await recapOf(tx, siblings) } : {}),
  };
  return result;
}

async function recapOf(
  db: Tx | PrismaClient,
  rows: {
    answeredAt: Date | null;
    correct: boolean | null;
    late: boolean | null;
    skillId: string | null;
  }[]
): Promise<StackRecap> {
  const misses = new Map<string, number>();
  for (const r of rows) {
    if (r.correct === false && r.skillId) misses.set(r.skillId, (misses.get(r.skillId) ?? 0) + 1);
  }
  const weakest = [...misses].sort((a, b) => b[1] - a[1])[0]?.[0];
  const node = weakest
    ? await db.skillNode.findUnique({ where: { id: weakest }, select: { name: true } })
    : null;
  return {
    correct: rows.filter((r) => r.correct).length,
    total: rows.length,
    bestCombo: bestRun(rows.map((r) => r.correct === true && !r.late)),
    weakSpot: node?.name ?? null,
  };
}

// ── The Stack ───────────────────────────────────────────────────────────────

/**
 * Up to 12 cards: due echoes first (at most 3, oldest due first), a Wait-for-it
 * card at position 11, the rest one kind after another, each kind ranked by
 * freshness and weakness, no ref twice. Shorter when less is available.
 */
async function planDeal(userId: string, now: Date) {
  const learner = await learnerOf(userId, now);
  const { seen, missRate } = await history(userId, now);
  const used = new Set<string>();
  const take = (kind: PlayKind, c: Candidate): Planned => {
    used.add(c.ref);
    return { kind, ...c };
  };

  const echoes = CARDS.ECHO
    ? (await CARDS.ECHO.candidates(learner)).slice(0, STACK_ECHOES).map((c) => take('ECHO', c))
    : [];
  const waitPick = CARDS.WAIT_FOR_IT
    ? rankCandidates(await CARDS.WAIT_FOR_IT.candidates(learner), seen, missRate).find(
        (c) => !used.has(c.ref)
      )
    : undefined;
  const wait = waitPick ? take('WAIT_FOR_IT', waitPick) : null;

  const queues: { kind: PlayKind; items: Candidate[] }[] = [];
  for (const [kind, def] of Object.entries(CARDS) as [PlayKind, CardDef][]) {
    if (kind === 'ECHO' || kind === 'WAIT_FOR_IT') continue;
    queues.push({ kind, items: rankCandidates(await def.candidates(learner), seen, missRate) });
  }
  const rest: Planned[] = [];
  const room = STACK_SIZE - echoes.length - (wait ? 1 : 0);
  // Round robin across kinds, so every registered kind gets a place.
  while (rest.length < room && queues.some((q) => q.items.length > 0)) {
    for (const q of queues) {
      let c = q.items.shift();
      while (c && used.has(c.ref)) c = q.items.shift();
      if (c && rest.length < room) rest.push(take(q.kind, c));
    }
  }

  const cards: Planned[] = [...echoes, ...rest];
  if (wait) cards.splice(Math.min(WAIT_POSITION - 1, cards.length), 0, wait);
  return Promise.all(cards.map((c) => built(c.kind, c)));
}

async function readStack(id: string): Promise<StackDTO> {
  const deal = await prisma.stackDeal.findUniqueOrThrow({
    where: { id },
    include: {
      prompts: {
        orderBy: { position: 'asc' },
        select: {
          id: true,
          kind: true,
          position: true,
          issuedAt: true,
          answeredAt: true,
          correct: true,
          late: true,
          skillId: true,
        },
      },
    },
  });
  return {
    id: deal.id,
    day: dayKey(deal.day),
    cards: deal.prompts.map((p) => ({
      promptId: p.id,
      kind: p.kind,
      position: p.position ?? 0,
      state: p.answeredAt ? 'answered' : p.issuedAt ? 'open' : 'new',
      ...(p.answeredAt ? { correct: p.correct ?? false, late: p.late ?? false } : {}),
    })),
    ...(deal.finishedAt ? { recap: await recapOf(prisma, deal.prompts) } : {}),
  };
}

/** Today's Stack, dealt on first call. One per learner per play day, also under concurrent calls. */
export async function getOrDealStack(userId: string): Promise<StackDTO> {
  const now = new Date();
  const day = playDay(now);
  const key = { userId_day: { userId, day } };
  const found = await prisma.stackDeal.findUnique({ where: key, select: { id: true } });
  if (found) return readStack(found.id);

  // Built outside the transaction (reads only), so the lock is held briefly.
  const cards = await planDeal(userId, now);
  const id = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const again = await tx.stackDeal.findUnique({ where: key, select: { id: true } });
    if (again) return again.id;
    const deal = await tx.stackDeal.create({ data: { userId, day }, select: { id: true } });
    await tx.playPrompt.createMany({
      data: cards.map((c, i) => ({
        userId,
        kind: c.kind,
        ref: c.ref,
        variant: c.variant,
        skillId: c.skillId,
        dealId: deal.id,
        position: i + 1,
        day,
        payload: c.payload,
        answer: c.answer,
        windowMs: c.windowMs,
      })),
    });
    return deal.id;
  });
  return readStack(id);
}

/** The play home: read only, never deals a Stack. */
export async function readToday(userId: string): Promise<PlayToday> {
  const now = new Date();
  const day = playDay(now);
  const [profile, deal, earned, echoes] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId }, select: { calmMode: true } }),
    prisma.stackDeal.findUnique({
      where: { userId_day: { userId, day } },
      select: { finishedAt: true, prompts: { select: { answeredAt: true } } },
    }),
    practiceEarned(prisma, userId, now),
    CARDS.ECHO ? learnerOf(userId, now).then((l) => CARDS.ECHO!.candidates(l)) : [],
  ]);
  return {
    day: dayKey(day),
    calm: profile?.calmMode ?? false,
    practiceXp: { earned, cap: PRACTICE_XP_CAP },
    stack: deal
      ? {
          total: deal.prompts.length,
          answered: deal.prompts.filter((p) => p.answeredAt).length,
          finished: deal.finishedAt !== null,
        }
      : null,
    echoesDue: echoes.length,
  };
}
