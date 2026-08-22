import { describe, it, expect } from 'vitest';
import { seedProviders, seedSkills, seedCourses, seedModules, seedMaterials } from './content';

describe('catalog - providers, skills, modules and prerequisites', () => {
  const providerIds = new Set(seedProviders.map((p) => p.id));
  const skillIds = new Set(seedSkills.map((s) => s.id));
  const courseIds = new Set(seedCourses.map((c) => c.id));

  it('every course.providerId references a known provider', () => {
    for (const c of seedCourses) {
      expect(
        c.providerId != null && providerIds.has(c.providerId),
        `course "${c.id}" has unknown providerId "${c.providerId}"`
      ).toBe(true);
    }
  });

  it('every course.skillIds entry references a known skill tag', () => {
    for (const c of seedCourses) {
      for (const sid of c.skillIds ?? []) {
        expect(skillIds.has(sid), `course "${c.id}" has unknown skillId "${sid}"`).toBe(true);
      }
    }
  });

  it('every prerequisite references a known course and never itself', () => {
    for (const c of seedCourses) {
      for (const pid of c.prereqIds ?? []) {
        expect(courseIds.has(pid), `course "${c.id}" has unknown prereqId "${pid}"`).toBe(true);
        expect(pid, `course "${c.id}" lists itself as a prerequisite`).not.toBe(c.id);
      }
    }
  });

  it('the prerequisite graph is acyclic', () => {
    const prereqs = new Map(seedCourses.map((c) => [c.id, c.prereqIds ?? []]));
    const state = new Map<string, 'visiting' | 'done'>();

    const walk = (id: string, trail: string[]): void => {
      if (state.get(id) === 'done') return;
      expect(state.get(id), `prerequisite cycle at ${[...trail, id].join(' then ')}`).not.toBe(
        'visiting'
      );
      state.set(id, 'visiting');
      for (const pid of prereqs.get(id) ?? []) walk(pid, [...trail, id]);
      state.set(id, 'done');
    };

    for (const c of seedCourses) walk(c.id, []);
  });

  it('every course has a unique code, a thumbnail and a positive workload', () => {
    const codes = seedCourses.map((c) => c.code);
    expect(new Set(codes).size, 'duplicate course codes').toBe(codes.length);
    for (const c of seedCourses) {
      expect(c.code, `course "${c.id}" has no code`).toBeTruthy();
      expect(c.thumbnailUrl, `course "${c.id}" has no thumbnail`).toMatch(/^https:/);
      expect(c.externalUrl, `course "${c.id}" has no external url`).toMatch(/^https:/);
      expect(c.workloadHours ?? 0, `course "${c.id}" has no workload`).toBeGreaterThan(0);
    }
  });

  it('module numbers are contiguous from 1 within each course', () => {
    for (const c of seedCourses) {
      const numbers = seedModules
        .filter((m) => m.courseId === c.id)
        .map((m) => m.moduleNumber)
        .sort((a, b) => a - b);
      expect(numbers.length, `course "${c.id}" has no modules`).toBeGreaterThan(0);
      expect(numbers, `course "${c.id}" has non-contiguous module numbers`).toEqual(
        numbers.map((_, i) => i + 1)
      );
    }
  });

  it('every module belongs to a known course and has positive hours', () => {
    for (const m of seedModules) {
      expect(courseIds.has(m.courseId), `module "${m.id}" has unknown courseId`).toBe(true);
      expect(m.estimatedHours, `module "${m.id}" has hours=${m.estimatedHours}`).toBeGreaterThan(0);
      expect(m.description.length, `module "${m.id}" has no description`).toBeGreaterThan(0);
    }
  });

  it('module hours never exceed the course workload', () => {
    for (const c of seedCourses) {
      const sum = seedModules
        .filter((m) => m.courseId === c.id)
        .reduce((total, m) => total + m.estimatedHours, 0);
      expect(
        Math.round(sum),
        `course "${c.id}" modules sum to ${sum}h against a ${c.workloadHours}h workload`
      ).toBeLessThanOrEqual(c.workloadHours ?? 0);
    }
  });

  it('every external url is absolute https', () => {
    for (const m of seedMaterials) {
      expect(m.url, `material "${m.id}" has a non-https url`).toMatch(/^https:/);
    }
    for (const m of seedModules) {
      if (m.url) expect(m.url, `module "${m.id}" has a non-https url`).toMatch(/^https:/);
    }
    for (const p of seedProviders) {
      expect(p.websiteUrl, `provider "${p.id}" has a non-https url`).toMatch(/^https:/);
    }
  });

  it('all provider, skill and module ids are unique', () => {
    for (const [label, ids] of [
      ['provider', seedProviders.map((p) => p.id)],
      ['skill', seedSkills.map((s) => s.id)],
      ['module', seedModules.map((m) => m.id)],
    ] as const) {
      expect(new Set(ids).size, `duplicate ${label} ids`).toBe(ids.length);
    }
  });

  it('every skill tag is used by at least one course', () => {
    const used = new Set(seedCourses.flatMap((c) => c.skillIds ?? []));
    for (const s of seedSkills) {
      expect(used.has(s.id), `skill "${s.id}" is not used by any course`).toBe(true);
    }
  });
});
