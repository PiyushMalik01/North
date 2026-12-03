'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Dices, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import {
  AVATAR_PARTS,
  AVATAR_PART_NAMES,
  randomAvatar,
  resolveAvatar,
  type AvatarDescription,
  type AvatarPart,
} from '@/lib/avatar/parts';
import { setMyAvatar } from '@/lib/avatar/useMyAvatar';
import type { UserProfileView } from '@/lib/profile/service';

const LABELS: Record<AvatarPart, string> = {
  skin: 'Skin',
  hair: 'Hair',
  hairColor: 'Hair colour',
  eyes: 'Eyes',
  mouth: 'Mouth',
  accessory: 'Accessory',
  background: 'Background',
};

const pill = 'rounded-full px-3 py-1.5 text-[12px] font-semibold transition-opacity';

/** Build an avatar from a fixed set of parts. Stored as a description, never an image. */
export function AvatarPanel({ profile }: { profile: UserProfileView }) {
  const [saved, setSaved] = useState<AvatarDescription>(resolveAvatar(profile.avatar));
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);
  const dirty = AVATAR_PART_NAMES.some((p) => draft[p] !== saved[p]);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: draft }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(body.error ?? 'Could not save your avatar.');
        return;
      }
      setSaved(draft);
      setMyAvatar(draft);
      toast.success('Avatar saved');
    } catch {
      toast.error('Could not reach the server.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel className="mt-6 space-y-4">
      <PanelTitle>Avatar</PanelTitle>
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="flex shrink-0 flex-col items-center gap-3">
          <BuiltAvatar value={draft} size={128} label="Avatar preview" />
          <button
            type="button"
            onClick={() => setDraft(randomAvatar())}
            className={cn(
              pill,
              'inline-flex items-center gap-1.5 border border-[var(--line)] text-[var(--ink)] hover:opacity-70'
            )}
          >
            <Dices size={14} /> Randomise
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          {AVATAR_PART_NAMES.map((part) => (
            <div key={part} role="group" aria-label={LABELS[part]}>
              <p className="mb-1 text-[11px] font-semibold text-[var(--ink-2)]">{LABELS[part]}</p>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_PARTS[part].map((o) => {
                  const on = draft[part] === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setDraft((d) => ({ ...d, [part]: o.id }))}
                      className={cn(
                        pill,
                        'inline-flex items-center gap-1.5 border',
                        on
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--active-fg)]'
                          : 'border-[var(--line)] text-[var(--ink)] hover:opacity-70'
                      )}
                    >
                      {o.color && (
                        <span
                          aria-hidden
                          className={cn(
                            'h-3 w-3 rounded-full border',
                            // On the pressed (ink) button a line-coloured ring vanishes.
                            on ? 'border-[var(--active-fg)]' : 'border-[var(--line)]'
                          )}
                          style={{ background: o.color }}
                        />
                      )}
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={save}
        disabled={!dirty || saving}
        className={cn(
          'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold',
          'transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40'
        )}
        style={{ background: 'var(--ink)', color: 'var(--active-fg)' }}
      >
        <Save size={14} />
        {saving ? 'Saving…' : 'Save avatar'}
      </button>
    </Panel>
  );
}
