'use client';

import { toast } from 'sonner';
import { messageFrom } from '@/lib/platform/sync';

/**
 * Typed fetch helpers for the admin panel.
 *
 * Every one of these talks to a real `/api/admin/*` endpoint. Before this
 * existed, the admin screens mutated local React state and showed a success
 * toast, so "Promote to admin" and "Suspend" did nothing at all.
 */

export async function adminGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(await messageFrom(res, `Request failed (${res.status})`));
  return (await res.json()) as T;
}

export async function adminWrite<T>(
  path: string,
  body: unknown,
  method: 'POST' | 'PATCH' = 'PATCH'
): Promise<T | null> {
  try {
    const res = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast.error(await messageFrom(res, 'That change could not be saved.'));
      return null;
    }
    return (await res.json()) as T;
  } catch {
    toast.error('That change could not be saved - you may be offline.');
    return null;
  }
}

/** Toasts `message` only when a store write succeeded; the store already toasts failures. */
export async function toastOnSuccess(write: Promise<unknown>, message: string): Promise<boolean> {
  const ok = Boolean(await write);
  if (ok) toast.success(message);
  return ok;
}

// ─── Response shapes ─────────────────────────────────────────────────────────

export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN' | 'RECRUITER';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  xp: number;
  level: number;
  rank: string;
  streak: number;
  joined: string;
}

export interface AdminUsersResponse {
  items: AdminUserRow[];
  nextCursor: string | null;
}

export interface Kpi {
  id: string;
  label: string;
  value: number;
  /** Percent change vs the prior window, or null when there is no baseline to
   *  compare against. A missing baseline is reported, not faked. */
  delta: number | null;
}

export interface AdminStats {
  windowDays: number;
  kpis: Kpi[];
  secondary: {
    materialsCompleted: number;
    comments: number;
    pendingReports: number;
    newThisWindow: number;
  };
  activityTrend: { day: string; signups: number; active: number }[];
  actionBreakdown: { action: string; count: number }[];
  recentActivity: {
    id: string;
    user: string;
    action: string;
    xpEarned: number;
    details: unknown;
    at: string;
  }[];
}

export type HealthState = 'healthy' | 'degraded' | 'down';

export interface AdminHealth {
  overall: HealthState;
  checkedAt: string;
  checks: { id: string; label: string; state: HealthState; detail: string; latencyMs?: number }[];
}

export interface AdminFlag {
  key: string;
  kind: 'zone' | 'system';
  description: string;
  enabled: boolean;
}

export interface AdminFlagsResponse {
  flags: AdminFlag[];
}

export interface ModerationItem {
  key: string;
  kind: 'post' | 'comment' | 'message';
  targetId: string;
  author: string;
  excerpt: string;
  removed: boolean;
  status: 'PENDING' | 'APPROVED' | 'REMOVED';
  reasons: string[];
  reports: number;
  auto: boolean;
  autoNote: string | null;
  firstReportedAt: string;
  postId: string | null;
}

export interface ModerationResponse {
  items: ModerationItem[];
  counts: { pending: number; approved: number; removed: number };
  nextCursor: string | null;
}

export interface ReviewItem {
  id: string;
  learner: string;
  skill: string;
  submittedAt: string | null;
  prompt: string;
  rubric: string[];
  answer: string;
  suggestion: { confidence: number; feedback: string } | null;
}

export interface ReviewsResponse {
  items: ReviewItem[];
}

export interface AiStatus {
  oauth: { connected: boolean; accountId: string | null; expiresAt: string | null };
  apiKey: { connected: boolean; hint: string | null; source: 'database' | 'environment' | null };
  model: string;
  temperature: number;
  allowedModels: string[];
  encryptionConfigured: boolean;
}
