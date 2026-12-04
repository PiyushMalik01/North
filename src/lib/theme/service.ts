import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { ensureProfile } from '@/lib/progress/service';
import { APP_ACCENTS, DEFAULT_APPEARANCE, isAccent, type Appearance } from './accents';

export const appearanceSchema = z
  .object({
    theme: z.enum(['light', 'dark']).optional(),
    accent: z.enum(APP_ACCENTS).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

const toView = (p: { appTheme: 'LIGHT' | 'DARK'; accent: string }): Appearance => ({
  theme: p.appTheme === 'DARK' ? 'dark' : 'light',
  accent: isAccent(p.accent) ? p.accent : DEFAULT_APPEARANCE.accent,
});

export async function readAppearance(userId: string): Promise<Appearance> {
  const p = await prisma.userProfile.findUnique({
    where: { userId },
    select: { appTheme: true, accent: true },
  });
  return p ? toView(p) : DEFAULT_APPEARANCE;
}

export async function saveAppearance(
  userId: string,
  input: z.infer<typeof appearanceSchema>
): Promise<Appearance> {
  return prisma.$transaction(async (tx) => {
    await ensureProfile(tx, userId);
    const p = await tx.userProfile.update({
      where: { userId },
      data: {
        ...(input.theme && { appTheme: input.theme === 'dark' ? 'DARK' : 'LIGHT' }),
        ...(input.accent && { accent: input.accent }),
      },
      select: { appTheme: true, accent: true },
    });
    return toView(p);
  });
}
