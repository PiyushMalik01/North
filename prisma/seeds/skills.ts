import { Prisma, type PrismaClient, type Difficulty, type QuestType } from '@prisma/client';
import { log } from './context';

/**
 * The skill tree and the quest catalogue.
 *
 * Both are fully idempotent. Quests previously used `create()` on a model with
 * no unique column, so every re-run appended five more rows; they now key off
 * `Quest.key`.
 */

const DIFFICULTY: Record<string, Difficulty> = {
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  advanced: 'ADVANCED',
};

interface NodeSeed {
  slug: string;
  name: string;
  description: string;
  hours: number;
  difficulty: keyof typeof DIFFICULTY;
  topics: string[];
  prereqs: string[];
}

const WEB_DEV_NODES: NodeSeed[] = [
  { slug: 'web-fundamentals', name: 'How the Web Works', description: 'HTTP, DNS, browsers, client-server architecture.', hours: 4, difficulty: 'beginner', topics: ['HTTP/HTTPS', 'DNS', 'Browsers', 'Client-Server Model'], prereqs: [] },
  { slug: 'html', name: 'HTML Fundamentals', description: 'Semantic HTML, document structure, forms, accessibility.', hours: 8, difficulty: 'beginner', topics: ['Semantic Tags', 'Forms', 'Accessibility', 'SEO Basics'], prereqs: ['web-fundamentals'] },
  { slug: 'css', name: 'CSS Fundamentals', description: 'Selectors, box model, flexbox, grid, positioning.', hours: 12, difficulty: 'beginner', topics: ['Box Model', 'Flexbox', 'Grid', 'Selectors', 'Specificity'], prereqs: ['html'] },
  { slug: 'javascript', name: 'JavaScript Essentials', description: 'Variables, functions, objects, arrays, control flow.', hours: 20, difficulty: 'beginner', topics: ['Variables', 'Functions', 'Objects', 'Arrays', 'ES6+'], prereqs: ['html'] },
  { slug: 'git', name: 'Git & Version Control', description: 'Repositories, branches, commits, merging.', hours: 6, difficulty: 'beginner', topics: ['Commits', 'Branches', 'Merging', 'GitHub', 'Pull Requests'], prereqs: ['web-fundamentals'] },
  { slug: 'responsive', name: 'Responsive Design', description: 'Media queries, mobile-first, fluid layouts.', hours: 8, difficulty: 'intermediate', topics: ['Media Queries', 'Mobile-First', 'Fluid Typography', 'Viewport Units'], prereqs: ['css'] },
  { slug: 'dom', name: 'DOM Manipulation', description: 'Selecting elements, events, dynamic content.', hours: 10, difficulty: 'intermediate', topics: ['Query Selectors', 'Event Listeners', 'Dynamic Elements', 'Event Delegation'], prereqs: ['javascript'] },
  { slug: 'async-js', name: 'Async JavaScript', description: 'Promises, async/await, fetch API, error handling.', hours: 12, difficulty: 'intermediate', topics: ['Promises', 'Async/Await', 'Fetch API', 'Error Handling'], prereqs: ['javascript'] },
  { slug: 'typescript', name: 'TypeScript', description: 'Static types, interfaces, generics, type inference.', hours: 15, difficulty: 'intermediate', topics: ['Types', 'Interfaces', 'Generics', 'Type Guards', 'Utility Types'], prereqs: ['javascript'] },
  { slug: 'tailwind', name: 'Tailwind CSS', description: 'Utility-first CSS, custom themes, responsive utilities.', hours: 8, difficulty: 'intermediate', topics: ['Utility Classes', 'Custom Config', 'Responsive Prefixes', 'Dark Mode'], prereqs: ['css', 'responsive'] },
  { slug: 'react', name: 'React Fundamentals', description: 'Components, JSX, props, conditional rendering.', hours: 20, difficulty: 'intermediate', topics: ['Components', 'JSX', 'Props', 'Lists & Keys', 'Conditional Rendering'], prereqs: ['dom', 'async-js'] },
  { slug: 'react-hooks', name: 'React Hooks & Patterns', description: 'useState, useEffect, custom hooks, context.', hours: 15, difficulty: 'intermediate', topics: ['useState', 'useEffect', 'useRef', 'Custom Hooks', 'Context API'], prereqs: ['react'] },
  { slug: 'state-mgmt', name: 'State Management', description: 'Zustand, global state, persistence, devtools.', hours: 10, difficulty: 'advanced', topics: ['Zustand', 'Global State', 'Persistence', 'Selectors'], prereqs: ['react-hooks'] },
  { slug: 'api-design', name: 'API Design & REST', description: 'REST principles, route design, status codes, authentication.', hours: 10, difficulty: 'intermediate', topics: ['REST Principles', 'Route Design', 'Status Codes', 'Auth Patterns'], prereqs: ['async-js'] },
  { slug: 'nextjs', name: 'Next.js App Router', description: 'Server components, routing, data fetching, API routes.', hours: 20, difficulty: 'advanced', topics: ['App Router', 'Server Components', 'Data Fetching', 'API Routes', 'Middleware'], prereqs: ['react-hooks', 'typescript'] },
  { slug: 'databases', name: 'Databases & SQL', description: 'PostgreSQL, schemas, queries, ORMs, migrations.', hours: 15, difficulty: 'advanced', topics: ['SQL', 'PostgreSQL', 'Prisma ORM', 'Migrations', 'Relations'], prereqs: ['api-design'] },
  { slug: 'fullstack', name: 'Full-Stack Project', description: 'Build and deploy a complete application.', hours: 40, difficulty: 'advanced', topics: ['Architecture', 'Deployment', 'Testing', 'Performance', 'Production'], prereqs: ['nextjs', 'state-mgmt', 'tailwind', 'databases', 'git'] },
];

/**
 * The quest catalogue. Every quest is verifiable: AUTO quests count events the
 * server records (a lesson completed, a course finished, a coding challenge
 * passed); EVIDENCE quests need a reviewer to approve submitted proof. Nothing
 * here can be completed by ticking a box.
 */
const QUESTS: {
  key: string;
  type: QuestType;
  title: string;
  description: string;
  reward: number;
  verification: 'AUTO' | 'EVIDENCE';
  period: 'DAILY' | 'WEEKLY' | 'ONCE';
  rule?: { action: 'material.completed' | 'course.completed' | 'assessment.passed'; count: number };
  evidenceHint?: string;
}[] = [
  { key: 'daily-lesson', type: 'RECALL', title: 'Daily warm-up', description: 'Finish one lesson today. Any course counts.', reward: 30, verification: 'AUTO', period: 'DAILY', rule: { action: 'material.completed', count: 1 } },
  { key: 'daily-challenge', type: 'CHALLENGE', title: 'One rep of code', description: 'Pass one coding challenge in prove today.', reward: 40, verification: 'AUTO', period: 'DAILY', rule: { action: 'assessment.passed', count: 1 } },
  { key: 'weekly-five-lessons', type: 'SKILL', title: 'Five-lesson week', description: 'Finish five different lessons this week.', reward: 120, verification: 'AUTO', period: 'WEEKLY', rule: { action: 'material.completed', count: 5 } },
  { key: 'weekly-build-public', type: 'CHALLENGE', title: 'Build in public', description: 'Share something you built or learned this week, in public.', reward: 80, verification: 'EVIDENCE', period: 'WEEKLY', evidenceHint: 'A public post, repository or deployed demo from this week, with a line on what you made.' },
  { key: 'first-course', type: 'SKILL', title: 'Finish a whole course', description: 'Complete every lesson in one course.', reward: 100, verification: 'AUTO', period: 'ONCE', rule: { action: 'course.completed', count: 1 } },
  { key: 'ship-project', type: 'CHALLENGE', title: 'Ship a project', description: 'Deploy something people can use, and show the code.', reward: 250, verification: 'EVIDENCE', period: 'ONCE', evidenceHint: 'The live link, plus the repository in the description.' },
];

export async function seedSkills(prisma: PrismaClient): Promise<void> {
  const tree = await prisma.skillTree.upsert({
    where: { slug: 'web-development' },
    update: {},
    create: {
      slug: 'web-development',
      name: 'Web Development',
      description:
        'From HTML basics to full-stack applications. The complete path to becoming a web developer.',
      category: 'Web Development',
      sortOrder: 0,
    },
  });

  const nodeIds: Record<string, string> = {};
  for (const [i, n] of WEB_DEV_NODES.entries()) {
    const fields = {
      name: n.name,
      description: n.description,
      estimatedHours: n.hours,
      difficulty: DIFFICULTY[n.difficulty],
      topics: n.topics,
      sortOrder: i,
    };
    const node = await prisma.skillNode.upsert({
      where: { treeId_slug: { treeId: tree.id, slug: n.slug } },
      update: fields,
      create: { ...fields, slug: n.slug, treeId: tree.id },
      select: { id: true },
    });
    nodeIds[n.slug] = node.id;
  }

  let prereqCount = 0;
  for (const n of WEB_DEV_NODES) {
    for (const p of n.prereqs) {
      if (!nodeIds[n.slug] || !nodeIds[p]) continue;
      await prisma.skillPrerequisite.upsert({
        where: {
          skillId_prerequisiteId: { skillId: nodeIds[n.slug], prerequisiteId: nodeIds[p] },
        },
        update: {},
        create: { skillId: nodeIds[n.slug], prerequisiteId: nodeIds[p] },
      });
      prereqCount += 1;
    }
  }

  for (const [i, q] of QUESTS.entries()) {
    const data = {
      type: q.type,
      title: q.title,
      description: q.description,
      reward: q.reward,
      verification: q.verification,
      period: q.period,
      rule: q.rule ?? Prisma.DbNull,
      evidenceHint: q.evidenceHint ?? null,
      active: true,
      sortOrder: i,
    };
    await prisma.quest.upsert({ where: { key: q.key }, update: data, create: { key: q.key, ...data } });
  }
  // Retire quests from earlier catalogues instead of deleting them, so any
  // history that points at them stays intact.
  await prisma.quest.updateMany({
    where: { key: { notIn: QUESTS.map((q) => q.key) } },
    data: { active: false },
  });

  log(
    `✓ skills: 1 tree, ${WEB_DEV_NODES.length} nodes, ${prereqCount} prerequisites, ${QUESTS.length} quests`
  );
}
