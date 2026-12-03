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
import type { SkillNodeDetail, SkillTreeDTO } from '@/lib/skills/types';
import type { QuestDTO } from '@/lib/quests/rules';

import type {
  AssessmentSummary,
  AttemptDTO,
  OpenedSection,
  SectionKind,
} from '@/lib/assessments/types';

// ─── Response shapes ──────────────────────────────────────────────────────────

export interface ContentResponse {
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
export type ProgressMutateBody =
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
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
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

export interface ContentMutateResult {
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
  try {
    const res = await fetch(`${BASE}/content`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity, op, id, data }),
    });
    if (!res.ok) {
      toast.error(await messageFrom(res, 'Could not save — change not persisted.'));
      return { ok: false };
    }
    const body = (await res.json()) as { id?: string };
    return { ok: true, id: body.id };
  } catch {
    toast.error('Could not save — you may be offline.');
    return { ok: false };
  }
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
  try {
    const res = await fetch(`${BASE}/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      // 401 = signed out; progress is local-only for them, so stay quiet.
      if (res.status !== 401) {
        toast.error(await messageFrom(res, 'Could not save your progress.'));
      }
      return null;
    }
    return (await res.json()) as ProgressResponse;
  } catch {
    toast.error('Could not save your progress — you may be offline.');
    return null;
  }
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

export interface SkillWriteResult {
  node: SkillNodeDetail;
  /** Present when the write could have changed XP. */
  progress?: ProgressResponse;
}

async function skillWrite(path: string, body: unknown): Promise<SkillWriteResult | null> {
  try {
    const res = await fetch(`${BASE}/skills/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast.error(await messageFrom(res, 'Could not save your progress.'));
      return null;
    }
    return (await res.json()) as SkillWriteResult;
  } catch {
    toast.error('Could not save your progress. You may be offline.');
    return null;
  }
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
  try {
    const res = await fetch(`${BASE}/quests/${encodeURIComponent(key)}/claim`, { method: 'POST' });
    if (!res.ok) {
      toast.error(await messageFrom(res, 'Could not claim this quest.'));
      return null;
    }
    return ((await res.json()) as { progress: ProgressResponse }).progress;
  } catch {
    toast.error('Could not claim this quest. You may be offline.');
    return null;
  }
}

// ─── Skill tests ──────────────────────────────────────────────────────────────

/**
 * Why a test call failed, in the terms a screen acts on: `expired` and
 * `conflict` mean the attempt moved on, `locked` and `notfound` are about the
 * skill, `unauthorized` is a lost session, `error` is a network or server fault.
 */
export type FailKind = 'expired' | 'conflict' | 'locked' | 'notfound' | 'unauthorized' | 'error';

export type Outcome<T> = { ok: true; value: T } | { ok: false; kind: FailKind; message: string };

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
    return { ok: false, kind, message };
  } catch {
    return { ok: false, kind: 'error', message: 'You may be offline.' };
  }
}

/** Writes toast only the faults a screen cannot explain better itself. */
async function assessmentWrite<T>(path: string, body: unknown): Promise<Outcome<T>> {
  const out = await assessmentCall<T>(path, {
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

/** The same, for a list or a button that only needs to know whether it worked. */
export async function fetchAssessmentSummary(ref: string): Promise<AssessmentSummary | null> {
  const out = await readAssessmentSummary(ref);
  return out.ok ? out.value : null;
}

/** One attempt, with scores and the review once it is graded. */
export async function readAttempt(id: string): Promise<Outcome<AttemptDTO>> {
  const out = await assessmentCall<{ attempt: AttemptDTO }>(`/attempts/${encodeURIComponent(id)}`);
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
    { kind, action: 'open' }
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
