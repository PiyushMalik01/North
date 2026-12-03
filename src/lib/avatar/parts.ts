import { z } from 'zod';
import { INK, PASTEL } from '@/components/app/ui/palette';

/** One choice for a part. `color` is only set on the colour parts. */
export interface AvatarOption {
  id: string;
  label: string;
  color?: string;
}

const opts = (...labels: string[]): AvatarOption[] =>
  labels.map((label) => ({ id: label.toLowerCase().replace(/\s+/g, '-'), label }));

const tones = (entries: [string, string][]): AvatarOption[] =>
  entries.map(([label, color]) => ({ id: label.toLowerCase(), label, color }));

/** The builder draws from this list and the server validates against it.
 *  The first option of every part is its default. */
export const AVATAR_PARTS = {
  skin: tones([
    ['Peach', PASTEL.peach.deco],
    ['Salmon', PASTEL.salmon.deco],
    ['Gold', PASTEL.gold.fill],
    ['Pink', PASTEL.pink.fill],
    ['Mint', PASTEL.mint.fill],
    ['Blue', PASTEL.blue.fill],
  ]),
  hair: opts('Short', 'Long', 'Bun', 'Spiky', 'Curly', 'Bald'),
  hairColor: tones([
    ['Ink', INK],
    ['Purple', PASTEL.purple.deco],
    ['Blue', PASTEL.blue.deco],
    ['Green', PASTEL.green.deco],
    ['Salmon', PASTEL.salmon.deco],
    ['Gold', PASTEL.gold.deco],
  ]),
  eyes: opts('Dots', 'Happy', 'Wide', 'Sleepy'),
  mouth: opts('Smile', 'Grin', 'Flat', 'Open'),
  accessory: opts('None', 'Glasses', 'Round glasses', 'Headband', 'Earring'),
  background: tones([
    ['Purple', PASTEL.purple.fill],
    ['Gold', PASTEL.gold.fill],
    ['Pink', PASTEL.pink.fill],
    ['Mint', PASTEL.mint.fill],
    ['Blue', PASTEL.blue.fill],
    ['Peach', PASTEL.peach.fill],
  ]),
} as const satisfies Record<string, AvatarOption[]>;

export type AvatarPart = keyof typeof AVATAR_PARTS;
export const AVATAR_PART_NAMES = Object.keys(AVATAR_PARTS) as AvatarPart[];
export type AvatarDescription = Record<AvatarPart, string>;

const ids = (part: AvatarPart) => AVATAR_PARTS[part].map((o) => o.id);

/** Partial is allowed (missing parts fall back to the default); unknown parts
 *  and unknown option ids are rejected. */
export const avatarSchema = z
  .object(
    Object.fromEntries(
      AVATAR_PART_NAMES.map((p) => [
        p,
        z.string().refine((v) => ids(p).includes(v), 'Unknown option').optional(),
      ])
    ) as Record<AvatarPart, z.ZodOptional<z.ZodString>>
  )
  .strict();

export const DEFAULT_AVATAR = Object.fromEntries(
  AVATAR_PART_NAMES.map((p) => [p, AVATAR_PARTS[p][0].id])
) as AvatarDescription;

/** Anything stored or received to a complete description; never throws. */
export function resolveAvatar(raw: unknown): AvatarDescription {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out = { ...DEFAULT_AVATAR };
  for (const p of AVATAR_PART_NAMES) {
    const v = src[p];
    if (typeof v === 'string' && ids(p).includes(v)) out[p] = v;
  }
  return out;
}

export function randomAvatar(rand: () => number = Math.random): AvatarDescription {
  const out = { ...DEFAULT_AVATAR };
  for (const p of AVATAR_PART_NAMES) {
    const list = AVATAR_PARTS[p];
    out[p] = list[Math.floor(rand() * list.length)].id;
  }
  return out;
}

export function colorOf(part: AvatarPart, id: string): string {
  return AVATAR_PARTS[part].find((o) => o.id === id)?.color ?? INK;
}
