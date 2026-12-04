import type { Metadata } from 'next';
import SkillDemandView from '@/components/field/SkillDemandView';

export const metadata: Metadata = { title: 'skill demand - field - North' };

export default function Page() {
  return <SkillDemandView />;
}
