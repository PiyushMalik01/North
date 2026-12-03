import { z } from 'zod';

/** A node id or a node slug, optionally narrowed to one tree by `?tree=`. */
const refSchema = z.object({
  id: z.string().min(1).max(64),
  tree: z.string().min(1).max(64).optional(),
});

export interface SkillRouteContext {
  params: Promise<{ id: string }>;
}

export async function readRef(req: Request, ctx: SkillRouteContext) {
  const { id } = await ctx.params;
  const tree = new URL(req.url).searchParams.get('tree') ?? undefined;
  return refSchema.parse({ id, tree });
}
