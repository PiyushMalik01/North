import TestRunner from '@/components/prove/TestRunner';

export const metadata = {
  title: 'Skill test - North',
  description: 'Prove a skill with a quiz, a rapid-fire round and a written explanation.',
};

export default async function SkillTestPage({ params }: { params: Promise<{ skill: string }> }) {
  const { skill } = await params;
  return <TestRunner skill={skill} />;
}
