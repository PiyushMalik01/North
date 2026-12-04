import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { curriculum } from '../../../prisma/seeds/data/curriculum';
import { lessonExtras } from '../../../prisma/seeds/data/lesson-extras';
import { seedSkills, TREE_SLUG, xpForHours } from '../../../prisma/seeds/skills';

vi.spyOn(console, 'log').mockImplementation(() => {});

async function counts() {
  const [nodes, retired, edges, lessons, branches] = await Promise.all([
    prisma.skillNode.count({ where: { retiredAt: null } }),
    prisma.skillNode.count({ where: { retiredAt: { not: null } } }),
    prisma.skillPrerequisite.count(),
    prisma.learningContent.count(),
    prisma.skillBranch.count(),
  ]);
  return { nodes, retired, edges, lessons, branches };
}

describe('skill tree seed', () => {
  it('writes the whole curriculum into an empty database', async () => {
    await seedSkills(prisma);

    const expectedEdges = curriculum.reduce((sum, s) => sum + s.prerequisites.length, 0);
    const expectedLessons =
      curriculum.reduce((sum, s) => sum + s.lessons.length, 0) +
      Object.values(lessonExtras).reduce((sum, e) => sum + 1 + e.videos.length, 0);
    expect(await counts()).toEqual({
      nodes: curriculum.length,
      retired: 0,
      edges: expectedEdges,
      lessons: expectedLessons,
      branches: 6,
    });

    const capstone = await prisma.skillNode.findFirstOrThrow({
      where: { slug: 'capstone-saas' },
      include: { branch: true, prerequisites: true },
    });
    expect(capstone.branch?.slug).toBe('ship-it');
    expect(capstone.xp).toBe(xpForHours(40));
    expect(capstone.passPercent).toBe(70);
    expect(capstone.prerequisites).toHaveLength(7);
  });

  it('labels note lessons with a body as North and everything else as curated', async () => {
    await seedSkills(prisma);
    const notes =
      curriculum.flatMap((s) => s.lessons).filter((l) => l.kind === 'note' && l.body).length +
      Object.keys(lessonExtras).length;
    expect(await prisma.learningContent.count({ where: { origin: 'NORTH' } })).toBe(notes);
    expect(await prisma.learningContent.count({ where: { status: 'DRAFT' } })).toBe(0);
  });

  it('changes nothing when it runs a second time', async () => {
    await seedSkills(prisma);
    const first = await counts();
    const ids = await prisma.skillNode.findMany({ select: { id: true }, orderBy: { id: 'asc' } });

    await seedSkills(prisma);

    expect(await counts()).toEqual(first);
    expect(
      await prisma.skillNode.findMany({ select: { id: true }, orderBy: { id: 'asc' } })
    ).toEqual(ids);
  });

  it('seeds a North note, a checkpoint on every published lesson and the YouTube videos', async () => {
    await seedSkills(prisma);
    const slugs = Object.keys(lessonExtras);
    for (const slug of slugs) {
      const note = await prisma.learningContent.findFirstOrThrow({
        where: { key: 'north-note', skill: { slug } },
      });
      expect(note.explainPrompt).toBeTruthy();
      expect(note.modelAnswer).toBeTruthy();
      expect(note.explainRubric.length).toBeGreaterThanOrEqual(2);
      expect(note.explainRubric.length).toBeLessThanOrEqual(4);
      for (const point of note.explainRubric) expect(point.length).toBeLessThan(120);
    }
    expect(
      await prisma.learningContent.count({
        where: { status: 'PUBLISHED', checkpoint: null, skill: { slug: { in: slugs } } },
      })
    ).toBe(0);

    const videos = await prisma.learningContent.findMany({
      where: { key: 'video-1', type: 'VIDEO' },
      select: { url: true },
    });
    expect(videos).toHaveLength(21);
    for (const v of videos) expect(v.url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
  });

  it('keeps checkpoints, and an admin edit to one, across a re-seed', async () => {
    await seedSkills(prisma);
    const before = await prisma.lessonCheckpoint.count();
    expect(before).toBeGreaterThan(0);
    const one = await prisma.lessonCheckpoint.findFirstOrThrow();
    await prisma.lessonCheckpoint.update({ where: { id: one.id }, data: { prompt: 'Edited by an admin' } });

    await seedSkills(prisma);

    expect(await prisma.lessonCheckpoint.count()).toBe(before);
    expect((await prisma.lessonCheckpoint.findUniqueOrThrow({ where: { id: one.id } })).prompt).toBe(
      'Edited by an admin'
    );
  });

  it('produces a tree with no cycles, where every node can be reached', async () => {
    await seedSkills(prisma);
    const nodes = await prisma.skillNode.findMany({
      where: { retiredAt: null },
      select: { id: true, prerequisites: { select: { prerequisiteId: true } } },
    });

    const cleared = new Set<string>();
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const node of nodes) {
        if (cleared.has(node.id)) continue;
        if (node.prerequisites.every((p) => cleared.has(p.prerequisiteId))) {
          cleared.add(node.id);
          progressed = true;
        }
      }
    }
    expect(cleared.size).toBe(nodes.length);
  });

  it('renames the earlier tree in place and retires what it no longer has', async () => {
    const base = {
      description: 'Earlier node',
      estimatedHours: 1,
      difficulty: 'BEGINNER',
    } as const;
    const tree = await prisma.skillTree.create({
      data: { slug: TREE_SLUG, name: 'Web Development', description: 'Earlier', category: 'Web' },
    });
    const html = await prisma.skillNode.create({
      data: { ...base, slug: 'html', name: 'HTML Fundamentals', treeId: tree.id },
    });
    const javascript = await prisma.skillNode.create({
      data: { ...base, slug: 'javascript', name: 'JavaScript Essentials', treeId: tree.id },
    });
    const dom = await prisma.skillNode.create({
      data: { ...base, slug: 'dom', name: 'DOM Manipulation', treeId: tree.id },
    });
    await prisma.skillPrerequisite.createMany({
      data: [
        { skillId: javascript.id, prerequisiteId: html.id },
        { skillId: dom.id, prerequisiteId: javascript.id },
      ],
    });
    const assessment = await prisma.assessment.create({
      data: {
        type: 'CODING',
        title: 'Earlier assessment',
        description: 'Attached before the curriculum arrived',
        skillId: html.id,
        difficulty: 'BEGINNER',
      },
    });

    await seedSkills(prisma);

    // Same rows, new slugs: nothing that pointed at them was orphaned.
    expect((await prisma.skillNode.findUniqueOrThrow({ where: { id: html.id } })).slug).toBe(
      'html-css-essentials'
    );
    expect((await prisma.skillNode.findUniqueOrThrow({ where: { id: javascript.id } })).slug).toBe(
      'js-modern'
    );
    expect(await prisma.assessment.findUnique({ where: { id: assessment.id } })).not.toBeNull();

    const retired = await prisma.skillNode.findUniqueOrThrow({ where: { id: dom.id } });
    expect(retired.retiredAt).not.toBeNull();

    // The earlier edges are gone; only the curriculum's remain.
    expect(
      await prisma.skillPrerequisite.findUnique({
        where: { skillId_prerequisiteId: { skillId: javascript.id, prerequisiteId: html.id } },
      })
    ).toBeNull();
    expect(await prisma.skillPrerequisite.count({ where: { skillId: dom.id } })).toBe(0);
    expect(await prisma.skillNode.count({ where: { retiredAt: null } })).toBe(curriculum.length);
  });
});
