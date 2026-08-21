import SkillTreeCanvas from '@/components/skill-tree/SkillTreeCanvas';
import { webDevelopmentTree, deriveProgress } from '@/data/skill-trees/web-development';

export const metadata = {
  title: 'Skill Trees — North',
  description:
    'Explore the web development skill tree — what depends on what, and where to start.',
};

/**
 * The public skill catalogue.
 *
 * Progress used to come from a hardcoded map that showed the same five
 * "completed" nodes to everyone. Per-node progress lives in `UserSkillProgress`,
 * which nothing writes yet, so the tree shows the curriculum graph itself:
 * unlocked where prerequisites are met, locked where they are not.
 */
export default function SkillsPage() {
  return (
    <div className="h-[calc(100vh-3.5rem)]">
      <SkillTreeCanvas tree={webDevelopmentTree} progress={deriveProgress(webDevelopmentTree)} />
    </div>
  );
}
