import { z } from 'zod';
import { GRADES } from './grades';
import { parseHHMM } from './time';

/**
 * Request bodies for /api/academics/*. The server never trusts a client shape:
 * every write goes through one of these first.
 */

/** "cs 301" and "CS301" are the same course; store one form so papers match. */
export function normalizeCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase();
}

const id = z.string().trim().min(1).max(64);
const code = z.string().trim().min(1).max(24).transform(normalizeCode);

export const semesterInput = z.object({
  number: z.number().int().min(1).max(16),
  isCurrent: z.boolean().optional(),
});

export const semesterPatch = z.object({ isCurrent: z.literal(true) });

const subjectFields = {
  name: z.string().trim().min(1).max(120),
  code,
  credits: z.number().gt(0).max(30),
  grade: z.enum(GRADES).nullable().optional(),
  syllabusProgress: z.number().int().min(0).max(100).optional(),
};

export const subjectInput = z.object({ semesterId: id, ...subjectFields });

export const subjectPatch = z
  .object(subjectFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

const hhmm = z
  .string()
  .refine((v) => parseHHMM(v) !== null, { message: 'Use 24-hour HH:MM, e.g. 09:30' });

/** A class slot. PATCH sends the whole slot, so one schema covers both. */
export const slotInput = z
  .object({
    subjectId: id,
    weekday: z.number().int().min(1).max(7),
    start: hhmm,
    end: hhmm,
    room: z.string().trim().max(40).nullable().optional(),
  })
  .transform(({ start, end, room, ...rest }) => ({
    ...rest,
    room: room || null,
    startMinute: parseHHMM(start) as number,
    endMinute: parseHHMM(end) as number,
  }))
  .refine((v) => v.startMinute < v.endMinute, {
    message: 'A class has to end after it starts',
    path: ['end'],
  });

const taskFields = {
  subjectId: id.nullable().optional(),
  kind: z.enum(['EXAM', 'ASSIGNMENT', 'QUIZ', 'PROJECT']),
  title: z.string().trim().min(1).max(140),
  dueAt: z.coerce.date(),
  notes: z.string().trim().max(1000).nullable().optional(),
};

export const taskInput = z.object(taskFields);

export const taskPatch = z
  .object({ ...taskFields, done: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

/** Admin: a past paper or mock paper. */
export const resourceInput = z.object({
  kind: z.enum(['PYQ', 'MOCK']),
  subjectCode: code,
  subjectName: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  year: z.number().int().min(1990).max(2100).nullable().optional(),
  url: z.url({ protocol: /^https?$/ }).max(2000),
  durationMin: z.number().int().min(1).max(600).nullable().optional(),
});

export type SemesterInput = z.infer<typeof semesterInput>;
export type SubjectInput = z.infer<typeof subjectInput>;
export type SubjectPatch = z.infer<typeof subjectPatch>;
export type SlotInput = z.infer<typeof slotInput>;
export type TaskInput = z.infer<typeof taskInput>;
export type TaskPatch = z.infer<typeof taskPatch>;
export type ResourceInput = z.infer<typeof resourceInput>;
