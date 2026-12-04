import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { sectionBody } from '@/lib/assessments/schemas';
import { openSection, runCode, saveSection, submitSection } from '@/lib/assessments/service';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const body = sectionBody.parse(await readJson(req));

  if (body.action === 'open') {
    return NextResponse.json({ section: await openSection(user.id, id, body.kind) });
  }
  if (body.action === 'save') {
    // Autosave runs every few seconds while a mock is open; the budget allows that and no more.
    await enforce(`assessment-save:${user.id}`, 30, 60_000);
    const answers = Array.isArray(body.answers) ? body.answers : [];
    return NextResponse.json({ save: await saveSection(user.id, id, body.kind, answers) });
  }
  if (body.action === 'run') {
    // A run costs real CPU in the runner; it has its own budget apart from /api/grade.
    await enforce(`assessment-run:${user.id}`, 20, 60_000);
    return NextResponse.json({ run: await runCode(user.id, id, body) });
  }
  return NextResponse.json({ attempt: await submitSection(user.id, id, body.kind, body) });
});
