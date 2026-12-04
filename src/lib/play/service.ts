import { Prisma, type PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { readOpenNodes } from '@/lib/skills/service';
import { readOneShotSummary } from '@/lib/play/oneshot';
import { DAILY_BUG_XP, dailyBugPuzzle, finishDailyBug } from '@/lib/play/dailybug';
import { SWIPE_FIRST_WIN, SWIPE_REF } from '@/lib/play/cards-sort';
import {
  CARDS,
  type Built,
  type BuildItem,
  type Candidate,
  type CardDef,
  type Learner,
} from '@/lib/play/cards';
import { leastRecent, recordEcho } from '@/lib/play/choice';
import { readDimAndAura } from '@/lib/play/state';
import { afterRankedAnswer } from '@/lib/play/ranked';
import { rankedOf } from '@/lib/play/ranked-rules';
import {
  bestRun,
  CALM_FACTOR,
  dayKey,
  isLate,
  isRelightDay,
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
import { markTyped } from '@/lib/play/stitch';

type Tx = Prisma.TransactionClient;

const DAY_MS = 86_400_000;
const STACK_SIZE = 12;
const STACK_ECHOES = 3;
/** 1-based position of the Wait-for-it card. */
const WAIT_POSITION = 11;
/** How far back the free-play combo looks: a run longer than this reads as this. */
const COMBO_LOOKBACK = 100;
/** Relight cards per node per play day: two full tries at three in a row. */
const RELIGHT_CARDS_PER_DAY = 6;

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
  let open: ReturnType<Learner['openNodes']> | undefined;
  return {
    userId,
    now,
    skillId,
    passed: new Set(rows.map((r) => r.skillId)),
    openNodes: () => (open ??= readOpenNodes(userId)),
  };
}

/** Rows of a Ranked Set carry a `ranked` marker in `answer`; this keeps them out of a query. */
const notRanked = { answer: { path: ['ranked'], equals: Prisma.AnyNull } } satisfies Prisma.PlayPromptWhereInput;

/**
 * Refs dealt in the last 7 days, and each node's miss rate over the last 30, counted in SQL.
 * Ranked prompts count here on purpose: a ranked question rests from free play for 7 days and its miss feeds the weighting.
 */
async function history(userId: string, now: Date) {
  const [recent, answers] = await Promise.all([
    prisma.playPrompt.groupBy({
      by: ['ref'],
      where: { userId, createdAt: { gte: new Date(now.getTime() - 7 * DAY_MS) } },
    }),
    prisma.playPrompt.groupBy({
      by: ['skillId', 'correct'],
      where: {
        userId,
        createdAt: { gte: new Date(now.getTime() - 30 * DAY_MS) },
        skillId: { not: null },
        correct: { not: null },
      },
      _count: { _all: true },
    }),
  ]);
  const seen = new Set(recent.map((r) => r.ref));
  const tally = new Map<string, { n: number; miss: number }>();
  for (const r of answers) {
    if (!r.skillId) continue;
    const t = tally.get(r.skillId) ?? { n: 0, miss: 0 };
    t.n += r._count._all;
    if (r.correct === false) t.miss += r._count._all;
    tally.set(r.skillId, t);
  }
  const missRate = new Map([...tally].map(([id, t]) => [id, t.miss / t.n]));
  return { seen, missRate };
}

type Planned = Candidate & { kind: PlayKind };

type BuiltCard = Planned & Built & { variant: number };

/** Build every card, one `build` call per kind, keeping the order. */
async function buildAll(cards: Planned[]): Promise<BuiltCard[]> {
  const out: BuiltCard[] = [];
  await Promise.all(
    [...new Set(cards.map((c) => c.kind))].map(async (kind) => {
      const at = cards.flatMap((c, i) => (c.kind === kind ? [i] : []));
      const items: BuildItem[] = at.map((i) => ({ ref: cards[i].ref, variant: randomVariant() }));
      const built = await cardOf(kind).build(items);
      at.forEach((i, j) => (out[i] = { ...cards[i], variant: items[j].variant, ...built[j] }));
    })
  );
  return out;
}

// ── Free play ───────────────────────────────────────────────────────────────

/** Store one built card as a free-play prompt. */
async function storeFree(
  userId: string,
  kind: PlayKind,
  card: Built & { ref: string; variant: number; skillId: string | null },
  now: Date,
  db: Tx | PrismaClient = prisma
): Promise<IssuedPrompt> {
  const { id } = await db.playPrompt.create({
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

/**
 * The same Parsons item once more, untimed, after a miss. Only for the learner's
 * own card, answered wrong in today's play day, that is not itself a retry and
 * has none yet, or whose retry is still unanswered (the same retry is returned).
 * Anything else is a 409, so a stranger's id says nothing.
 */
export async function issueRetry(userId: string, promptId: string): Promise<IssuedPrompt> {
  const now = new Date();
  const none = () => conflict('There is no retry for this card.');
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId); // two quick taps cannot both pass the check below
    const p = await tx.playPrompt.findFirst({
      where: { id: promptId, userId, kind: 'PARSONS', correct: false },
    });
    if (!p || !p.answeredAt || p.answeredAt < playDayStart(now)) throw none();
    if ((p.answer as { retry?: boolean }).retry) throw none();
    const again = await tx.playPrompt.findFirst({
      where: { userId, kind: 'PARSONS', answer: { path: ['retryOf'], equals: p.id } },
      select: { id: true, answeredAt: true },
    });
    // Asking again for a retry that is still unanswered hands back the same one, so a lost id can be found.
    if (again) {
      if (again.answeredAt) throw none();
      return { promptId: again.id };
    }
    const variant = randomVariant();
    const [card] = await cardOf('PARSONS').build([{ ref: p.ref, variant, retry: { of: p.id } }]);
    return storeFree(userId, 'PARSONS', { ...card, ref: p.ref, variant, skillId: p.skillId }, now, tx);
  });
}

/**
 * A short swipe round for a learner who has not finished onboarding, whatever their
 * nodes. The stored answer carries a `firstWin` marker, so asking again hands back
 * the same round while it is unanswered, and a played round is a 409 for good.
 */
async function issueFirstWin(userId: string): Promise<IssuedPrompt> {
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId); // two quick asks cannot both make a round
    const profile = await tx.userProfile.findUnique({
      where: { userId },
      select: { onboardingCompleted: true },
    });
    if (profile?.onboardingCompleted) throw conflict('The first win is only for new learners.');
    const again = await tx.playPrompt.findFirst({
      where: { userId, kind: 'SWIPE_SORT', answer: { path: ['firstWin'], equals: true } },
      select: { id: true, answeredAt: true },
    });
    if (again) {
      if (again.answeredAt) throw conflict('The first win was already played.');
      return { promptId: again.id };
    }
    const variant = randomVariant();
    const [card] = await cardOf('SWIPE_SORT').build([
      { ref: SWIPE_REF, variant, size: SWIPE_FIRST_WIN },
    ]);
    const answer = { ...(card.answer as object), firstWin: true };
    return storeFree(userId, 'SWIPE_SORT', { ...card, answer, ref: SWIPE_REF, variant, skillId: null }, new Date(), tx);
  });
}

/**
 * An Echo for a dim node that is not due, on an IST Sunday only. The stored answer
 * carries a `relight` marker, so the answer moves just the run and the dim mark and
 * pays nothing. Asking again while one is unanswered hands back the same card.
 */
async function issueRelight(userId: string, skillId: string): Promise<IssuedPrompt> {
  const now = new Date();
  if (!isRelightDay(now)) throw conflict('Relight rounds are open on Sundays.');
  const mem = await prisma.nodeMemory.findFirst({
    where: {
      userId,
      skillId,
      dimmedAt: { not: null },
      skill: { retiredAt: null, progress: { some: { userId, completedAt: { not: null } } } },
    },
    select: { dueAt: true },
  });
  if (!mem) throw conflict('That node is not dim.');
  // A node still due gets its scheduled echo, so a relight can never skip it.
  if (mem.dueAt <= now) return issuePrompt(userId, 'ECHO', { skill: skillId });
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId); // two quick asks cannot both make a card
    const open = await tx.playPrompt.findFirst({
      where: { userId, skillId, kind: 'ECHO', answeredAt: null, day: playDay(now), answer: { path: ['relight'], equals: true } },
      select: { id: true },
    });
    if (open) return { promptId: open.id };
    // Each answered card shows its explanation, so the day's cards per node are capped.
    const made = await tx.playPrompt.count({
      where: { userId, skillId, kind: 'ECHO', day: playDay(now), answer: { path: ['relight'], equals: true } },
    });
    if (made >= RELIGHT_CARDS_PER_DAY) throw conflict('That is enough relight rounds for today.');
    const [pick] = await leastRecent(userId, [skillId], tx);
    if (!pick) throw conflict('Nothing to practise here yet.');
    const variant = randomVariant();
    const [card] = await cardOf('ECHO').build([{ ref: pick.ref, variant }]);
    const answer = { ...(card.answer as object), relight: true };
    return storeFree(userId, 'ECHO', { ...card, answer, ref: pick.ref, variant, skillId }, now, tx);
  });
}

/** One standalone card of `kind` (an Echo only for a node that is due, or a dim one with `relight`). */
export async function issuePrompt(
  userId: string,
  kind: PlayKind,
  opts: { skill?: string; retryOf?: string; firstWin?: boolean; relight?: boolean } = {}
): Promise<IssuedPrompt> {
  if (opts.retryOf) return issueRetry(userId, opts.retryOf);
  if (opts.relight && opts.skill) return issueRelight(userId, opts.skill);
  if (opts.firstWin) return issueFirstWin(userId);
  const skillId = opts.skill;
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
  const [card] = await buildAll([{ kind, ...pick }]);
  return storeFree(userId, kind, card, now);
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
    windowMs: p.windowMs,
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
  // A typed Stitch answer is marked by AI first: no transaction may stay open during that call.
  const typed = await markTyped(userId, id, raw);
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const p = await tx.playPrompt.findFirst({ where: { id, userId } });
    if (!p) throw notFound('Card not found');
    const def = cardOf(p.kind);
    if (p.answeredAt) return resultOf(tx, p, def);
    if (!p.issuedAt) throw conflict('Open the card before answering it.');

    const response = typed ?? def.response.parse(raw);
    const now = new Date();
    // The Daily Bug: a stored marker, so a card from yesterday is refused and today's pays 5.
    const dailyId = (p.answer as { daily?: unknown }).daily;
    const daily = typeof dailyId === 'string' ? await dailyBugPuzzle(tx, dailyId, now) : null;
    const { correct } = def.grade(p.answer, response);
    const late = isLate(p.issuedAt, p.windowMs, now);

    // An item pays once a play day under any kind (refs are unique across kinds).
    // A retry pays the retry XP once, judged by the missed card it points to, not by
    // the day it is answered on. A normal card dealt again after a miss pays nothing.
    const retryOf = (p.answer as { retryOf?: unknown }).retryOf;
    const relight = (p.answer as { relight?: boolean }).relight === true;
    let xp = 0;
    // A relight round is not due, and a ranked answer is rank, not XP: neither pays.
    const ranked = rankedOf(p.answer);
    if (relight || ranked) xp = 0;
    else if (correct && typeof retryOf === 'string') {
      const original = await tx.playPrompt.findFirst({
        where: { id: retryOf, userId, correct: false },
        select: { id: true },
      });
      xp = original ? (def.retryXp ?? 0) : 0;
    } else if (correct) {
      const earlier = await tx.playPrompt.count({
        where: { userId, ref: p.ref, answeredAt: { gte: playDayStart(now) }, ...notRanked },
      });
      xp = earlier === 0 ? (daily ? DAILY_BUG_XP : def.xp) : 0;
    }
    // A ranked answer writes no activity row either: no cap use, no streak.
    const paid = ranked
      ? 0
      : (
          await awardPractice(tx, userId, {
            action: daily ? 'play.dailybug' : `play.${p.kind.toLowerCase()}`,
            xp,
            details: { promptId: p.id },
          })
        ).paid;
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
    if (daily) await finishDailyBug(tx, daily, userId, correct, paid, now);
    if (p.kind === 'ECHO' && p.skillId)
      await recordEcho(tx, userId, p.skillId, response, correct, now, relight);
    if (ranked) await afterRankedAnswer(tx, userId, ranked, now);
    return resultOf(tx, saved, def);
  });
}

type PromptRow = Prisma.PlayPromptGetPayload<object>;

/** The result of an answered card, as of its answer. */
async function resultOf(tx: Tx, p: PromptRow, def: CardDef): Promise<AnswerResult> {
  const now = new Date();
  const { reveal } = def.grade(p.answer, def.response.parse(p.response));
  const select = { answeredAt: true, correct: true, late: true, skillId: true } as const;
  // A deal's cards (at most 12), or the day's most recent free-play answers.
  const siblings = p.dealId
    ? await tx.playPrompt.findMany({
        where: { dealId: p.dealId },
        orderBy: [{ answeredAt: 'asc' }, { id: 'asc' }],
        select,
      })
    : (
        await tx.playPrompt.findMany({
          where: {
            userId: p.userId,
            dealId: null,
            day: p.day,
            ...notRanked, // a ranked answer neither extends nor breaks a combo, nor shrinks the window
            answeredAt: { not: null, lte: p.answeredAt! },
          },
          orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
          take: COMBO_LOOKBACK,
          select,
        })
      ).reverse();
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
 * card at position 11, the rest alternating a QUIZ card and an authored card
 * (the authored kinds taking turns), each kind ranked by freshness and
 * weakness, no ref twice. Shorter when less is available.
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
    // DUET and STITCH are free-play only: the Stack has no screen for them yet.
    if (kind === 'ECHO' || kind === 'WAIT_FOR_IT' || kind === 'DUET' || kind === 'STITCH') continue;
    queues.push({ kind, items: rankCandidates(await def.candidates(learner), seen, missRate) });
  }
  const next = (q: { kind: PlayKind; items: Candidate[] }) => {
    let c = q.items.shift();
    while (c && used.has(c.ref)) c = q.items.shift();
    return c ? take(q.kind, c) : undefined;
  };
  const quiz = queues.filter((q) => q.kind === 'QUIZ');
  const authored = queues.filter((q) => q.kind !== 'QUIZ');
  let turn = 0;
  const nextAuthored = () => {
    for (let tried = 0; tried < authored.length; tried++) {
      const c = next(authored[turn++ % authored.length]);
      if (c) return c;
    }
    return undefined;
  };
  const nextQuiz = () => (quiz[0] ? next(quiz[0]) : undefined);

  const rest: Planned[] = [];
  const room = STACK_SIZE - echoes.length - (wait ? 1 : 0);
  // Every other card is a QUIZ card; either side fills in when the other runs dry.
  while (rest.length < room) {
    const c =
      rest.length % 2 === 0 ? (nextQuiz() ?? nextAuthored()) : (nextAuthored() ?? nextQuiz());
    if (!c) break;
    rest.push(c);
  }

  const cards: Planned[] = [...echoes, ...rest];
  if (wait) cards.splice(Math.min(WAIT_POSITION - 1, cards.length), 0, wait);
  return buildAll(cards);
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
  // Nothing to deal is not stored, so the Stack appears as soon as there is something.
  if (cards.length === 0) return { id: null, day: dayKey(day), cards: [] };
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

/** The play home: never deals a Stack, but it creates missing echo rows and today's One-Shot row. */
export async function readToday(userId: string): Promise<PlayToday> {
  const now = new Date();
  const day = playDay(now);
  const [profile, deal, earned, echoes, oneShot] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId }, select: { calmMode: true } }),
    prisma.stackDeal.findUnique({
      where: { userId_day: { userId, day } },
      select: { finishedAt: true, prompts: { select: { answeredAt: true } } },
    }),
    practiceEarned(prisma, userId, now),
    CARDS.ECHO ? learnerOf(userId, now).then((l) => CARDS.ECHO!.candidates(l)) : [],
    readOneShotSummary(userId),
  ]);
  // After the echo read above, which counts the overdue lapses this reads.
  const state = await readDimAndAura(userId);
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
    oneShot,
    ...state,
    relightOpen: isRelightDay(now),
  };
}
