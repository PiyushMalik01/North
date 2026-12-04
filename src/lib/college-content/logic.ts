import type { AdminNode, AdminTree } from '@/lib/skills/admin';

/** Pure helpers for a college's staff screens: who is staff, stored slugs, and the body of each tree operation. */

export interface MeResponse {
  member: {
    role: 'STUDENT' | 'TEACHER' | 'COLLEGE_ADMIN' | 'CLUB_OWNER';
    status: 'PENDING' | 'ACTIVE';
    college: { id: string; name: string; slug: string; status: string };
  } | null;
}
export interface StaffCollege { id: string; name: string; slug: string }

/** Staff: an active teacher or college admin of an approved college. Anything else is null. */
export function staffCollege(me: MeResponse | null | undefined): StaffCollege | null {
  const m = me?.member;
  if (!m || m.status !== 'ACTIVE' || m.college.status !== 'APPROVED') return null;
  if (m.role !== 'TEACHER' && m.role !== 'COLLEGE_ADMIN') return null;
  const { id, name, slug } = m.college;
  return { id, name, slug };
}

/** The slug the server stores for something typed. */
export const storedSlug = (collegeSlug: string, typed: string) => `${collegeSlug}-${typed.trim()}`;
/** How many characters may still be typed. Negative when over. */
export const slugRemaining = (collegeSlug: string, typed: string, max: number) => max - collegeSlug.length - 1 - typed.trim().length;

/** The server's own length rule, said before the request. */
export function slugLengthProblem(collegeSlug: string, typed: string, max: number): string | null {
  const room = max - collegeSlug.length - 1;
  if (room < 1) return 'This college name is too long to create content with.';
  return typed.trim().length > room ? `Use a shorter slug: at most ${room} characters.` : null;
}

export const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/g, '');

/** An internal slug for a unit or topic: the name plus a short suffix, so two equal names do not collide. */
export const innerSlug = (name: string, salt: string) => `${slugify(name) || 'item'}-${salt}`;

export type Difficulty = AdminNode['difficulty'];
export interface TopicForm {
  name: string; description: string; whyNow: string; branchId: string;
  difficulty: Difficulty; estimatedHours: string; syllabus: string;
}
export const emptyTopic = (): TopicForm => ({ name: '', description: '', whyNow: '', branchId: '', difficulty: 'beginner', estimatedHours: '2', syllabus: '' });
export const topicToForm = (n: AdminNode): TopicForm => ({
  name: n.name, description: n.description, whyNow: n.whyNow ?? '', branchId: n.branchId ?? '',
  difficulty: n.difficulty, estimatedHours: String(n.estimatedHours), syllabus: n.topics.join('\n'),
});

type Fields = { name: string; description: string; whyNow: string | null; branchId: string | null; difficulty: Difficulty; estimatedHours: number; topics: string[] };

/** The node fields the server accepts from staff, or the sentence to show. XP and pass mark are never sent. */
export function topicFields(f: TopicForm): Fields | string {
  const name = f.name.trim(), description = f.description.trim();
  if (!name) return 'Give the topic a name.';
  if (name.length > 160) return 'The name can be at most 160 characters.';
  if (!description) return 'Describe the topic in a sentence.';
  if (description.length > 600) return 'The description can be at most 600 characters.';
  const hours = Number(f.estimatedHours);
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 500) return 'Estimated hours must be between 0.5 and 500.';
  const topics = f.syllabus.split('\n').map((s) => s.trim()).filter(Boolean);
  if (topics.length > 20) return 'Use at most 20 syllabus points.';
  if (topics.some((t) => t.length > 80)) return 'Each syllabus point can be at most 80 characters.';
  if (f.whyNow.trim().length > 600) return 'The reason to learn it now can be at most 600 characters.';
  return { name, description, whyNow: f.whyNow.trim() || null, branchId: f.branchId || null, difficulty: f.difficulty, estimatedHours: hours, topics };
}

export const createTreeBody = (v: { slug: string; name: string; description: string; category: string }) =>
  ({ action: 'create', tree: { slug: v.slug.trim(), name: v.name.trim(), description: v.description.trim(), category: v.category.trim() } }) as const;
export const treeUpdateOp = (id: string, data: { name?: string; description?: string; published?: boolean }) => ({ op: 'tree.update', id, data }) as const;
export const unitCreateOp = (treeId: string, name: string, salt: string) => ({ op: 'branch.create', data: { treeId, slug: innerSlug(name, salt), name: name.trim(), description: name.trim() } }) as const;
export const unitUpdateOp = (id: string, name: string) => ({ op: 'branch.update', id, data: { name: name.trim() } }) as const;
export const topicCreateOp = (treeId: string, fields: Fields, salt: string) => ({ op: 'node.create', data: { treeId, slug: innerSlug(fields.name, salt), ...fields } }) as const;
export const topicUpdateOp = (id: string, fields: Fields) => ({ op: 'node.update', id, data: fields }) as const;
export const retireOp = (id: string, retired: boolean) => ({ op: 'node.retire', id, retired }) as const;
export const prerequisitesOp = (id: string, prerequisiteIds: string[]) => ({ op: 'node.setPrerequisites', id, prerequisiteIds }) as const;

export const liveTopics = (t: Pick<AdminTree, 'nodes'>) => t.nodes.filter((n) => !n.retired);

/** Topics split by unit, in the unit order, with topics that have no unit last. Empty groups stay (a new unit shows up). */
export function topicsByUnit(t: Pick<AdminTree, 'branches' | 'nodes'>) {
  const groups: { unit: AdminTree['branches'][number] | null; nodes: AdminNode[] }[] = t.branches.map((unit) => ({ unit, nodes: t.nodes.filter((n) => n.branchId === unit.id) }));
  const known = new Set(t.branches.map((b) => b.id));
  const loose = t.nodes.filter((n) => !n.branchId || !known.has(n.branchId));
  return loose.length ? [...groups, { unit: null, nodes: loose }] : groups;
}

/** Which panel a write belongs to, so its failure is shown there. */
export function scopeOf(body: unknown): string {
  const b = body as { op?: string; id?: string };
  if (b.op === 'tree.update') return 'tree';
  if (b.op?.startsWith('branch.')) return 'unit';
  if (b.op === 'node.create') return 'node.create';
  return `node:${b.id ?? ''}`;
}
