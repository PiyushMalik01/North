import type { Metadata } from 'next';
import StudyTimetable from '@/components/planner/StudyTimetable';

export const metadata: Metadata = { title: 'timetable - chart - North' };

export default function Page() {
  return <StudyTimetable />;
}
