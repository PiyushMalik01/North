/** Wire shapes for /api/academics. Dates travel as ISO strings. */

export type TaskKind = 'EXAM' | 'ASSIGNMENT' | 'QUIZ' | 'PROJECT';
export type ResourceKind = 'PYQ' | 'MOCK';

export interface SemesterDTO {
  id: string;
  number: number;
  isCurrent: boolean;
}

export interface SubjectDTO {
  id: string;
  semesterId: string;
  name: string;
  code: string;
  credits: number;
  grade: string | null;
  syllabusProgress: number;
}

export interface SlotDTO {
  id: string;
  subjectId: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  room: string | null;
}

export interface TaskDTO {
  id: string;
  subjectId: string | null;
  kind: TaskKind;
  title: string;
  dueAt: string;
  notes: string | null;
  doneAt: string | null;
}

export interface ResourceDTO {
  id: string;
  kind: ResourceKind;
  subjectCode: string;
  subjectName: string;
  title: string;
  year: number | null;
  url: string;
  durationMin: number | null;
}

export interface AcademicsSnapshot {
  semesters: SemesterDTO[];
  subjects: SubjectDTO[];
  slots: SlotDTO[];
  tasks: TaskDTO[];
  /** Past papers and mocks for the codes the student is taking. */
  resources: ResourceDTO[];
}

export const TASK_KIND_LABEL: Record<TaskKind, string> = {
  EXAM: 'Exam',
  ASSIGNMENT: 'Assignment',
  QUIZ: 'Quiz',
  PROJECT: 'Project',
};
