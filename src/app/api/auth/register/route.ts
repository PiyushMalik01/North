import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { normalizeEmail } from '@/lib/auth';
import { route, readJson, conflict } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';

export const dynamic = 'force-dynamic';

const registerSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: z.email().max(254),
  password: z.string().min(8).max(200),
});

export const POST = route(async (request: Request) => {
  // Account creation is the one unauthenticated write in the app; without a
  // limit it is a free way to fill the users table.
  await enforce(callerKey(request), 5, 60 * 60_000);

  const { name, email, password } = registerSchema.parse(await readJson(request));
  const normalized = normalizeEmail(email);

  const existing = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true },
  });
  if (existing) throw conflict('An account with this email already exists');

  const { default: bcrypt } = await import('bcryptjs');
  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        ...(name ? { name } : {}),
        email: normalized,
        password: hashedPassword,
        // Create the profile up front so every later write can assume it exists.
        profile: { create: {} },
      },
      select: { id: true, email: true, name: true },
    });

    return NextResponse.json({ success: true, data: user }, { status: 201 });
  } catch (err) {
    // Lost the race against a concurrent signup with the same email.
    if (typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002') {
      throw conflict('An account with this email already exists');
    }
    throw err;
  }
});
