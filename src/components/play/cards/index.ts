import type { ComponentType } from 'react';
import type { PlayKind } from '@/lib/play/types';
import type { CardProps } from './types';
import { BigOCard } from './BigOCard';
import { DuetCard } from './DuetCard';
import { BugHuntCard } from './BugHuntCard';
import { EchoCard, QuizCard } from './ChoiceCard';
import { EventLoopCard } from './EventLoopCard';
import { ParsonsCard } from './ParsonsCard';
import { PredictCard } from './PredictCard';
import { RegexCard } from './RegexCard';
import { StitchCard } from './StitchCard';
import { SwipeSortCard } from './SwipeSortCard';
import { WaitForItCard } from './WaitForItCard';

/**
 * One component per card kind. To add a kind: build a component that takes
 * `CardProps` and add it here. The player needs no other change.
 */
export const CARDS: Partial<Record<PlayKind, ComponentType<CardProps>>> = {
  QUIZ: QuizCard,
  ECHO: EchoCard,
  PREDICT: PredictCard,
  BUG_HUNT: BugHuntCard,
  PARSONS: ParsonsCard,
  WAIT_FOR_IT: WaitForItCard,
  SWIPE_SORT: SwipeSortCard,
  EVENT_LOOP: EventLoopCard,
  BIG_O: BigOCard,
  REGEX: RegexCard,
  DUET: DuetCard,
  STITCH: StitchCard,
};
