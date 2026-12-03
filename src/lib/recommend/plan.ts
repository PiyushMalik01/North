/**
 * A roadmap: every skill the learner has left, in the order they would really
 * take them, cut into 1, 3 and 6 month buckets by their weekly hours. Pure.
 *
 * The order is simulated with the ranker: take its top pick among what is
 * open, treat it as done, see what that opens, repeat.
 */
import { rankRecommendations, type RankInput } from './rank';
import type { SkillNodeSummary } from '@/lib/skills/types';

export const DEFAULT_WEEKLY_HOURS = 6;

export type PlanBucketId = 'month1' | 'month3' | 'month6' | 'later';

/** A node finishes in the first bucket whose limit (in weeks) it fits under. */
const BUCKETS: readonly { id: PlanBucketId; label: string; weeks: number }[] = [
  { id: 'month1', label: '1 month', weeks: 4 },
  { id: 'month3', label: '3 months', weeks: 13 },
  { id: 'month6', label: '6 months', weeks: 26 },
  { id: 'later', label: 'Later', weeks: Infinity },
];

export interface PlanNode {
  nodeId: string;
  slug: string;
  name: string;
  hoursLeft: number;
  /** Whole week, counted from now, in which the node is finished. */
  finishWeek: number;
}

export interface PlanBucket {
  id: PlanBucketId;
  label: string;
  hours: number;
  nodes: PlanNode[];
}

export interface Plan {
  buckets: PlanBucket[];
  totalHours: number;
  /** Weeks to finish everything: 0 when nothing is left. */
  weeks: number;
  weeklyHours: number;
  /** True when the learner has not set their hours and the default was used. */
  assumedHours: boolean;
}

export type PlanInput = Omit<RankInput, 'limit'> & { weeklyHours: number | null };

/** Tenths of an hour, so sums and bucket edges are exact integers. */
function tenthsLeft(n: SkillNodeSummary): number {
  if (n.placed) return 10;
  const share = n.lessonsTotal > 0 ? (n.lessonsTotal - n.lessonsDone) / n.lessonsTotal : 1;
  return Math.max(10, Math.round(n.estimatedHours * share * 10));
}

/** The nodes in the order they would be taken. */
function simulateOrder(input: PlanInput): SkillNodeSummary[] {
  const byId = new Map(input.nodes.map((n) => [n.id, n]));
  const scheduled = new Set<string>();
  const order: SkillNodeSummary[] = [];
  const ready = (n: SkillNodeSummary) =>
    n.prerequisiteIds.every((p) => {
      const pre = byId.get(p);
      return !pre || pre.state === 'done' || pre.cleared || scheduled.has(p);
    });

  // shortcut: the ranker recomputes unlock counts every round, so this is quadratic times n; fine for tens of nodes, slow beyond a few hundred. Upgrade: compute unlock counts once and pass them in.
  for (;;) {
    const view = input.nodes.map((n): SkillNodeSummary => {
      if (n.state === 'done' || scheduled.has(n.id)) return { ...n, state: 'done' };
      if (!ready(n)) return { ...n, state: 'locked' };
      return { ...n, state: n.state === 'in-progress' ? 'in-progress' : 'open' };
    });
    const [next] = rankRecommendations({ ...input, nodes: view, limit: 1 });
    if (!next) return order;
    scheduled.add(next.nodeId);
    order.push(byId.get(next.nodeId)!);
  }
}

export function buildPlan(input: PlanInput): Plan {
  const given = input.weeklyHours;
  const assumedHours = given === null || !Number.isFinite(given) || given < 1;
  const weeklyHours = assumedHours ? DEFAULT_WEEKLY_HOURS : given;
  const buckets: PlanBucket[] = BUCKETS.map(({ id, label }) => ({ id, label, hours: 0, nodes: [] }));
  const bucketTenths = buckets.map(() => 0);
  const weekOf = (tenths: number) => Math.ceil(tenths / (weeklyHours * 10));

  const order = simulateOrder(input);
  const placedIds = new Set(order.map((n) => n.id));
  // Nodes that never opened (behind a prerequisite cycle) still count, in the last bucket.
  const stuck = input.nodes.filter((n) => n.state !== 'done' && !placedIds.has(n.id));

  let cumulative = 0;
  for (const n of [...order, ...stuck]) {
    const tenths = tenthsLeft(n);
    cumulative += tenths;
    const fits = BUCKETS.findIndex((b) => cumulative <= b.weeks * weeklyHours * 10);
    const at = placedIds.has(n.id) ? fits : BUCKETS.length - 1;
    bucketTenths[at] += tenths;
    buckets[at].nodes.push({ nodeId: n.id, slug: n.slug, name: n.name, hoursLeft: tenths / 10, finishWeek: weekOf(cumulative) });
  }
  buckets.forEach((b, i) => (b.hours = bucketTenths[i] / 10));
  return { buckets, totalHours: cumulative / 10, weeks: weekOf(cumulative), weeklyHours, assumedHours };
}
