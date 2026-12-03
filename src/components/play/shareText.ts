import type { OneShotDTO } from '@/lib/play/types';

/**
 * The text a learner shares. The server's own text when it sent one; otherwise
 * built here: never the code or the answer, only the number, the tries and one
 * square per guess (green for the right one, black for a miss).
 */
export function shareTextOf(dto: Pick<OneShotDTO, 'number' | 'maxTries' | 'guesses' | 'share' | 'state'>): string {
  if (dto.share) return dto.share;
  const score = dto.state === 'solved' ? dto.guesses.length : 'X';
  const squares = dto.guesses.map((g) => (g.correct ? '\u{1F7E9}' : '⬛')).join('');
  return `North #${dto.number} ${score}/${dto.maxTries}\n${squares}`;
}
