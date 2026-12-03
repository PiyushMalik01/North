'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { KnownSkillsPicker, type KnownSkills } from '@/components/skills/KnownSkillsPicker';
import { fetchKnownClaims, saveKnownSkills } from '@/lib/platform/sync';

const toMap = (claims: { nodeId: string; level: KnownSkills[string] }[]): KnownSkills =>
  Object.fromEntries(claims.map((c) => [c.nodeId, c.level]));

/** The skills the learner says they know. Changing them never changes progress. */
export function KnownSkillsPanel() {
  const [saved, setSaved] = useState<KnownSkills | null>(null);
  const [value, setValue] = useState<KnownSkills>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void fetchKnownClaims().then((claims) => {
      if (!current) return;
      if (!claims) return setFailed(true);
      setFailed(false);
      setSaved(toMap(claims));
      setValue(toMap(claims));
    });
    return () => {
      current = false;
    };
  }, [attempt]);

  const dirty = saved !== null && JSON.stringify(saved) !== JSON.stringify(value);

  async function save() {
    setSaving(true);
    const claims = await saveKnownSkills(
      Object.entries(value).map(([nodeId, level]) => ({ nodeId, level }))
    );
    setSaving(false);
    if (!claims) return;
    setSaved(toMap(claims));
    toast.success('Saved.');
  }

  return (
    <Panel className="mt-6 space-y-4">
      <PanelTitle>Skills you know</PanelTitle>
      <p className="text-xs text-[var(--ink-2)]">
        Saying you know a skill changes nothing by itself. Pass its five-question check to skip
        ahead.
      </p>
      {saved === null ? (
        failed ? (
          <p className="text-sm text-[var(--ink-2)]">
            Could not load your skills.{' '}
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="underline underline-offset-2"
            >
              Try again
            </button>
          </p>
        ) : (
          <p className="text-sm text-[var(--ink-2)]">Loading...</p>
        )
      ) : (
        <>
          <div className="max-h-96 overflow-y-auto pr-1">
            <KnownSkillsPicker tone="app" value={value} onChange={setValue} />
          </div>
          <button
            type="button"
            onClick={() => void save()}
            disabled={!dirty || saving}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-full bg-[var(--active)] px-5 text-sm font-medium text-[var(--active-fg)]',
              'disabled:opacity-40'
            )}
          >
            <Save size={14} />
            {saving ? 'Saving...' : 'Save skills'}
          </button>
        </>
      )}
    </Panel>
  );
}
