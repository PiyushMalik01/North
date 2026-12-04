export type CollegeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminCollege {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  status: CollegeStatus;
  createdAt: string;
  domains: string[];
  requestedBy: { id: string; name: string | null; email: string } | null;
}

export interface AdminCollegesResponse {
  items: AdminCollege[];
  nextCursor: string | null;
}

export type CollegeRole = 'STUDENT' | 'TEACHER' | 'COLLEGE_ADMIN' | 'CLUB_OWNER';

export interface CollegeMemberRow {
  userId: string;
  name: string;
  role: CollegeRole;
  status: 'PENDING' | 'ACTIVE';
  createdAt: string;
}

export interface TeacherApplication {
  id: string;
  note: string;
  createdAt: string;
  user: { id: string; name: string | null; email?: string };
}

export const COLLEGE_ROLES: { value: CollegeRole; label: string }[] = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'TEACHER', label: 'Teacher' },
  { value: 'CLUB_OWNER', label: 'Club owner' },
  { value: 'COLLEGE_ADMIN', label: 'College admin' },
];

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
