import { prisma } from '@/lib/prisma';
import { decrypt, encrypt, isEncryptionConfigured } from '@/lib/crypto/secrets';
import { NOR_SYSTEM_PROMPT } from '@/lib/ai/nor-system-prompt';

/**
 * AI connection config lives in the `AIConfig` table as a single `singleton`
 * row, so credentials survive restarts and are shared across instances.
 *
 * Credential columns hold AES-256-GCM ciphertext (see lib/crypto/secrets).
 * Nothing outside this module should read them: `getConnectionStatus()` is the
 * only shape that ever reaches a client, and it contains no key material.
 */

const SINGLETON_ID = 'singleton';
export const DEFAULT_MODEL = 'gpt-4o-mini';
export const DEFAULT_TEMPERATURE = 0.7;

/** Models the server will actually accept. An arbitrary string used to be
 *  writable straight through to the provider. */
export const ALLOWED_MODELS = [
  'gpt-4o-mini',
  'gpt-4o',
  'gpt-4.1',
  'gpt-4.1-mini',
  'gpt-5',
  'gpt-5.2',
] as const;

export type AllowedModel = (typeof ALLOWED_MODELS)[number];

export function isAllowedModel(value: string): value is AllowedModel {
  return (ALLOWED_MODELS as readonly string[]).includes(value);
}

export type KeySource = 'database' | 'environment' | null;

export interface AIConnectionConfig {
  openaiApiKey: string | null;
  openaiKeyHint: string | null;
  /** Where the active key came from. An environment key cannot be disconnected
   *  from the admin UI, and the panel has to say so rather than silently fail. */
  openaiKeySource: KeySource;
  chatgptAccessToken: string | null;
  chatgptRefreshToken: string | null;
  chatgptAccountId: string | null;
  chatgptExpiresAt: Date | null;
  model: string;
  temperature: number;
  systemPrompt: string;
}

const FALLBACK: AIConnectionConfig = {
  openaiApiKey: null,
  openaiKeyHint: null,
  openaiKeySource: null,
  chatgptAccessToken: null,
  chatgptRefreshToken: null,
  chatgptAccountId: null,
  chatgptExpiresAt: null,
  model: DEFAULT_MODEL,
  temperature: DEFAULT_TEMPERATURE,
  systemPrompt: NOR_SYSTEM_PROMPT,
};

type WritablePatch = Partial<{
  openaiApiKey: string | null;
  openaiKeyHint: string | null;
  chatgptAccessToken: string | null;
  chatgptRefreshToken: string | null;
  chatgptAccountId: string | null;
  chatgptExpiresAt: Date | null;
  model: string;
  temperature: number;
  systemPrompt: string | null;
}>;

/**
 * A key supplied by the environment. `.env.example` has always documented
 * `OPENAI_API_KEY`, but nothing read it — the only way to configure AI was
 * through the admin UI, which is unavailable during a fresh deploy. The
 * database always wins when both are present.
 */
function envKey(): string | null {
  return process.env.OPENAI_API_KEY?.trim() || null;
}

function envModel(): string | null {
  const model = process.env.OPENAI_MODEL?.trim();
  return model && isAllowedModel(model) ? model : null;
}

async function readConfig(): Promise<AIConnectionConfig> {
  const row = await prisma.aIConfig.findUnique({ where: { id: SINGLETON_ID } });
  if (!row) {
    const fromEnv = envKey();
    return {
      ...FALLBACK,
      openaiApiKey: fromEnv,
      openaiKeyHint: fromEnv ? fromEnv.slice(-4) : null,
      openaiKeySource: fromEnv ? 'environment' : null,
      model: envModel() ?? FALLBACK.model,
    };
  }

  const storedKey = decrypt(row.openaiApiKey);
  const key = storedKey ?? envKey();

  return {
    openaiApiKey: key,
    openaiKeyHint: row.openaiKeyHint ?? (key ? key.slice(-4) : null),
    openaiKeySource: storedKey ? 'database' : key ? 'environment' : null,
    chatgptAccessToken: decrypt(row.chatgptAccessToken),
    chatgptRefreshToken: decrypt(row.chatgptRefreshToken),
    chatgptAccountId: row.chatgptAccountId,
    chatgptExpiresAt: row.chatgptExpiresAt,
    model: row.model,
    temperature: row.temperature,
    systemPrompt: row.systemPrompt?.trim() || NOR_SYSTEM_PROMPT,
  };
}

async function writeConfig(patch: WritablePatch): Promise<void> {
  await prisma.aIConfig.upsert({
    where: { id: SINGLETON_ID },
    create: { id: SINGLETON_ID, ...patch },
    update: patch,
  });
}

/** Server-only. Returns decrypted credentials — never send this to a client. */
export async function getAIConfig(): Promise<Readonly<AIConnectionConfig>> {
  return readConfig();
}

function requireEncryption(): void {
  if (!isEncryptionConfigured()) {
    throw new Error(
      'SECRETS_ENCRYPTION_KEY is not set. Refusing to store a provider credential in plaintext.'
    );
  }
}

export async function setOpenAIKey(apiKey: string): Promise<void> {
  requireEncryption();
  await writeConfig({
    openaiApiKey: encrypt(apiKey),
    openaiKeyHint: apiKey.slice(-4),
  });
}

export async function setChatGPTConnection(args: {
  accessToken: string;
  refreshToken?: string | null;
  accountId?: string | null;
  expiresAt?: Date | null;
}): Promise<void> {
  requireEncryption();
  await writeConfig({
    chatgptAccessToken: encrypt(args.accessToken),
    chatgptRefreshToken: args.refreshToken ? encrypt(args.refreshToken) : null,
    chatgptAccountId: args.accountId ?? null,
    chatgptExpiresAt: args.expiresAt ?? null,
  });
}

export async function clearOpenAIKey(): Promise<void> {
  await writeConfig({ openaiApiKey: null, openaiKeyHint: null });
}

export async function clearChatGPTConnection(): Promise<void> {
  await writeConfig({
    chatgptAccessToken: null,
    chatgptRefreshToken: null,
    chatgptAccountId: null,
    chatgptExpiresAt: null,
  });
}

export async function setGenerationSettings(patch: {
  model?: string;
  temperature?: number;
  systemPrompt?: string | null;
}): Promise<void> {
  const update: WritablePatch = {};
  if (patch.model !== undefined) {
    if (!isAllowedModel(patch.model)) throw new Error(`Unsupported model: ${patch.model}`);
    update.model = patch.model;
  }
  if (patch.temperature !== undefined) {
    if (!Number.isFinite(patch.temperature) || patch.temperature < 0 || patch.temperature > 2) {
      throw new Error('temperature must be between 0 and 2');
    }
    update.temperature = patch.temperature;
  }
  if (patch.systemPrompt !== undefined) {
    update.systemPrompt = patch.systemPrompt?.trim() ? patch.systemPrompt.trim() : null;
  }
  if (Object.keys(update).length > 0) await writeConfig(update);
}

export interface ConnectionStatus {
  oauth: { connected: boolean; accountId: string | null; expiresAt: string | null };
  /** `hint` is the last four characters only — enough to tell two keys apart,
   *  not enough to be useful on its own. Admin-only, like the rest of this. */
  apiKey: { connected: boolean; hint: string | null; source: KeySource };
  model: string;
  temperature: number;
  systemPrompt: string;
  allowedModels: readonly string[];
  encryptionConfigured: boolean;
}

export async function getConnectionStatus(): Promise<ConnectionStatus> {
  const cfg = await readConfig();
  return {
    oauth: {
      connected: cfg.chatgptAccessToken !== null,
      accountId: cfg.chatgptAccountId,
      expiresAt: cfg.chatgptExpiresAt?.toISOString() ?? null,
    },
    apiKey: {
      connected: cfg.openaiApiKey !== null,
      hint: cfg.openaiKeyHint,
      source: cfg.openaiKeySource,
    },
    model: cfg.model,
    temperature: cfg.temperature,
    systemPrompt: cfg.systemPrompt,
    allowedModels: ALLOWED_MODELS,
    encryptionConfigured: isEncryptionConfigured(),
  };
}

export async function getActiveProvider(): Promise<'openai' | 'chatgpt' | null> {
  const cfg = await readConfig();
  if (cfg.openaiApiKey) return 'openai';
  if (cfg.chatgptAccessToken) return 'chatgpt';
  return null;
}
