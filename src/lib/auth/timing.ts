/**
 * A real bcrypt hash (cost 12, the same cost registration uses) of a random
 * value that was thrown away. Sign-in compares against it when the email is
 * unknown or has no password, so that path costs the same as a wrong password
 * and the response time does not reveal which emails have accounts.
 *
 * It must stay a well-formed 60-character hash: bcryptjs rejects anything else
 * immediately, which is exactly the timing difference this exists to hide.
 */
export const PLACEHOLDER_PASSWORD_HASH =
  '$2b$12$Tbnd8HtQAwebrYjSYxN0n.JbcfjROlezLGjpzJ167MlqRxwfpPFmi';

/** Sign-in attempts allowed per email, and per caller address, in one window. */
export const SIGN_IN_LIMIT_PER_EMAIL = 10;
export const SIGN_IN_LIMIT_PER_CALLER = 30;
export const SIGN_IN_WINDOW_MS = 15 * 60_000;
