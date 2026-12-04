'use client';

import { useSession } from 'next-auth/react';
import { useLoad } from '@/components/perch/api';

interface Me {
  member: { role: string; status: string; college: { name: string; slug: string; status: string } } | null;
}

/**
 * Who may host from this screen. The server decides again on every write; this only decides
 * whether to offer the button. Community owners host from their community, so they are not here.
 */
export function useFlareRights() {
  const { data: session } = useSession();
  const me = useLoad<Me>('/api/colleges/me');
  const m = me.data?.member;
  const collegeAdmin = !!m && m.role === 'COLLEGE_ADMIN' && m.status === 'ACTIVE' && m.college.status === 'APPROVED';
  const admin = (session?.user as { role?: string } | undefined)?.role === 'ADMIN';
  return { admin, collegeAdmin, canHost: admin || collegeAdmin, collegeName: collegeAdmin ? m.college.name : null, collegeSlug: collegeAdmin ? m.college.slug : null };
}
