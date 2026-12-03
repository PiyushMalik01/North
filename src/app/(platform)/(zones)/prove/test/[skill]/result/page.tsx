import TestRunner from '@/components/prove/TestRunner';

export const metadata = {
  title: 'Skill test result - North',
  description: 'Your most recent attempt at this skill test.',
};

export default async function SkillTestResultPage({
  params,
}: {
  params: Promise<{ skill: string }>;
}) {
  const { skill } = await params;
  return <TestRunner skill={skill} last />;
}
