'use client';

import { Compass, WifiOff } from 'lucide-react';
import { useSkillStore, activeTree } from '@/store/skillStore';
import { TrackPicker } from './TrackPicker';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Explain } from '@/components/app/ui/Explain';
import { Meter } from '@/components/app/ui/Meter';
import { PASTEL, type PastelKey } from '@/components/app/ui/palette';
import { useBosses } from '@/lib/assessments/client';
import { BranchBoss } from './BranchBoss';
import { SkillMapNode } from './SkillMapNode';

/**
 * The skill map: one column per branch, nodes in dependency order.
 *
 * It draws the tree the server sends, with the state the server worked out
 * for the signed-in learner on every node. Nothing is decided here, so the map
 * is the same on every device. It reads top to bottom because that is the
 * order you do it in, and a locked node names what is blocking it rather than
 * just going grey.
 */

/** Branch colour by position, so a new branch gets a hue without a code change. */
const BRANCH_HUES: PastelKey[] = ['blue', 'purple', 'mint', 'peach', 'pink', 'green'];

export function SkillMap() {
  const tree = useSkillStore((s) => activeTree(s.trees, s.track));
  const hydrated = useSkillStore((s) => s.hydrated);
  const loadFailed = useSkillStore((s) => s.loadFailed);
  const { bosses, reload } = useBosses();

  if (!tree) {
    if (loadFailed) {
      return (
        <EmptyState
          icon={WifiOff}
          hue="salmon"
          title="Your skill map did not load"
          body="North could not reach the server. Check your connection and reload the page."
        />
      );
    }
    if (hydrated) {
      return (
        <EmptyState
          icon={Compass}
          title="No skill path has been published yet"
          body="Once a path is published its skills appear here, in the order you learn them."
        />
      );
    }
    return <MapSkeleton />;
  }

  const byId = new Map(tree.nodes.map((n) => [n.id, n]));

  return (
    <div>
      <TrackPicker className="mb-4" />
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Legend swatch="var(--active)" label="Proven" />
        <Legend swatch={PASTEL.mint.fill} label="In progress" />
        <Legend swatch={PASTEL.gold.fill} label="Open now" />
        <Legend swatch="var(--panel-2)" label="Locked" outline />
        <span className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--ink-2)]">
          A skill opens when you finish the lessons of every skill it depends on
          <Explain text="Finishing a skill's lessons opens what comes after it. Passing its assessment is what marks it proven. Some skills also depend on a skill in another branch." />
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {tree.branches.map((branch, index) => {
          const nodes = tree.nodes
            .filter((n) => n.branchId === branch.id)
            .sort((a, b) => a.tier - b.tier);
          if (nodes.length === 0) return null;
          const done = nodes.filter((n) => n.state === 'done').length;
          const hue = BRANCH_HUES[index % BRANCH_HUES.length];

          return (
            <section
              key={branch.id}
              className="flex flex-col rounded-[24px] p-[18px]"
              style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: PASTEL[hue].fill }}
                />
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold text-[var(--ink)]">{branch.name}</h3>
                  <p className="mt-0.5 text-[12px] leading-[1.45] text-[var(--ink-2)]">
                    {branch.description}
                  </p>
                </div>
              </div>

              <div className="mt-3.5">
                <Meter
                  value={(done / nodes.length) * 100}
                  hue={hue}
                  height={5}
                  caption={`${done} of ${nodes.length} proven`}
                />
              </div>

              {(() => {
                const boss = bosses.find((b) => b.branch.slug === branch.slug && b.tree === tree.slug);
                return boss && <BranchBoss entry={boss} onChanged={reload} />;
              })()}

              <ol className="mt-4 flex flex-col">
                {nodes.map((node, i) => (
                  <SkillMapNode
                    key={node.id}
                    node={node}
                    hue={hue}
                    last={i === nodes.length - 1}
                    blockedBy={node.prerequisiteIds.flatMap((id) => {
                      const dep = byId.get(id);
                      return dep && !dep.cleared ? [dep.name] : [];
                    })}
                  />
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Legend({ swatch, label, outline }: { swatch: string; label: string; outline?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--ink-2)]">
      <span
        className="h-3 w-3 rounded-full"
        style={{ background: swatch, border: outline ? '1px solid var(--line-2)' : undefined }}
      />
      {label}
    </span>
  );
}

function MapSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3"
      role="status"
      aria-label="Loading your skill map"
    >
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="h-[320px] animate-pulse rounded-[24px] motion-reduce:animate-none"
          style={{ background: 'var(--panel-2)' }}
        />
      ))}
    </div>
  );
}
