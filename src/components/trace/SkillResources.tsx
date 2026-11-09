'use client';

import { BadgeCheck, ExternalLink } from 'lucide-react';
import {
  RESOURCES_VERIFIED_ON,
  RESOURCE_KIND_LABEL,
  resourcesFor,
  type ResourceKind,
} from '@/data/platform/skill-resources';
import { cn } from '@/lib/utils';

const KIND_TINT: Record<ResourceKind, string> = {
  docs: 'bg-[var(--c-blue)]',
  course: 'bg-[var(--c-green)]',
  interactive: 'bg-[var(--c-mint)]',
  book: 'bg-[var(--c-peach)]',
  guide: 'bg-[var(--c-yellow)]',
  video: 'bg-[var(--c-pink)]',
  paper: 'bg-[var(--c-purple)]',
};

const verifiedOn = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}).format(new Date(`${RESOURCES_VERIFIED_ON}T00:00:00`));

/** Where to learn a skill: hand-picked, reputable sources, each link checked. */
export function SkillResources({ nodeId, title }: { nodeId: string; title: string }) {
  const items = resourcesFor(nodeId);
  if (items.length === 0) return null;

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="text-[14px] font-bold text-[var(--ink)]">Learn {title}</h4>
        <p className="flex items-center gap-1 text-[11.5px] font-semibold text-[var(--ink-2)]">
          <BadgeCheck size={13} strokeWidth={2.2} aria-hidden />
          Official docs, non-profits, universities and original papers. Links checked {verifiedOn}.
        </p>
      </div>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {items.map((r) => (
          <li key={r.url}>
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full items-start gap-3 rounded-[16px] bg-[var(--panel-2)] p-3.5 transition-colors hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10.5px] font-bold text-[var(--ink)]',
                      KIND_TINT[r.kind]
                    )}
                  >
                    {RESOURCE_KIND_LABEL[r.kind]}
                  </span>
                  <span className="text-[11.5px] font-bold text-[var(--ink-2)]">{r.provider}</span>
                  {!r.free && (
                    <span className="text-[11px] font-semibold text-[var(--ink-2)]">
                      · paid certificate
                    </span>
                  )}
                </span>
                <span className="mt-1.5 block text-[13.5px] font-bold leading-[1.3] text-[var(--ink)]">
                  {r.title}
                </span>
                <span className="mt-0.5 block text-[12px] leading-[1.45] text-[var(--ink-2)]">
                  {r.note}
                </span>
              </span>
              <ExternalLink
                size={15}
                strokeWidth={2.1}
                className="mt-0.5 shrink-0 text-[var(--ink-2)] transition-colors group-hover:text-[var(--ink)]"
                aria-hidden
              />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
