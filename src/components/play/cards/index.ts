import type { ComponentType } from 'react';
import type { PlayKind } from '@/lib/play/types';
import type { CardProps } from './types';
import { EchoCard, QuizCard } from './ChoiceCard';

/**
 * One component per card kind. To add a kind: build a component that takes
 * `CardProps` and add it here. The player needs no other change.
 */
export const CARDS: Partial<Record<PlayKind, ComponentType<CardProps>>> = {
  QUIZ: QuizCard,
  ECHO: EchoCard,
};
