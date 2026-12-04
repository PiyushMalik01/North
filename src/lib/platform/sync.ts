import { toast } from 'sonner';
import type {
  Provider,
  SkillTag,
  Topic,
  Course,
  CourseModule,
  Material,
  Roadmap,
} from '@/data/platform/content';
import type { ProgressSnapshot } from '@/lib/progress/shared';
import type {
  KnownClaim,
  PlacementResult,
  PlacementStart,
  SkillDifficulty,
  SkillNodeDetail,
  SkillTreeDTO,
} from '@/lib/skills/types';
import type { QuestDTO } from '@/lib/quests/rules';

import type {
  AssessmentSummary,
  AttemptDTO,
  CodeVerdict,
  OpenedSection,
  SectionKind,
} from '@/lib/assessments/types';
import type { Language } from '@/lib/grader/languages';

// ─── Response shapes ──────────────────────────────────────────────────────────

interface ContentResponse {
  providers: Provider[];
  topics: Topic[];
  skills: SkillTag[];
  courses: Course[];
  modules: CourseModule[];
  materials: Material[];
  roadmaps: Roadmap[];
}

/** The server's authoritative progress snapshot. Shared with the API so the
 *  two can never drift. */
export type ProgressResponse = ProgressSnapshot;

// ─── Content entity / op types ────────────────────────────────────────────────

type ContentEntity = 'topic' | 'course' | 'material' | 'roadmap';
type ContentOp = 'create' | 'update' | 'delete';

type ContentData =
  | Omit<Topic, 'id'>
  | Partial<Omit<Topic, 'id'>>
  | Omit<Course, 'id'>
  | Partial<Omit<Course, 'id'>>
  | Omit<Material, 'id'>
  | Partial<Omit<Material, 'id'>>
  | Omit<Roadmap, 'id'>
  | Partial<Omit<Roadmap, 'id'>>;

// ─── Progress mutate body ─────────────────────────────────────────────────────

/** No XP field: the server decides every amount. */
type ProgressMutateBody =
  | { op: 'toggleMaterial'; materialId: string }
  | { op: 'completeCourse'; courseId: string };

// ─── Helpers ──────────────────────────────────────────────────────────────────

const BASE = '/api';

interface ErrorBody {
  error?: string;
  fields?: Record<string, string[]>;
}

/** Pull the server's message out of the shared error envelope. */
export async function messageFrom(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as ErrorBody;
    const field = body.fields && Object.values(body.fields)[0]?.[0];
    return field ?? body.error ?? fallback;
  } catch {
    return fallback;
  }
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    // A timeout aborts the fetch and the body read, and lands here like a network error.
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface PostTexts {
  /** Toast when the server refuses. A message in the server's error body wins over it. */
  fail: string;
  /** Toast when the request never arrives. */
  offline: string;
}

/** POST, toasting a refusal or a dropped connection. Null on any failure; `quietStatus` stays silent. */
async function postJson<T>(
  url: string,
  body: unknown,
  texts: PostTexts,
  quietStatus?: number
): Promise<T | null> {
  try {
    const res = await fetch(
      url,
      body === undefined
        ? { method: 'POST' }
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }
    );
    if (!res.ok) {
      if (res.status !== quietStatus) toast.error(await messageFrom(res, texts.fail));
      return null;
    }
    return (await res.json()) as T;
  } catch {
    toast.error(texts.offline);
    return null;
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Fetch the full content library (public).
 * Returns null on failure so the caller can keep what it already had rather
 * than blanking the catalogue on a transient network error.
 */
export async function fetchContent(): Promise<ContentResponse | null> {
  return getJson<ContentResponse>(`${BASE}/content`);
}

interface ContentMutateResult {
  ok: boolean;
  /** The server-generated id, present on a successful create. */
  id?: string;
}

/**
 * Write a content mutation. Awaited, not fire-and-forget: the caller applies
 * the change locally only after the server accepts it, so the CMS can never
 * display an edit that was rejected.
 */
export async function contentMutate(
  entity: ContentEntity,
  op: ContentOp,
  id?: string,
  data?: ContentData
): Promise<ContentMutateResult> {
  const res = await postJson<{ id?: string }>(
    `${BASE}/content`,
    { entity, op, id, data },
    { fail: 'Could not save. The change was not kept.', offline: 'Could not save. You may be offline.' }
  );
  return res ? { ok: true, id: res.id } : { ok: false };
}

/** Fetch the signed-in user's progress. Anonymous callers get real zeroes. */
export async function fetchProgress(): Promise<ProgressResponse | null> {
  return getJson<ProgressResponse>(`${BASE}/progress`);
}

/**
 * Write a progress mutation and return the server's authoritative snapshot.
 * XP is never sent; it is derived server-side from the course being completed.
 */
export async function progressMutate(
  body: ProgressMutateBody
): Promise<ProgressResponse | null> {
  // 401 = signed out; progress is local-only for them, so stay quiet.
  return postJson<ProgressResponse>(
    `${BASE}/progress`,
    body,
    { fail: 'Could not save your progress.', offline: 'Could not save your progress. You may be offline.' },
    401
  );
}

// ─── Skill tree ───────────────────────────────────────────────────────────────

/** Every published tree, with the signed-in learner's state on each node. */
export async function fetchSkillTrees(): Promise<SkillTreeDTO[] | null> {
  const body = await getJson<{ trees: SkillTreeDTO[] }>(`${BASE}/skills/trees`);
  return body?.trees ?? null;
}

/** One node by id or slug, with its lessons and neighbours. */
export async function fetchSkillNode(ref: string): Promise<SkillNodeDetail | null> {
  const body = await getJson<{ node: SkillNodeDetail }>(
    `${BASE}/skills/${encodeURIComponent(ref)}`
  );
  return body?.node ?? null;
}

interface SkillWriteResult {
  node: SkillNodeDetail;
  /** Present when the write could have changed XP. */
  progress?: ProgressResponse;
}

function skillWrite(path: string, body: unknown): Promise<SkillWriteResult | null> {
  return postJson<SkillWriteResult>(`${BASE}/skills/${path}`, body, {
    fail: 'Could not save your progress.',
    offline: 'Could not save your progress. You may be offline.',
  });
}

/** Mark a node started. The server refuses while it is still locked. */
export function startSkill(ref: string): Promise<SkillWriteResult | null> {
  return skillWrite(`${encodeURIComponent(ref)}/start`, {});
}

/** Tick or un-tick one lesson. No XP field: the server decides the amount. */
export function setSkillLesson(
  ref: string,
  contentId: string,
  done: boolean
): Promise<SkillWriteResult | null> {
  return skillWrite(`${encodeURIComponent(ref)}/lessons`, { contentId, done });
}

// ─── Quests ───────────────────────────────────────────────────────────────────

export async function fetchQuests(): Promise<QuestDTO[] | null> {
  const body = await getJson<{ quests: QuestDTO[] }>(`${BASE}/quests`);
  return body?.quests ?? null;
}

/** Claim a reached quest. No body: the server knows the reward. */
export async function claimQuestReward(key: string): Promise<ProgressResponse | null> {
  const res = await postJson<{ progress: ProgressResponse }>(
    `${BASE}/quests/${encodeURIComponent(key)}/claim`,
    undefined,
    { fail: 'Could not claim this quest.', offline: 'Could not claim this quest. You may be offline.' }
  );
  return res?.progress ?? null;
}

// ─── Skill tests ──────────────────────────────────────────────────────────────

/**
 * Why a test call failed, in the terms a screen acts on: `expired` and
 * `conflict` mean the attempt moved on, `locked` and `notfound` are about the
 * skill, `unauthorized` is a lost session, `error` is a network or server fault.
 */
export type FailKind = 'expired' | 'conflict' | 'locked' | 'notfound' | 'unauthorized' | 'error';

/** `status` is the HTTP status, or 0 when the request never got an answer. */
export type Outcome<T> =
  | { ok: true; value: T }
  | { ok: false; kind: FailKind; message: string; status: number };

async function assessmentCall<T>(url: string, init?: RequestInit): Promise<Outcome<T>> {
  try {
    const res = await fetch(`${BASE}/assessments${url}`, init);
    if (res.ok) return { ok: true, value: (await res.json()) as T };
    const message = await messageFrom(res, 'Could not reach your test.');
    let kind: FailKind = 'error';
    if (res.status === 401) kind = 'unauthorized';
    else if (res.status === 404) kind = 'notfound';
    else if (res.status === 409) {
      kind = message.includes('expired')
        ? 'expired'
        : message.includes('depends on')
          ? 'locked'
          : 'conflict';
    }
    return { ok: false, kind, message, status: res.status };
  } catch {
    return { ok: false, kind: 'error', message: 'You may be offline.', status: 0 };
  }
}

/** A read or an open that gets no answer in this long ends as a fault with a retry, never a spinner. */
const READ_TIMEOUT_MS = 15_000;

/** Writes toast only the faults a screen cannot explain better itself. */
async function assessmentWrite<T>(path: string, body: unknown, signal?: AbortSignal): Promise<Outcome<T>> {
  const out = await assessmentCall<T>(path, {
    signal,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!out.ok && out.kind === 'error') toast.error(out.message);
  return out;
}

/** What the learner can do with a skill's test: its shape, best score and any attempt. */
export async function readAssessmentSummary(ref: string): Promise<Outcome<AssessmentSummary>> {
  const out = await assessmentCall<{ summary: AssessmentSummary }>(
    `?skill=${encodeURIComponent(ref)}`
  );
  return out.ok ? { ok: true, value: out.value.summary } : out;
}

/** One attempt, with scores and the review once it is graded. */
export async function readAttempt(id: string): Promise<Outcome<AttemptDTO>> {
  const out = await assessmentCall<{ attempt: AttemptDTO }>(`/attempts/${encodeURIComponent(id)}`, {
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
  });
  return out.ok ? { ok: true, value: out.value.attempt } : out;
}

/** Begin a test, or pick up the one already running. */
export async function startAssessment(ref: string): Promise<Outcome<AttemptDTO>> {
  const out = await assessmentWrite<{ attempt: AttemptDTO }>('', { skill: ref });
  return out.ok ? { ok: true, value: out.value.attempt } : out;
}

/** Open a section. The server starts its clock the first time only. */
export async function openAssessmentSection(
  attemptId: string,
  kind: SectionKind
): Promise<Outcome<OpenedSection>> {
  const out = await assessmentWrite<{ section: OpenedSection }>(
    `/attempts/${encodeURIComponent(attemptId)}/sections`,
    { kind, action: 'open' },
    AbortSignal.timeout(READ_TIMEOUT_MS)
  );
  return out.ok ? { ok: true, value: out.value.section } : out;
}

/** Hand in a section: chosen option indexes for quizzes, text for the written answer. */
export async function submitAssessmentSection(
  attemptId: string,
  kind: SectionKind,
  answers: (number | null)[] | string
): Promise<Outcome<AttemptDTO>> {
  const out = await assessmentWrite<{ attempt: AttemptDTO }>(
    `/attempts/${encodeURIComponent(attemptId)}/sections`,
    { kind, action: 'submit', answers }
  );
  return out.ok ? { ok: true, value: out.value.attempt } : out;
}

/** Autosave a timed sitting's choices. Silent: a failed save is retried by the next change, never toasted. */
export function saveAssessmentSection(
  attemptId: string,
  kind: SectionKind,
  answers: (number | null)[]
): Promise<Outcome<unknown>> {
  return assessmentCall(`/attempts/${encodeURIComponent(attemptId)}/sections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, action: 'save', answers }),
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
  });
}

// ─── Known skills and placement ───────────────────────────────────────────────

/** The learner's claims, each with any placement result. */
export async function fetchKnownClaims(): Promise<KnownClaim[] | null> {
  const body = await getJson<{ claims: KnownClaim[] }>(`${BASE}/skills/known`);
  return body?.claims ?? null;
}

/** Replace the learner's whole set of claims. Null when the server refuses. */
export async function saveKnownSkills(
  skills: { nodeId: string; level: SkillDifficulty }[]
): Promise<KnownClaim[] | null> {
  try {
    const res = await fetch(`${BASE}/skills/known`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skills }),
    });
    if (!res.ok) {
      toast.error(await messageFrom(res, 'Could not save the skills you know.'));
      return null;
    }
    return ((await res.json()) as { claims: KnownClaim[] }).claims;
  } catch {
    toast.error('Could not save the skills you know. You may be offline.');
    return null;
  }
}

const placementTexts = {
  fail: 'Could not run the check.',
  offline: 'Could not run the check. You may be offline.',
};

export function startPlacementCheck(ref: string): Promise<PlacementStart | null> {
  return postJson<PlacementStart>(
    `${BASE}/skills/${encodeURIComponent(ref)}/placement`,
    { action: 'start' },
    placementTexts
  );
}

export function submitPlacementCheck(
  ref: string,
  token: string,
  answers: (number | null)[]
): Promise<PlacementResult | null> {
  return postJson<PlacementResult>(
    `${BASE}/skills/${encodeURIComponent(ref)}/placement`,
    { action: 'submit', token, answers },
    placementTexts
  );
}

/** Run the sample tests on some code. Nothing is stored. Failures are left to the screen: no toast. */
export async function runAssessmentCode(
  attemptId: string,
  language: Language,
  source: string
): Promise<Outcome<CodeVerdict>> {
  const out = await assessmentCall<{ run: CodeVerdict }>(
    `/attempts/${encodeURIComponent(attemptId)}/sections`,
    codeRequest('run', language, source)
  );
  return out.ok ? { ok: true, value: out.value.run } : out;
}

/** Hand in the code for good. Failures are left to the screen: no toast. */
export async function submitAssessmentCode(
  attemptId: string,
  language: Language,
  source: string
): Promise<Outcome<AttemptDTO>> {
  const out = await assessmentCall<{ attempt: AttemptDTO }>(
    `/attempts/${encodeURIComponent(attemptId)}/sections`,
    codeRequest('submit', language, source)
  );
  return out.ok ? { ok: true, value: out.value.attempt } : out;
}

const codeRequest = (action: 'run' | 'submit', language: Language, source: string): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ kind: 'CODING', action, language, source }),
});

export interface CodeSubmissionRow {
  id: string;
  /** Null for rows written before the language was recorded. */
  language: string | null;
  passed: boolean;
  passedCount: number | null;
  total: number | null;
  /** Null for rows written before the practice screen kept time. */
  elapsedMs: number | null;
  createdAt: string;
}

async function gradeRead<T>(url: string): Promise<Outcome<T>> {
  try {
    const res = await fetch(url);
    if (res.ok) return { ok: true, value: (await res.json()) as T };
    return {
      ok: false,
      kind: res.status === 401 ? 'unauthorized' : res.status === 404 ? 'notfound' : 'error',
      message: await messageFrom(res, 'Could not load your submissions.'),
      status: res.status,
    };
  } catch {
    return { ok: false, kind: 'error', message: 'You may be offline.', status: 0 };
  }
}

/** The learner's own earlier submissions for a challenge, newest first, and the server's clock. */
export function fetchCodeHistory(
  challengeId: string
): Promise<Outcome<{ submissions: CodeSubmissionRow[]; now: number }>> {
  return gradeRead(`/api/grade/history?challengeId=${encodeURIComponent(challengeId)}`);
}

/** One earlier submission with its source. */
export function fetchCodeSubmission(
  id: string
): Promise<Outcome<CodeSubmissionRow & { source: string }>> {
  return gradeRead(`/api/grade/history/${encodeURIComponent(id)}`);
}
