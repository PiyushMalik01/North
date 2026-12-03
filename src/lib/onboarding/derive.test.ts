import { describe, expect, it } from 'vitest';
import { deriveProfile } from './derive';
import type { OnboardingProfile } from '@/types';

const blank: OnboardingProfile = {
  buildStyle: null,
  learnStyle: null,
  goalLean: null,
  pace: null,
  interests: [],
};

describe('deriveProfile', () => {
  it('is neutral on every axis when nothing was answered', () => {
    const p = deriveProfile(blank, '');
    expect(p.theoryVsHandsOn).toBe(50);
    expect(p.soloVsCollab).toBe(50);
    expect(p.sprintVsMarathon).toBe(50);
    expect(p.guidedVsExplore).toBe(50);
    expect(p.goal).toBeNull();
    expect(p.personalityType).toBeNull();
    expect(p.personalitySummary).toBeNull();
  });

  it('does not read a personality from Nor answers alone', () => {
    const p = deriveProfile(blank, 'x', { level: 'beginner', timeline: 'june' });
    expect(p.personalityType).toBeNull();
    expect(p.personalitySummary).toBeNull();
  });

  it('maps a shipper towards hands-on and execution', () => {
    const p = deriveProfile({ ...blank, buildStyle: 'ship' }, 'Ada');
    expect(p.theoryVsHandsOn).toBeGreaterThan(50);
    expect(p.execution).toBeGreaterThan(p.depth);
    expect(p.personalityType).toBe('Builder');
  });

  it('maps a deep worker towards theory and depth', () => {
    const p = deriveProfile({ ...blank, buildStyle: 'deep' }, 'Ada');
    expect(p.theoryVsHandsOn).toBeLessThan(50);
    expect(p.depth).toBeGreaterThan(p.execution);
  });

  it('names the combination of build and learn style', () => {
    expect(deriveProfile({ ...blank, buildStyle: 'ship', learnStyle: 'explore' }, 'x').personalityType).toBe('Trailblazer');
    expect(deriveProfile({ ...blank, buildStyle: 'deep', learnStyle: 'guided' }, 'x').personalityType).toBe('Craftsman');
    expect(deriveProfile({ ...blank, learnStyle: 'explore' }, 'x').personalityType).toBe('Explorer');
  });

  it('keeps every axis inside 0..100, which the database CHECK also enforces', () => {
    const combos: OnboardingProfile[] = [
      { ...blank, buildStyle: 'ship', learnStyle: 'explore', goalLean: 'career', pace: 'intense' },
      { ...blank, buildStyle: 'deep', learnStyle: 'guided', goalLean: 'maker', pace: 'measured' },
      blank,
    ];
    for (const c of combos) {
      const p = deriveProfile(c, 'Ada');
      for (const value of [
        p.theoryVsHandsOn,
        p.soloVsCollab,
        p.sprintVsMarathon,
        p.guidedVsExplore,
        p.depth,
        p.execution,
        p.consistency,
        p.collaboration,
        p.clarity,
      ]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  });

  it('writes a career goal in the student own words when Nor collected them', () => {
    const p = deriveProfile({ ...blank, goalLean: 'career' }, 'Ada', {
      interestFocus: 'React',
      timeline: 'June',
    });
    expect(p.goal).toBe('land a React internship by June');
  });

  it('falls back to the ranked interest when there is no free-text answer', () => {
    const p = deriveProfile(
      { ...blank, goalLean: 'maker', interests: ['Web Development'] },
      'Ada'
    );
    expect(p.goal).toContain('ship something real');
  });

  it('is deterministic - the same answers always produce the same profile', () => {
    const input: OnboardingProfile = {
      ...blank,
      buildStyle: 'ship',
      goalLean: 'career',
      interests: ['Web Development', 'Data Science'],
    };
    expect(deriveProfile(input, 'Ada', { interestFocus: 'Next.js' })).toEqual(
      deriveProfile(input, 'Ada', { interestFocus: 'Next.js' })
    );
  });
});
