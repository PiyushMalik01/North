import type { Prisma, Role } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { badRequest, conflict, forbidden } from '@/lib/api/errors';
import { assertTimes, eventSlug } from '@/lib/events/helpers';
import { lockedEvent } from '@/lib/events/lock';
import { getEvent } from '@/lib/events/read';
import type { CreateEventInput, UpdateEventInput } from '@/lib/events/schemas';

const NOT_HOST = 'You cannot host this event';

export interface Actor {
  id: string;
  role: Role;
}

/** An ACTIVE college admin of an APPROVED college (a given one, or any). */
const isCollegeAdmin = async (tx: Prisma.TransactionClient, userId: string, collegeId?: string) =>
  (await tx.collegeMember.count({
    where: { userId, status: 'ACTIVE', role: 'COLLEGE_ADMIN', college: { status: 'APPROVED', ...(collegeId ? { id: collegeId } : {}) } },
  })) > 0;

async function canManage(tx: Prisma.TransactionClient, actor: Actor, e: Pick<Prisma.EventUncheckedCreateInput, 'audience' | 'collegeId' | 'communityId' | 'createdById'>) {
  if (actor.role === 'ADMIN') return true;
  if (e.audience === 'COLLEGE') return isCollegeAdmin(tx, actor.id, e.collegeId ?? undefined);
  if (e.audience === 'COMMUNITY') return (await tx.community.count({ where: { id: e.communityId ?? '', ownerId: actor.id } })) > 0;
  return e.createdById === actor.id && (await isCollegeAdmin(tx, actor.id));
}

/** Resolve who hosts a new event and check the actor may host it. */
async function hostFor(tx: Prisma.TransactionClient, actor: Actor, input: CreateEventInput) {
  let collegeId: string | null = null;
  let communityId: string | null = null;
  if (input.audience === 'COLLEGE') {
    const member = input.collegeSlug ? null : await tx.collegeMember.findUnique({ where: { userId: actor.id }, select: { collegeId: true } });
    const college = input.collegeSlug
      ? await tx.college.findUnique({ where: { slug: input.collegeSlug }, select: { id: true, status: true } })
      : member && { id: member.collegeId, status: 'APPROVED' };
    if (!college) throw forbidden(NOT_HOST);
    if (college.status !== 'APPROVED') throw forbidden(NOT_HOST);
    collegeId = college.id;
  } else if (input.audience === 'COMMUNITY') {
    const community = await tx.community.findUnique({ where: { slug: input.communitySlug }, select: { id: true } });
    if (!community) throw forbidden(NOT_HOST);
    communityId = community.id;
  }
  const fixed = { audience: input.audience, collegeId, communityId, createdById: actor.id };
  if (!(await canManage(tx, actor, fixed))) throw forbidden(NOT_HOST);
  if (input.featured && actor.role !== 'ADMIN') throw forbidden('Only a platform admin can feature an event');
  return fixed;
}

export async function createEvent(actor: Actor, input: CreateEventInput) {
  const slug = await prisma.$transaction(async (tx) => {
    if (input.startsAt <= new Date()) throw badRequest('The event must start in the future');
    assertTimes(input.startsAt, input.endsAt);
    const fixed = await hostFor(tx, actor, input);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('event:create'))`;
    const base = eventSlug(input.title);
    let slug = base;
    for (let n = 2; await tx.event.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;
    const { kind, title, host: hostName, blurb, tags, startsAt, endsAt, location, url, capacity, prize, featured } = input;
    await tx.event.create({ data: { kind, title, host: hostName, blurb, tags, startsAt, endsAt, location, url, capacity, prize, featured, ...fixed, slug } });
    return slug;
  });
  return getEvent(actor.id, slug, true);
}

export async function updateEvent(actor: Actor, slug: string, input: UpdateEventInput) {
  const next = await prisma.$transaction(async (tx) => {
    const event = await lockedEvent(tx, actor.id, slug, actor.role === 'ADMIN');
    if (!(await canManage(tx, actor, event))) throw forbidden('You cannot change this event');
    if (event.startsAt <= new Date()) throw conflict('This event has already started');
    if (input.featured !== undefined && actor.role !== 'ADMIN') throw forbidden('Only a platform admin can feature an event');
    if (input.startsAt && input.startsAt <= new Date()) throw badRequest('The event must start in the future');
    assertTimes(input.startsAt ?? event.startsAt, input.endsAt === undefined ? event.endsAt : input.endsAt);
    if (input.capacity != null) {
      const taken = await tx.eventRegistration.count({ where: { eventId: event.id } });
      if (input.capacity < taken) throw conflict(`${taken} people are already registered`);
    }
    await tx.event.update({ where: { id: event.id }, data: input });
    return event.slug;
  });
  return getEvent(actor.id, next, true);
}

export async function deleteEvent(actor: Actor, slug: string) {
  await prisma.$transaction(async (tx) => {
    const event = await lockedEvent(tx, actor.id, slug, actor.role === 'ADMIN');
    if (!(await canManage(tx, actor, event))) throw forbidden('You cannot delete this event');
    await tx.event.delete({ where: { id: event.id } });
  });
}
