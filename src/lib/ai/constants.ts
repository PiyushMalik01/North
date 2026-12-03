/**
 * ChatGPT / Codex device-authorization endpoints.
 *
 * CAVEAT, deliberately recorded here: `CODEX_API_ENDPOINT` is ChatGPT's private
 * `backend-api` surface and the default client id is the Codex CLI's own. This
 * is not a documented or versioned OpenAI integration and can break without
 * notice. The supported path is an API key (`OPENAI_API_KEY`, or the key form in
 * /admin/ai); the OAuth path exists so an operator with a ChatGPT subscription
 * can use it instead, and is opt-in via `CHATGPT_OAUTH_ENABLED`.
 */
export const OPENAI_CONSTANTS = {
  CLIENT_ID: process.env.CHATGPT_CLIENT_ID?.trim() || 'app_EMoamEEZ73f0CkXaXp7hrann',
  DEVICE_CODE_ENDPOINT: 'https://auth.openai.com/api/accounts/deviceauth/usercode',
  POLL_ENDPOINT: 'https://auth.openai.com/api/accounts/deviceauth/token',
  TOKEN_EXCHANGE_ENDPOINT: 'https://auth.openai.com/oauth/token',
  REDIRECT_URI: 'https://auth.openai.com/deviceauth/callback',
  CODEX_API_ENDPOINT: 'https://chatgpt.com/backend-api/codex/responses',
  VERIFICATION_URL: 'https://auth.openai.com/codex/device',
  POLL_INTERVAL_MS: 5000,
  DEVICE_CODE_EXPIRY_S: 600,
} as const;

/** The OAuth path is off unless an operator explicitly turns it on. */
export const chatgptOAuthEnabled = process.env.CHATGPT_OAUTH_ENABLED === 'true';

/** Shape check only - a live check happens on connect. */
export function looksLikeOpenAIKey(key: string): boolean {
  return /^sk-[A-Za-z0-9_-]{20,}$/.test(key);
}
