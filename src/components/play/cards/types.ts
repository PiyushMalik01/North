import type { JsonValue } from '@/lib/play/types';

/**
 * What the player gives every card kind. The player owns open, the clock,
 * sending the answer, the verdict and moving on; a card only shows its payload,
 * collects a response and, once `reveal` arrives, shows the right answer.
 */
export interface CardProps {
  payload: JsonValue;
  calm: boolean;
  /** True from the moment a response is sent: the card takes no more input. */
  locked: boolean;
  /** The server's kind-specific answer, once the card is answered. */
  reveal: JsonValue | null;
  /** Status of the last answer that failed, until the next send; null otherwise. */
  failed?: { status: number; message: string } | null;
  /** Hand the learner's response to the player. Called once per card. */
  onRespond: (response: JsonValue) => void;
}
