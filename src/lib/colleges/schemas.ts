import { z } from 'zod';

const name = z.string().trim().min(2).max(120);
const city = z.string().trim().min(1).max(80).optional();
const domain = z.string().trim().min(3).max(253);

/** Shape only; `catalog.ts` normalizes and vets each domain. */
export const collegeInputSchema = z.object({
  name,
  city,
  domains: z.array(domain).min(1).max(5),
});
export type CollegeInput = z.infer<typeof collegeInputSchema>;

export const adminPatchSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('decide'), status: z.enum(['APPROVED', 'REJECTED']) }),
  z.object({ action: z.literal('addDomain'), domain }),
  z.object({ action: z.literal('removeDomain'), domain }),
]);

export const collegeStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED']);
