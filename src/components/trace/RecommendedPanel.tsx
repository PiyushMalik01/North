'use client';

import Link from 'next/link';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { useRecommendations } from '@/lib/recommend/useRecommendations';

const BTN =
  'flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-2)] transition-colors hover:bg-[var(--panel-2)] disabled:opacity-30 disabled:hover:bg-transparent';

/** What to learn next, with the student's own saved order beside it. */
export function RecommendedPanel() {
  // Every button waits for the save in flight: each one builds the next list from the last reply.
  const { data, loaded, saving, saveTrack } = useRecommendations();
  if (!data) {
    return loaded ? (
      <p className="mb-3.5 text-[12.5px] text-[var(--ink-2)]">Could not load your recommendations. Reload to try again.</p>
    ) : null;
  }

  const ids = data.track.map((t) => t.nodeId);
  const move = (i: number, by: -1 | 1) => {
    const next = [...ids];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    void saveTrack(next);
  };

  return (
    <div className="mb-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
      <Panel as="section">
        <PanelTitle>Recommended for you</PanelTitle>
        {data.recommendations.length === 0 ? (
          <p className="mt-3 text-[12.5px] text-[var(--ink-2)]">Nothing is open right now.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.recommendations.map((r) => {
              const saved = ids.includes(r.nodeId);
              return (
                <li key={r.nodeId} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <Link href={`/skills/${r.slug}`} className="block truncate text-[13.5px] font-bold text-[var(--ink)]">
                      {r.name}
                    </Link>
                    <p className="truncate text-[12px] text-[var(--ink-2)]">
                      {r.reason} · about {r.estimatedHours}h
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveTrack(saved ? ids.filter((id) => id !== r.nodeId) : [...ids, r.nodeId])}
                    className="shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--panel-2)] disabled:opacity-50"
                    style={{ border: '1px solid var(--line-2)' }}
                  >
                    {saved ? 'Remove' : 'Add to my track'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel as="section">
        <PanelTitle>My track</PanelTitle>
        {data.track.length === 0 ? (
          <p className="mt-3 text-[12.5px] text-[var(--ink-2)]">
            Add skills from the list to set your own order. They come first in your next move.
          </p>
        ) : (
          <ol className="mt-3 space-y-1">
            {data.track.map((t, i) => (
              <li key={t.nodeId} className="flex items-center gap-1">
                <span className="w-5 text-[12px] font-bold tabular-nums text-[var(--ink-2)]">{i + 1}</span>
                <Link href={`/skills/${t.slug}`} className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-[var(--ink)]">
                  {t.name}
                </Link>
                <button type="button" aria-label={`Move ${t.name} up`} disabled={saving || i === 0} onClick={() => move(i, -1)} className={BTN}>
                  <ArrowUp size={14} />
                </button>
                <button type="button" aria-label={`Move ${t.name} down`} disabled={saving || i === ids.length - 1} onClick={() => move(i, 1)} className={BTN}>
                  <ArrowDown size={14} />
                </button>
                <button type="button" aria-label={`Remove ${t.name}`} disabled={saving} onClick={() => void saveTrack(ids.filter((id) => id !== t.nodeId))} className={BTN}>
                  <X size={14} />
                </button>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
