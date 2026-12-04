'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { ROUTES } from '@/constants';
import { groupTopics } from '@/lib/subjects/logic';
import type { SkillTreeDTO } from '@/lib/skills/types';

export interface TopicsSource {
  /** Subject trees; null until loaded. */
  trees: SkillTreeDTO[] | null;
  failed: boolean;
  reload: () => void;
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

/**
 * The topics of one subject, by unit. A topic that is open links to its test by node id: the test
 * page resolves an id in any readable tree, while a slug only resolves in the main skill tree.
 */
export function SubjectTopics({ slug, source }: { slug: string; source: TopicsSource }) {
  const tree = source.trees?.find((t) => t.slug === slug);

  if (!tree) {
    if (source.failed) {
      return (
        <p className="text-[12.5px] text-[var(--ink-2)]" role="alert">
          Topics did not load.{' '}
          <button type="button" onClick={source.reload} className={`min-h-11 font-bold underline ${FOCUS}`}>
            Try again
          </button>
        </p>
      );
    }
    return (
      <p className="text-[12.5px] text-[var(--ink-2)]" aria-busy={!source.trees}>
        {source.trees ? 'The topics for this subject are not ready yet.' : 'Loading topics...'}
      </p>
    );
  }

  const units = groupTopics(tree);
  if (units.length === 0) return <p className="text-[12.5px] text-[var(--ink-2)]">No topics yet.</p>;

  return (
    <div className="flex flex-col gap-3">
      {units.map((u) => (
        <div key={u.id}>
          <h4 className="text-[12px] font-bold uppercase tracking-wide text-[var(--ink-2)]">{u.name}</h4>
          <ul className="mt-1 flex flex-col gap-1">
            {u.nodes.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-x-2 text-[13px] text-[var(--ink)]">
                <span className="min-w-0 flex-1 break-words">{n.name}</span>
                {n.cleared ? (
                  <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--ink-2)]">
                    <Check size={12} strokeWidth={3} aria-hidden /> Cleared
                  </span>
                ) : n.state === 'locked' ? (
                  <span className="text-[12px] text-[var(--ink-3)]">Locked</span>
                ) : (
                  <Link
                    href={`${ROUTES.PROVE_TEST}/${encodeURIComponent(n.id)}`}
                    aria-label={`Test ${n.name}`}
                    className={`inline-flex min-h-11 items-center text-[12px] font-bold underline ${FOCUS}`}
                  >
                    Test
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
