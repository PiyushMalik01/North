import { z } from 'zod';

/**
 * What an admin may send to change the skill tree. One discriminated union,
 * so an unknown operation or a stray field is refused before any query runs.
 */

export const id = z.string().min(1).max(64);
export const slug = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase words separated by hyphens');
export const text = (max: number) => z.string().trim().min(1).max(max);
/** A web link. Other schemes are refused: the value is rendered as an href. */
const webUrl = z
  .url()
  .max(2000)
  .regex(/^https?:\/\//i, 'Use a link that starts with http:// or https://');

export const nodeFields = {
  name: text(160),
  description: text(600),
  whyNow: z.string().trim().max(600).nullable(),
  branchId: id.nullable(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  estimatedHours: z.number().min(0.5).max(500),
  xp: z.number().int().min(0).max(10_000),
  passPercent: z.number().int().min(1).max(100),
  topics: z.array(text(80)).max(20),
};

/** One multiple-choice question: exactly four options, one of them right. */
export const checkpointSchema = z.strictObject({
  prompt: text(300),
  options: z.array(text(120)).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(200).nullable(),
});

const lessonFields = {
  title: text(200),
  type: z.enum(['article', 'video', 'resource', 'note']),
  // A lesson links somewhere real, or carries its own text. Never a placeholder.
  url: webUrl.nullable(),
  // Notes are Markdown, so they run longer than a link's blurb.
  body: z.string().trim().max(20000).nullable(),
  source: z.string().trim().max(80).nullable(),
  minutes: z.number().int().min(1).max(600),
  origin: z.enum(['CURATED', 'NORTH', 'AI']).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
  explainPrompt: z.string().trim().min(1).max(300).nullable().optional(),
  modelAnswer: z.string().trim().min(1).max(300).nullable().optional(),
  /** What the AI marks a Say it straight answer against; empty falls back to the model answer. */
  explainRubric: z.array(z.string().trim().min(1).max(200)).max(4).optional(),
  /** null removes the checkpoint, absent leaves it alone. */
  checkpoint: checkpointSchema.nullable().optional(),
};

export const adminSkillMutation = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('tree.update'),
    id,
    data: z
      .strictObject({ name: text(120), description: text(600), published: z.boolean() })
      .partial(),
  }),
  z.strictObject({
    op: z.literal('branch.create'),
    data: z.strictObject({ treeId: id, slug, name: text(80), description: text(300) }),
  }),
  z.strictObject({
    op: z.literal('branch.update'),
    id,
    data: z.strictObject({ name: text(80), description: text(300) }).partial(),
  }),
  z.strictObject({
    op: z.literal('node.create'),
    data: z.strictObject({ treeId: id, slug, ...nodeFields }),
  }),
  z.strictObject({
    op: z.literal('node.update'),
    id,
    data: z.strictObject(nodeFields).partial(),
  }),
  z.strictObject({ op: z.literal('node.retire'), id, retired: z.boolean() }),
  z.strictObject({
    op: z.literal('node.setPrerequisites'),
    id,
    prerequisiteIds: z.array(id).max(50),
  }),
  z.strictObject({
    op: z.literal('lesson.create'),
    data: z.strictObject({ nodeId: id, ...lessonFields }),
  }),
  z.strictObject({
    op: z.literal('lesson.update'),
    id,
    data: z.strictObject(lessonFields).partial(),
  }),
  z.strictObject({ op: z.literal('lesson.delete'), id }),
]);

export type AdminSkillMutation = z.infer<typeof adminSkillMutation>;
