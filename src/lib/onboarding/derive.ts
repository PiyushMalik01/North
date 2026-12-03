import type { OnboardingProfile } from '@/types';
import { buildReadback, interestLabels } from '@/lib/onboarding/profile';

/**
 * Turn the inferred onboarding profile into the columns `UserProfile` actually
 * has. Pure and deterministic, so it can be unit-tested and so the same answers
 * always produce the same profile.
 *
 * Every one of these columns existed in the schema and was written by nothing:
 * the whole onboarding result lived in localStorage and was lost when the
 * browser was cleared or the user switched device.
 */

/** The midpoint on a 0-100 axis: "we have no signal either way". */
const NO_SIGNAL = 50;

interface DerivedProfile {
  interests: string[];
  goal: string | null;
  /** Null when no personality question was answered: nothing is invented. */
  personalityType: string | null;
  personalitySummary: string | null;
  theoryVsHandsOn: number;
  soloVsCollab: number;
  sprintVsMarathon: number;
  guidedVsExplore: number;
  depth: number;
  execution: number;
  consistency: number;
  collaboration: number;
  clarity: number;
}

function personalityType(profile: OnboardingProfile): string {
  const { buildStyle, learnStyle } = profile;
  if (buildStyle === 'ship' && learnStyle === 'explore') return 'Trailblazer';
  if (buildStyle === 'ship') return 'Builder';
  if (buildStyle === 'deep' && learnStyle === 'guided') return 'Craftsman';
  if (buildStyle === 'deep') return 'Analyst';
  if (learnStyle === 'explore') return 'Explorer';
  if (learnStyle === 'guided') return 'Navigator';
  return 'Newcomer';
}

/**
 * A short, concrete goal statement. `interestFocus` and `timeline` are the
 * free-text answers Nor collected, so the goal reads like the student's own
 * words rather than a category label.
 */
function goalStatement(
  profile: OnboardingProfile,
  answers: { interestFocus?: string; timeline?: string }
): string | null {
  const focus = answers.interestFocus?.trim() || interestLabels(profile)[0] || null;
  const when = answers.timeline?.trim();

  if (profile.goalLean === 'career') {
    const target = focus ? `land a ${focus} internship` : 'land an internship';
    return when ? `${target} by ${when}` : target;
  }
  if (profile.goalLean === 'maker') {
    return focus ? `ship something real with ${focus}` : 'ship something real';
  }
  return focus ? `get good at ${focus}` : null;
}

export function deriveProfile(
  profile: OnboardingProfile,
  name: string,
  answers: { interestFocus?: string; level?: string; timeline?: string } = {}
): DerivedProfile {
  // Higher = more hands-on. A shipper learns by doing; a deep worker reads first.
  const theoryVsHandsOn =
    profile.buildStyle === 'ship' ? 80 : profile.buildStyle === 'deep' ? 35 : NO_SIGNAL;

  // Higher = more self-directed exploration.
  const guidedVsExplore =
    profile.learnStyle === 'explore' ? 80 : profile.learnStyle === 'guided' ? 25 : NO_SIGNAL;

  // Higher = short intense sprints.
  const sprintVsMarathon =
    profile.pace === 'intense' ? 80 : profile.pace === 'measured' ? 30 : NO_SIGNAL;

  // Only the dilemmas drive the personality; Nor's answers shape the goal.
  const answered = !!(profile.buildStyle || profile.learnStyle || profile.goalLean || profile.pace);

  return {
    interests: profile.interests,
    goal: goalStatement(profile, answers),
    personalityType: answered ? personalityType(profile) : null,
    personalitySummary: answered ? buildReadback(profile, name).join(' ') : null,

    theoryVsHandsOn,
    // Onboarding asks nothing about working alone or together yet.
    soloVsCollab: NO_SIGNAL,
    sprintVsMarathon,
    guidedVsExplore,

    // Attribute axes start from the same signal. They move with real activity
    // afterwards; this is the opening read, not a permanent score.
    depth: profile.buildStyle === 'deep' ? 70 : profile.buildStyle === 'ship' ? 45 : NO_SIGNAL,
    execution: profile.buildStyle === 'ship' ? 70 : profile.buildStyle === 'deep' ? 45 : NO_SIGNAL,
    consistency: profile.pace === 'measured' ? 65 : profile.pace === 'intense' ? 55 : NO_SIGNAL,
    collaboration: NO_SIGNAL,
    clarity: NO_SIGNAL,
  };
}
