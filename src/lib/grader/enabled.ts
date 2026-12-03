/**
 * Whether the server can run submitted code: true when `PISTON_URL` points at a
 * code runner. Code never runs in this process, so there is nothing else to gate.
 * It is an environment variable rather than a database flag on purpose: pointing
 * the app at a runner should need deploy access, not a click in the admin panel.
 */
export function graderEnabled(): boolean {
  return Boolean(process.env.PISTON_URL);
}
