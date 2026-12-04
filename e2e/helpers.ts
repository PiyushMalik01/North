import { expect, type Browser, type Page } from '@playwright/test';
import { Client } from 'pg';

/** Seeded accounts. See `prisma/seeds/users.ts` and the SEED_ variables. */
export const STUDENT_EMAIL = 'rohan@north.dev';
export const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@north.dev';

/** Saved sessions, written by `auth.setup.ts` and never committed. */
export const STUDENT_SESSION = 'e2e/.auth/student.json';
export const ADMIN_SESSION = 'e2e/.auth/admin.json';

function password(): string {
  const value = process.env.SEED_PASSWORD;
  if (!value)
    throw new Error(
      'SEED_PASSWORD is not set. It is the password the seed gave the demo accounts.'
    );
  return value;
}

export async function signIn(page: Page, email: string): Promise<void> {
  // Sign-ins are counted per account and per address; repeated local runs must not lock this one out.
  await clearSignInLimits([email]);
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password());
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

/** Fails the test if the page is wider than the screen. */
export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflows, 'the page scrolls sideways').toBe(false);
}

/** Collects browser errors so a test can assert there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/**
 * Insert one practice submission for the student and return a function that removes it.
 * Rows are written directly because the CI browser job has no code runner.
 */
export async function insertStudentSubmission(
  challengeId: string,
  language: string,
  source: string
): Promise<() => Promise<void>> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: string }>('SELECT id FROM "User" WHERE email = $1', [
      STUDENT_EMAIL,
    ]);
    const userId = rows[0]?.id;
    if (!userId) throw new Error(`Seeded student ${STUDENT_EMAIL} not found`);
    const id = `e2e-history-${Date.now()}`;
    await client.query(
      `INSERT INTO "CodeSubmission" (id, "userId", "challengeId", source, fingerprint, language, passed, "passedCount", total)
       VALUES ($1, $2, $3, $4, '{}', $5, false, 1, 3)`,
      [id, userId, challengeId, source, language]
    );
    return async () => {
      const c = new Client({ connectionString: process.env.DATABASE_URL });
      await c.connect();
      try {
        await c.query('DELETE FROM "CodeSubmission" WHERE id = $1', [id]);
      } finally {
        await c.end();
      }
    };
  } finally {
    await client.end();
  }
}

/**
 * Forget the student's skill test attempts, so a test can start one from
 * nothing. Safe to call before and after: the suite only ever runs against a
 * local database (see playwright.config.ts).
 */
export async function forgetStudentAttempts(): Promise<void> {
  // Plain SQL through pg: the generated Prisma client is an ES module, which
  // Playwright's loader cannot import on every Node version.
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: string }>('SELECT id FROM "User" WHERE email = $1', [
      STUDENT_EMAIL,
    ]);
    const userId = rows[0]?.id;
    if (!userId) throw new Error(`Seeded student ${STUDENT_EMAIL} not found`);
    await client.query('DELETE FROM "AssessmentAttempt" WHERE "userId" = $1', [userId]);
    // Starting a test is rate limited per learner; a re-run must not spend that budget.
    await client.query('DELETE FROM "RateLimitWindow" WHERE key LIKE $1', [
      `assessments:start:${userId}%`,
    ]);
  } finally {
    await client.end();
  }
}

export interface Learner {
  id: string;
  email: string;
  name: string;
}

async function withDb<T>(run: (db: Client) => Promise<T>): Promise<T> {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    return await run(db);
  } finally {
    await db.end();
  }
}

/**
 * Fresh, onboarded learners with the seeded student's password. `tag` makes the
 * ids, emails and names unique to one test, so a crashed or repeated run never
 * touches another's rows. Each name is one distinct word plus the tag, so a
 * search for the whole name finds exactly that learner.
 */
export async function createLearners(tag: string, words: string[]): Promise<Learner[]> {
  const learners = words.map((word) => ({
    id: `e2e-${word.toLowerCase()}-${tag}`,
    email: `e2e-${word.toLowerCase()}-${tag}@north.dev`,
    name: `${word} ${tag}`,
  }));
  await withDb(async (db) => {
    for (const l of learners) {
      await db.query(
        `INSERT INTO "User" (id, email, name, password, "updatedAt")
         SELECT $1, $2, $3, password, now() FROM "User" WHERE email = $4`,
        [l.id, l.email, l.name, STUDENT_EMAIL]
      );
      await db.query(
        `INSERT INTO "UserProfile" (id, "userId", "onboardingCompleted", "updatedAt") VALUES ($1, $1, true, now())`,
        [l.id]
      );
    }
  });
  return learners;
}

/** Removes the learners, everything of theirs the huddle keeps, and their rate limit windows. */
export async function forgetLearners(learners: Learner[]): Promise<void> {
  const ids = learners.map((l) => l.id);
  await withDb(async (db) => {
    // A community or group outlives its owner (the owner is set to null), so delete them first.
    await db.query('DELETE FROM "Community" WHERE "ownerId" = ANY($1)', [ids]);
    // Only threads whose every participant is one of these learners: never a chat shared with anyone else.
    await db.query(
      `DELETE FROM "Thread" t WHERE EXISTS (SELECT 1 FROM "ThreadParticipant" p WHERE p."threadId" = t.id)
         AND NOT EXISTS (SELECT 1 FROM "ThreadParticipant" p WHERE p."threadId" = t.id AND p."userId" <> ALL($1))`,
      [ids]
    );
    await db.query('DELETE FROM "User" WHERE id = ANY($1)', [ids]);
    for (const id of ids) await db.query('DELETE FROM "RateLimitWindow" WHERE key LIKE $1', [`%:${id}`]);
    // Sign-ins are counted per email and per caller address; every test signs in a few times from this one address.
    await db.query('DELETE FROM "RateLimitWindow" WHERE key = ANY($1) OR key LIKE $2', [
      learners.map((l) => `signin:e:${l.email}`),
      'signin:ip:%',
    ]);
  });
}

/** A second browser session for another learner, at the same width as the test's page. */
export async function learnerPage(browser: Browser, like: Page, email: string): Promise<Page> {
  const context = await browser.newContext({ viewport: like.viewportSize() });
  const page = await context.newPage();
  await signIn(page, email);
  return page;
}

/**
 * A community owned by `owner` that every learner in `members` has joined.
 * `forgetLearners` removes it with its posts, comments and reports.
 */
export async function seedCommunity(owner: Learner, members: Learner[], name: string): Promise<string> {
  const id = `e2e-community-${owner.id}`;
  await withDb(async (db) => {
    await db.query(
      `INSERT INTO "Community" (id, slug, name, description, "ownerId") VALUES ($1, $2, $3, 'A community made by a browser test.', $4)`,
      [id, name.toLowerCase().replace(/\s+/g, '-'), name, owner.id]
    );
    for (const m of members) {
      await db.query(`INSERT INTO "Membership" (id, "userId", "communityId") VALUES ($1, $2, $3)`, [
        `e2e-member-${id}-${m.id}`,
        m.id,
        id,
      ]);
    }
  });
  return id;
}

/** A post by `author` in a community made by `seedCommunity`. Returns its id. */
export async function seedPost(communityId: string, author: Learner, title: string, body: string): Promise<string> {
  const id = `e2e-post-${author.id}-${Math.random().toString(36).slice(2, 8)}`;
  await withDb((db) =>
    db.query(`INSERT INTO "Post" (id, "communityId", "authorId", title, body) VALUES ($1, $2, $3, $4, $5)`, [
      id,
      communityId,
      author.id,
      title,
      body,
    ])
  );
  return id;
}

export async function seedComment(postId: string, author: Learner, body: string): Promise<string> {
  const id = `e2e-comment-${author.id}-${Math.random().toString(36).slice(2, 8)}`;
  await withDb((db) =>
    db.query(`INSERT INTO "Comment" (id, "postId", "authorId", body) VALUES ($1, $2, $3, $4)`, [
      id,
      postId,
      author.id,
      body,
    ])
  );
  return id;
}

/** An automatic report, as the first pass files it: no reporter, and a note. */
export async function seedAutoReport(postId: string, note: string): Promise<void> {
  await withDb((db) =>
    db.query(
      `INSERT INTO "Report" (id, "postId", reason, note) VALUES ($1, $2, 'SPAM', $3)`,
      [`e2e-report-${postId}`, postId, note]
    )
  );
}

export async function socialPoints(learner: Learner): Promise<number> {
  return withDb(async (db) => {
    const { rows } = await db.query<{ socialPoints: number }>(`SELECT "socialPoints" FROM "User" WHERE id = $1`, [
      learner.id,
    ]);
    return rows[0].socialPoints;
  });
}

/** The seeded North note and video lessons of the root skill. */
export const NOTE_LESSON = { slug: 'web-platform', key: 'north-note' };
export const VIDEO_LESSON = { slug: 'web-platform', key: 'video-1' };

export interface LessonFacts {
  id: string;
  modelAnswer: string | null;
  checkpoint: { options: string[]; answerIndex: number } | null;
}

/** What the seed wrote for one lesson, so a test knows the right answer without hard-coding it. */
export async function lessonFacts(slug: string, key: string): Promise<LessonFacts> {
  return withDb(async (db) => {
    const { rows } = await db.query<{
      id: string;
      modelAnswer: string | null;
      options: string[] | null;
      answerIndex: number | null;
    }>(
      `SELECT c.id, c."modelAnswer", cp.options, cp."answerIndex"
         FROM "LearningContent" c
         JOIN "SkillNode" s ON s.id = c."skillId"
         LEFT JOIN "LessonCheckpoint" cp ON cp."contentId" = c.id
        WHERE s.slug = $1 AND c.key = $2`,
      [slug, key]
    );
    const row = rows[0];
    if (!row) throw new Error(`Seeded lesson ${slug}/${key} not found`);
    return {
      id: row.id,
      modelAnswer: row.modelAnswer,
      checkpoint:
        row.options && row.answerIndex !== null
          ? { options: row.options, answerIndex: row.answerIndex }
          : null,
    };
  });
}

/**
 * Forget the student's checkpoint answers, explanations and feedback for one
 * lesson, so a test can answer it again. Each of those rows is unique per
 * learner and lesson, so a re-run would otherwise see the last run's answer.
 */
export async function forgetLessonPractice(lessonId: string): Promise<void> {
  await withDb(async (db) => {
    const { rows } = await db.query<{ id: string }>('SELECT id FROM "User" WHERE email = $1', [
      STUDENT_EMAIL,
    ]);
    const userId = rows[0]?.id;
    if (!userId) throw new Error(`Seeded student ${STUDENT_EMAIL} not found`);
    await db.query(
      `DELETE FROM "CheckpointAnswer" WHERE "userId" = $1
         AND "checkpointId" IN (SELECT id FROM "LessonCheckpoint" WHERE "contentId" = $2)`,
      [userId, lessonId]
    );
    await db.query('DELETE FROM "LessonExplanation" WHERE "userId" = $1 AND "contentId" = $2', [
      userId,
      lessonId,
    ]);
    await db.query('DELETE FROM "LessonFeedback" WHERE "userId" = $1 AND "contentId" = $2', [
      userId,
      lessonId,
    ]);
  });
}

/**
 * Give a learner something to practise: `count` practice questions on one skill
 * and that skill passed three days ago (so an echo is due). The questions are
 * removed by `forgetPractice`; the pass goes with the learner.
 */
export async function seedPractice(learner: Learner, count: number): Promise<void> {
  await withDb(async (db) => {
    const { rows } = await db.query<{ id: string }>('SELECT id FROM "SkillNode" ORDER BY id LIMIT 1');
    const skillId = rows[0]?.id;
    if (!skillId) throw new Error('The seed has no skill node');
    for (let i = 0; i < count; i++) {
      await db.query(
        `INSERT INTO "Question" (id, key, "skillId", kind, prompt, options, "answerIndex", explanation, practice, "updatedAt")
         VALUES ($1, $1, $2, 'QUIZ', $3, ARRAY['alpha','beta','gamma','delta'], 1, 'Because beta.', true, now())`,
        [`e2e-play-${learner.id}-${i}`, skillId, `Practice question ${i + 1}?`]
      );
    }
    await db.query(
      `INSERT INTO "UserSkillProgress" (id, "userId", "skillId", status, "completedAt", "updatedAt")
       VALUES ($1, $2, $3, 'COMPLETED', now() - interval '3 days', now())`,
      [`e2e-play-pass-${learner.id}`, learner.id, skillId]
    );
  });
}

/** Removes the practice questions `seedPractice` made for these learners, and nobody else's. */
export async function forgetPractice(learners: Learner[]): Promise<void> {
  await withDb((db) =>
    db.query('DELETE FROM "Question" WHERE key LIKE ANY($1)', [learners.map((l) => `e2e-play-${l.id}-%`)])
  );
}

/** Opens the JavaScript node for a learner by clearing every other node (the pass goes with the learner). */
export async function openJavaScript(learner: Learner): Promise<void> {
  await withDb((db) =>
    db.query(
      `INSERT INTO "UserSkillProgress" (id, "userId", "skillId", status, "completedAt", "updatedAt")
       SELECT 'e2e-js-' || $1 || '-' || n.id, $1, n.id, 'COMPLETED', now(), now()
       FROM "SkillNode" n WHERE n.slug <> 'js-modern'
       ON CONFLICT DO NOTHING`,
      [learner.id]
    )
  );
}

/** The newest card of `kind` the learner was dealt, with the key the server holds for it. */
export async function newestPrompt(learner: Learner, kind: string): Promise<{ payload: unknown; answer: unknown }> {
  return withDb(async (db) => {
    const { rows } = await db.query(
      'SELECT payload, answer FROM "PlayPrompt" WHERE "userId" = $1 AND kind = $2::"PlayKind" ORDER BY "createdAt" DESC LIMIT 1',
      [learner.id, kind]
    );
    return rows[0];
  });
}

/**
 * Gives some answer to the practice card on screen, by keyboard, whatever its kind.
 * It stops at sending the answer: a confidence (echo) or the verdict comes after.
 */
export async function answerCard(page: Page): Promise<void> {
  const group = page.getByRole('group', { name: 'Current card', exact: true });
  const text = await group.innerText();
  const press = async (key: string, times: number) => {
    for (let i = 0; i < times; i++) await page.keyboard.press(key);
  };
  if (/Valid or error\?/.test(text)) await press('ArrowRight', 8);
  else if (/Does this break\?/.test(text)) {
    await group.getByRole('button', { name: /^Fine/ }).waitFor();
    await press('f', 1);
  } else if (/One line has a bug/.test(text)) {
    await press('Tab', 1); // into the lines
    await press('ArrowDown', 1);
    await press('Enter', 1);
  } else if (/Use \d+ of these/.test(text)) {
    const use = Number(/Use (\d+) of these/.exec(text)?.[1]);
    await group.getByRole('list', { name: 'Lines to place' }).getByRole('button').first().focus();
    await press('Enter', use);
    await group.getByRole('button', { name: 'Check my order' }).click();
  } else if (/Call \d+ of|Choose a lane/.test(text)) {
    await press('1', 5);
    if (/Choose a lane/.test(text)) await group.getByRole('button', { name: 'Check my answers' }).click();
  } else if (/pattern match it|Tick every/.test(text)) {
    if (/Tick every/.test(text)) await group.getByRole('button', { name: 'Check my answers' }).click();
    else await press('m', 16);
  } else await press('1', 1);
}

/** Forgets the sign-in counters of these accounts, and of this machine's address: only ever a local database. */
export async function clearSignInLimits(emails: string[]): Promise<void> {
  await withDb((db) =>
    db.query('DELETE FROM "RateLimitWindow" WHERE key = ANY($1) OR key LIKE $2', [
      emails.map((e) => `signin:e:${e}`),
      'signin:ip:%',
    ])
  );
}

/** The database's IST today and yesterday, asked once, so every expectation and row in a test agrees. */
export async function istDays(): Promise<{ today: string; yesterday: string }> {
  return withDb(async (db) => {
    const { rows } = await db.query<{ today: string; yesterday: string }>(
      `SELECT d::text AS today, (d - 1)::text AS yesterday
         FROM (SELECT ((now() AT TIME ZONE 'UTC') + interval '5 hours 30 minutes')::date AS d) t`
    );
    return rows[0];
  });
}

/**
 * Gives a learner a streak state, active now, and one `streak.freeze` row for `frozenDay` when
 * given. The learner is deleted by `forgetLearners`, which removes these rows with it.
 */
export async function giveStreak(
  learner: Learner,
  state: { streak: number; longest: number; freezes: number; frozenDay?: string }
): Promise<void> {
  await withDb(async (db) => {
    await db.query(
      `UPDATE "UserProfile" SET "dayStreak" = $2, "longestStreak" = $3, "streakFreezes" = $4, "lastActiveDate" = now()
        WHERE "userId" = $1`,
      [learner.id, state.streak, state.longest, state.freezes]
    );
    if (state.frozenDay) {
      await db.query(
        `INSERT INTO "ActivityLog" (id, "userId", action, details, "xpEarned") VALUES ($1, $2, 'streak.freeze', $3, 0)`,
        [`${learner.id}-freeze`, learner.id, JSON.stringify({ day: state.frozenDay })]
      );
    }
  });
}

/** Marks one skill proven for a learner: a completed node and a passed skill test scored 80 of 100 (Aura 8). */
export async function giveProof(learner: Learner): Promise<void> {
  await withDb(async (db) => {
    const { rows } = await db.query<{ skillId: string; id: string }>(
      `SELECT a."skillId", a.id FROM "Assessment" a JOIN "SkillNode" n ON n.id = a."skillId"
        WHERE a.type = 'SKILL' AND n."retiredAt" IS NULL ORDER BY a.id LIMIT 1`
    );
    if (!rows[0]) throw new Error('No seeded skill test to prove');
    await db.query(
      `INSERT INTO "UserSkillProgress" (id, "userId", "skillId", status, "completedAt", "updatedAt")
       VALUES ($1, $2, $3, 'COMPLETED', now(), now())`,
      [`${learner.id}-proof`, learner.id, rows[0].skillId]
    );
    await db.query(
      `INSERT INTO "AssessmentResult" (id, "userId", "assessmentId", score, "maxScore", "timeSpent", passed)
       VALUES ($1, $2, $3, 80, 100, 60, true)`,
      [`${learner.id}-result`, learner.id, rows[0].id]
    );
  });
}

/**
 * Dims the skill `seedPractice` passed: a recall row with `dimmedAt` set. The pass was three days ago, so
 * `due` false puts the next echo days away (a relight card is a standalone one) and `due` true makes it
 * due now. Returns the node's name and slug. The row goes with the learner.
 */
export async function dimPassedSkill(
  learner: Learner,
  opts: { run?: number; due?: boolean; recalled?: boolean } = {}
): Promise<{ name: string; slug: string }> {
  return withDb(async (db) => {
    const { rows } = await db.query<{ id: string; name: string; slug: string }>(
      'SELECT id, name, slug FROM "SkillNode" ORDER BY id LIMIT 1'
    );
    const node = rows[0];
    await db.query(
      `INSERT INTO "NodeMemory" (id, "userId", "skillId", box, "dueAt", lapses, "lastRecalledAt", "dimmedAt", "rightInARow", "updatedAt")
       VALUES ($1, $2, $3, 0, now() + ($4 || ' hours')::interval, 2, CASE WHEN $6::boolean THEN now() - interval '9 days' END, now() - interval '1 day', $5, now())`,
      [`e2e-dim-${learner.id}`, learner.id, node.id, opts.due ? '-1' : '120', opts.run ?? 0, opts.recalled ?? true]
    );
    return { name: node.name, slug: node.slug };
  });
}

export interface TestCollege {
  id: string;
  slug: string;
  name: string;
}
export type College = TestCollege;

/** An APPROVED college for one test, with one email domain. `forgetColleges` removes it with its members and doubts. */
export async function seedCollege(tag: string): Promise<TestCollege> {
  const college = { id: `e2e-college-${tag}`, slug: `e2e-${tag}-college`, name: `E2E ${tag} College` };
  await withDb(async (db) => {
    await db.query(`INSERT INTO "College" (id, slug, name, city, status) VALUES ($1, $2, $3, 'Testville', 'APPROVED')`, [
      college.id,
      college.slug,
      college.name,
    ]);
    await db.query(`INSERT INTO "CollegeDomain" (id, "collegeId", domain) VALUES ($1, $2, $3)`, [
      `e2e-domain-${tag}`,
      college.id,
      `e2e${tag}.test.example.org`,
    ]);
  });
  return college;
}

/** Makes a learner a member of a seeded college. */
export async function seedMember(
  learner: Learner,
  college: TestCollege,
  role: 'STUDENT' | 'TEACHER' | 'COLLEGE_ADMIN' = 'STUDENT',
  status: 'ACTIVE' | 'PENDING' = 'ACTIVE'
): Promise<void> {
  await withDb((db) =>
    db.query(
      `INSERT INTO "CollegeMember" (id, "collegeId", "userId", role, status, "verifiedBy", "verifiedAt")
       VALUES ($1, $2, $3, $4::"CollegeRole", $5::"MemberStatus", CASE WHEN $5 = 'ACTIVE' THEN 'PLATFORM_ADMIN'::"MemberVerification" END, CASE WHEN $5 = 'ACTIVE' THEN now() END)`,
      [`e2e-member-${learner.id}`, college.id, learner.id, role, status]
    )
  );
}

/** Removes every college a browser test made for this tag, including one requested through the screen. */
export async function forgetColleges(tag: string): Promise<void> {
  await withDb((db) => db.query('DELETE FROM "College" WHERE slug LIKE $1', [`e2e-${tag}-%`]));
}

/** Challenges are restricted from deleting their college, and events and challenges are the test's own. */
export async function forgetCollege(college: College): Promise<void> {
  await withDb(async (db) => {
    await db.query('DELETE FROM "Event" WHERE "collegeId" = $1', [college.id]);
    await db.query('DELETE FROM "Challenge" WHERE "collegeId" = $1', [college.id]);
    await db.query('DELETE FROM "College" WHERE id = $1', [college.id]);
  });
}

/** A public (or college) event starting `hours` from now. Returns its title. */
export async function seedEvent(
  tag: string,
  opts: { hours?: number; capacity?: number | null; college?: College; kind?: string } = {}
): Promise<string> {
  const title = `E2E Event ${tag}`;
  await withDb((db) =>
    db.query(
      `INSERT INTO "Event" (id, slug, kind, title, host, blurb, tags, "startsAt", capacity, audience, "collegeId")
       VALUES ($1, $1, $2::"EventKind", $3, 'E2E Host', 'An event made by a browser test.', ARRAY['e2e']::text[],
               now() + ($4 || ' hours')::interval, $5, $6::"EventAudience", $7)`,
      [`e2e-ev-${tag}`, opts.kind ?? 'WORKSHOP', title, String(opts.hours ?? 1), opts.capacity ?? null, opts.college ? 'COLLEGE' : 'PUBLIC', opts.college?.id ?? null]
    )
  );
  return title;
}

export async function registerFor(tag: string, learner: Learner): Promise<void> {
  await withDb((db) =>
    db.query(`INSERT INTO "EventRegistration" (id, "eventId", "userId") VALUES ($1, $2, $3)`, [`e2e-reg-${tag}-${learner.id}`, `e2e-ev-${tag}`, learner.id])
  );
}

/** Removes the events a test seeded or created through the screen, whatever their audience. */
export async function forgetEvents(tags: string[]): Promise<void> {
  await withDb((db) => db.query('DELETE FROM "Event" WHERE id = ANY($1)', [tags.map((t) => `e2e-ev-${t}`)]));
}

/** Moves a challenge's deadline into the past, so it is in judging without waiting. */
export async function endChallenge(title: string): Promise<void> {
  await withDb((db) =>
    db.query(`UPDATE "Challenge" SET "opensAt" = now() - interval '2 days', "closesAt" = now() - interval '1 hour' WHERE title = $1`, [title])
  );
}

/** Runs `run` with the seeded student's id; every Section 11 cleanup below starts here. */
async function withStudent(run: (db: Client, userId: string) => Promise<void>): Promise<void> {
  await withDb(async (db) => {
    const { rows } = await db.query<{ id: string }>('SELECT id FROM "User" WHERE email = $1', [STUDENT_EMAIL]);
    if (!rows[0]) throw new Error(`Seeded student ${STUDENT_EMAIL} not found`);
    await run(db, rows[0].id);
  });
}

/** The student follows no subject, and the subject list's rate limit is spent no more. */
export async function forgetStudentSubjects(): Promise<void> {
  await withStudent(async (db, userId) => {
    await db.query('DELETE FROM "UserSubject" WHERE "userId" = $1', [userId]);
    await db.query('DELETE FROM "RateLimitWindow" WHERE key = $1', [`subjects:${userId}`]);
  });
}

/** The student has no past paper attempt, and the paper rate limits are spent no more. */
export async function forgetStudentPaperAttempts(): Promise<void> {
  await withStudent(async (db, userId) => {
    await db.query('DELETE FROM "PaperAttempt" WHERE "userId" = $1', [userId]);
    await db.query('DELETE FROM "RateLimitWindow" WHERE key LIKE $1', [`papers:%:${userId}`]);
  });
}

/** The student has no mock or sprint sitting (any assessment attempt), and their start limits are spent no more. */
export async function forgetStudentSittings(): Promise<void> {
  await forgetStudentAttempts();
  await withStudent(async (db, userId) => {
    await db.query('DELETE FROM "RateLimitWindow" WHERE key = ANY($1)', [
      [`sprint:start:${userId}`, `mocks:start:${userId}`],
    ]);
  });
}

/** Removes every paper a browser test made (slug starts `e2e-`) with its questions and attempts, and the admin edit limit. */
export async function forgetE2ePapers(): Promise<void> {
  await withDb(async (db) => {
    await db.query(`DELETE FROM "Paper" WHERE slug LIKE 'e2e-%'`);
    await db.query(`DELETE FROM "RateLimitWindow" WHERE key LIKE 'admin-papers:%'`);
  });
}

/**
 * Marks the student's `insertStudentSubmission` rows for one challenge as passed (that helper writes a
 * failed one), and spends none of the roast limit. The rows go when their remover runs.
 */
export async function passStudentSubmissions(challengeId: string): Promise<void> {
  await withStudent(async (db, userId) => {
    await db.query(
      `UPDATE "CodeSubmission" SET passed = true, "passedCount" = total
        WHERE "userId" = $1 AND "challengeId" = $2 AND id LIKE 'e2e-history-%'`,
      [userId, challengeId]
    );
    await db.query('DELETE FROM "RateLimitWindow" WHERE key = $1', [`roast:${userId}`]);
  });
}

/** A published subject owned by a seeded college, for a test that needs one to exist. Removed by `forgetCollegeContent`. */
export async function seedCollegeTree(college: TestCollege, name: string): Promise<void> {
  await withDb((db) =>
    db.query(
      `INSERT INTO "SkillTree" (id, slug, name, description, category, kind, "ownerType", "collegeId", published, "updatedAt")
       VALUES ($1, $2, $3, 'A subject made by a browser test.', 'Testing', 'SUBJECT', 'COLLEGE', $4, true, now())`,
      [`e2e-tree-${college.slug}`, `${college.slug}-seeded`, name, college.id]
    )
  );
}

/**
 * Removes the subjects and past papers of every college a test made for this tag. Run it before
 * `forgetColleges`: papers go first, then the trees (a tree's college id is a plain column, so the
 * college's own delete does not reach them), whose units and topics go with them.
 */
export async function forgetCollegeContent(tag: string): Promise<void> {
  await withDb(async (db) => {
    const { rows } = await db.query<{ id: string }>('SELECT id FROM "College" WHERE slug LIKE $1', [`e2e-${tag}-%`]);
    const ids = rows.map((r) => r.id);
    await db.query('DELETE FROM "Paper" WHERE "collegeId" = ANY($1)', [ids]);
    await db.query('DELETE FROM "SkillTree" WHERE "collegeId" = ANY($1)', [ids]);
  });
}
