/**
 * Hardcoded people shown on the perch leaderboard. The admin panel no longer
 * reads this file; it uses the real /api/admin/* endpoints.
 */

export type UserRole = 'student' | 'teacher' | 'admin';
export type UserStatus = 'active' | 'suspended';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  level: number;
  xp: number;
  streak: number;
  status: UserStatus;
  joined: string; // ISO date
  lastActive: string; // relative
}

export const adminUsers: AdminUser[] = [
  { id: 'u1', name: 'Piyush Malik', email: 'piyush@north.dev', role: 'admin', level: 7, xp: 2340, streak: 7, status: 'active', joined: '2026-01-12', lastActive: 'now' },
  { id: 'u2', name: 'Aanya Rao', email: 'aanya@north.dev', role: 'student', level: 9, xp: 4120, streak: 21, status: 'active', joined: '2026-01-04', lastActive: '12m ago' },
  { id: 'u3', name: 'Rohan Verma', email: 'rohan@north.dev', role: 'student', level: 8, xp: 3380, streak: 14, status: 'active', joined: '2026-01-19', lastActive: '1h ago' },
  { id: 'u4', name: 'Meera Iyer', email: 'meera@north.dev', role: 'student', level: 6, xp: 2110, streak: 4, status: 'active', joined: '2026-02-02', lastActive: '3h ago' },
  { id: 'u5', name: 'Kabir Shah', email: 'kabir@north.dev', role: 'student', level: 5, xp: 1980, streak: 0, status: 'suspended', joined: '2026-02-10', lastActive: '6d ago' },
  { id: 'u6', name: 'Prof. Nair', email: 'nair@college.edu', role: 'teacher', level: 3, xp: 640, streak: 2, status: 'active', joined: '2026-01-28', lastActive: '1d ago' },
  { id: 'u7', name: 'Diya Menon', email: 'diya@north.dev', role: 'student', level: 7, xp: 2600, streak: 9, status: 'active', joined: '2026-02-14', lastActive: '20m ago' },
  { id: 'u8', name: 'Arjun Pillai', email: 'arjun@north.dev', role: 'student', level: 4, xp: 1240, streak: 1, status: 'active', joined: '2026-03-01', lastActive: '2d ago' },
];
