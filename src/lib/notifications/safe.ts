import { notify, type NotifyInput } from './service';

/**
 * Send an inbox message from inside another action. The action has already
 * committed, so a failure here is logged and swallowed, never raised.
 */
export async function notifySafe(userId: string, input: NotifyInput): Promise<void> {
  try {
    await notify(userId, input);
  } catch (err) {
    console.error('[notify]', input.key ?? input.kind, err);
  }
}
