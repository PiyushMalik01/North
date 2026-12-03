import { z } from 'zod';

const httpUrl = z
  .string()
  .trim()
  .url()
  .max(500)
  .refine((u) => /^https?:\/\//i.test(u), { message: 'Links must start with http or https' });

export const itemSchema = z
  .object({
    title: z.string().trim().min(1).max(140),
    url: httpUrl,
    note: z.string().trim().max(400).default(''),
  })
  .strict();

export const issueSchema = z
  .object({
    nodeId: z.string().min(1).max(40),
    title: z.string().trim().min(1).max(140),
    summary: z.string().trim().min(1).max(4000),
    items: z.array(itemSchema).max(20),
  })
  .strict();

export type IssueItem = z.infer<typeof itemSchema>;
export type IssueInput = z.infer<typeof issueSchema>;

export interface IssueView {
  id: string;
  nodeId: string;
  skillName: string;
  skillSlug: string;
  title: string;
  summary: string;
  items: IssueItem[];
  status: 'DRAFT' | 'SENDING' | 'SENT';
  sentAt: string | null;
}

export interface LearnerNewsletter {
  skills: { nodeId: string; slug: string; name: string; subscribed: boolean }[];
  issues: IssueView[];
}

/** Items as stored; anything malformed in the JSON column is dropped, not trusted. */
export function readItems(raw: unknown): IssueItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((i) => {
    const parsed = itemSchema.safeParse(i);
    return parsed.success ? [parsed.data] : [];
  });
}
