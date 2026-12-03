// Onboarding Types
export type YearValue = '1st' | '2nd' | '3rd' | '4th' | 'grad';

export interface OnboardingData {
  name: string;
  college: string;
  year: YearValue;
  loves: string[]; // love-card ids swiped right → interests
  choices: Record<string, DilemmaSide>; // dilemma id → chosen side
  norAnswers: {
    interestFocus?: string;
    level?: string;
    timeline?: string;
  };
}

export type DilemmaSide = 'blue' | 'red';

export interface LoveCard {
  id: string;
  statement: string;
  domains: string[]; // SKILL_CATEGORIES this card maps to
}

export interface Dilemma {
  id: string;
  prompt: string;
  blue: string;
  red: string;
}

export interface OnboardingProfile {
  buildStyle: 'ship' | 'deep' | null;
  learnStyle: 'guided' | 'explore' | null;
  goalLean: 'career' | 'maker' | null;
  pace: 'intense' | 'measured' | null;
  interests: string[]; // domain names, ranked
}

// Blog Types
export interface BlogArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  summary: string;
  sections: { heading: string; content: string; bullets?: string[] }[];
}

export interface ResearchInsight {
  id: string;
  title: string;
  stats: { value: string; label: string }[];
  bullets: string[];
  northPosition: string;
}
