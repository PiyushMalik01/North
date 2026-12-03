import type { NorFault } from './useNorChat';

/** Every fault gets a sentence that is true and tells you what to do. */
export function faultMessage(fault: NorFault, hasCode: boolean): string | null {
  switch (fault) {
    case 'offline':
      return 'Nor is not connected to an AI provider yet. An admin can set one up in /admin/ai.';
    case 'signed-out':
      return 'Your session ended. Sign in again to keep chatting.';
    case 'rate-limited':
      return 'That is a lot of questions at once. Give it a minute and try again.';
    case 'too-long':
      return hasCode
        ? 'That is too long for Nor. Shorten your message, or turn off Include my code, and try again.'
        : 'That message is too long. Shorten it and try again.';
    case 'network':
      return 'Could not reach North. Check your connection and try again.';
    case 'clear-failed':
      return 'Could not clear the conversation, so it is still stored. Check your connection and try again.';
    case 'history-failed':
      return 'Could not load your earlier conversation. Close Nor and open it again to retry; you can still chat meanwhile.';
    case 'failed':
      return 'That did not go through. Try again in a moment.';
    default:
      return null;
  }
}
