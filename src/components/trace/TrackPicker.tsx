'use client';

import { useMemo } from 'react';
import { Pills } from '@/components/app/ui/Pills';
import { skillTrees, useSkillStore } from '@/store/skillStore';

/** Switches between skill tracks (web, Python and data science, cloud). Hidden when there is only one. */
export function TrackPicker({ className }: { className?: string }) {
  const all = useSkillStore((s) => s.trees);
  const trees = useMemo(() => skillTrees(all), [all]);
  const track = useSkillStore((s) => s.track);
  const setTrack = useSkillStore((s) => s.setTrack);
  if (trees.length < 2) return null;
  const value = trees.some((t) => t.slug === track) ? track : trees[0].slug;
  return (
    <Pills
      className={className}
      options={trees.map((t) => ({ value: t.slug, label: t.name, count: t.nodes.length }))}
      value={value}
      onChange={setTrack}
      layoutId="skill-track"
      ariaLabel="Skill track"
      size="sm"
    />
  );
}
