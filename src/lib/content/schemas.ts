import { z } from 'zod';

/** Runtime validation for CMS writes. These used to be TypeScript casts over
 *  `unknown`, so a wrong type reached the driver and surfaced as a 500. */

const id = z.string().min(1).max(64);
const slug = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase words separated by hyphens');

export const topicCreate = z.object({
  name: z.string().trim().min(1).max(120),
  slug,
  blurb: z.string().trim().min(1).max(400),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});
export const topicUpdate = topicCreate.partial();

export const courseCreate = z.object({
  topicId: id,
  title: z.string().trim().min(1).max(160),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  summary: z.string().trim().min(1).max(600),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  xp: z.number().int().min(0).max(10_000),
  proveId: z.string().max(64).nullable().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});
export const courseUpdate = courseCreate.partial();

export const materialCreate = z.object({
  courseId: id,
  type: z.enum(['video', 'article', 'doc', 'link', 'exercise']),
  title: z.string().trim().min(1).max(200),
  // A material either links somewhere real or has no link at all. "#" was the
  // old default and produced 33 dead links.
  url: z
    .url()
    .max(2000)
    .regex(/^https?:\/\//i, 'Use a link that starts with http:// or https://')
    .nullable()
    .optional(),
  minutes: z.number().int().min(1).max(600),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});
export const materialUpdate = materialCreate.partial();

export const roadmapCreate = z.object({
  title: z.string().trim().min(1).max(160),
  blurb: z.string().trim().min(1).max(400),
  topicId: id.nullable().optional(),
  steps: z
    .array(z.object({ courseId: id, note: z.string().trim().max(200).nullable().optional() }))
    .max(50)
    .default([]),
});
export const roadmapUpdate = roadmapCreate.partial();

export const ENTITIES = ['topic', 'course', 'material', 'roadmap'] as const;
export const OPS = ['create', 'update', 'delete'] as const;

export type Entity = (typeof ENTITIES)[number];
export type Op = (typeof OPS)[number];

export const mutationSchema = z
  .object({
    entity: z.enum(ENTITIES),
    op: z.enum(OPS),
    id: id.optional(),
    data: z.unknown().optional(),
  })
  .refine((v) => v.op === 'create' || !!v.id, {
    message: 'id is required for update and delete',
    path: ['id'],
  });

const CREATE: Record<Entity, z.ZodTypeAny> = {
  topic: topicCreate,
  course: courseCreate,
  material: materialCreate,
  roadmap: roadmapCreate,
};

const UPDATE: Record<Entity, z.ZodTypeAny> = {
  topic: topicUpdate,
  course: courseUpdate,
  material: materialUpdate,
  roadmap: roadmapUpdate,
};

export function parsePayload(entity: Entity, op: Op, data: unknown): unknown {
  if (op === 'delete') return undefined;
  return (op === 'create' ? CREATE : UPDATE)[entity].parse(data ?? {});
}

export type TopicInput = z.infer<typeof topicCreate>;
export type CourseInput = z.infer<typeof courseCreate>;
export type MaterialInput = z.infer<typeof materialCreate>;
export type RoadmapInput = z.infer<typeof roadmapCreate>;
