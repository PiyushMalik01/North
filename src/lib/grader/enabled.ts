/**
 * Whether the server may execute submitted code.
 *
 * Off unless `GRADER_ENABLED` is exactly "true". The current runner is built on
 * Node's `vm` module, which Node documents as not being a security mechanism,
 * so it must not run on a deployment that holds real secrets. This is an
 * environment variable rather than a database flag on purpose: turning it on
 * should need deploy access, not a click in the admin panel.
 */
export function graderEnabled(): boolean {
  return process.env.GRADER_ENABLED === 'true';
}
