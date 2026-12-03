'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useOnboardingStore } from '@/store/onboardingStore';
import { saveKnownSkills } from '@/lib/platform/sync';
import { KnownSkillsPicker } from '@/components/skills/KnownSkillsPicker';

interface KnownSkillsStepProps {
  onNext: () => void;
}

/** "What do you already know?" A claim changes nothing by itself: a short check on the skill page confirms it. */
export function KnownSkillsStep({ onNext }: KnownSkillsStepProps) {
  const known = useOnboardingStore((s) => s.known);
  const setKnown = useOnboardingStore((s) => s.setKnown);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    const claims = await saveKnownSkills(
      Object.entries(known).map(([nodeId, level]) => ({ nodeId, level }))
    );
    setSaving(false);
    if (claims) onNext();
    else setFailed(true);
  };

  const picked = Object.keys(known).length;

  return (
    <div className="flex h-full w-full max-w-md flex-col gap-5">
      <h1 className={cn('font-[family-name:var(--font-oswald)] text-2xl leading-snug text-[var(--text-primary)]')}>
        what do you already know?
      </h1>
      <p className="-mt-3 text-sm text-[var(--text-secondary)]">
        pick what you have used before and how well. we will check it with five questions later.
      </p>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <KnownSkillsPicker
          tone="public"
          failedText="Could not load the skills. You can skip this for now."
          value={known} onChange={setKnown} />
      </div>

      {failed && (
        <p role="alert" className="text-sm text-[var(--text-secondary)]">
          We could not save your skills.{' '}
          <button type="button" onClick={onNext} className="underline underline-offset-2">
            Continue anyway
          </button>
        </p>
      )}
      <div className="flex items-center justify-between gap-3 pb-2">
        <button
          type="button"
          onClick={onNext}
          className="text-sm text-[var(--text-muted)] underline underline-offset-2 hover:text-[var(--text-primary)]"
        >
          Nothing yet - skip
        </button>
        <button
          type="button"
          disabled={saving || picked === 0}
          onClick={() => void save()}
          className="h-11 rounded-full bg-[var(--accent)] px-6 text-sm font-medium text-[var(--accent-fg)] disabled:opacity-40"
        >
          {saving ? 'Saving...' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
