'use client';

import Link from 'next/link';
import { Briefcase, Check, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { Page } from '@/components/app/ui/Page';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Chip } from '@/components/app/ui/Chip';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import type { CareersPayload, SkillStateName, Trend } from '@/lib/careers/types';
import { useCareers } from '@/lib/careers/useCareers';

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00.000Z`);
  return `${d.getUTCDate()} ${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export function payBand(min: number | null, max: number | null): string | null {
  if (min === null && max === null) return null;
  if (min !== null && max !== null) return min === max ? `₹${min} LPA` : `₹${min}-${max} LPA`;
  return min !== null ? `from ₹${min} LPA` : `up to ₹${max} LPA`;
}

const TREND: Record<Trend, { icon: typeof Minus; label: string }> = {
  UP: { icon: TrendingUp, label: 'rising' },
  FLAT: { icon: Minus, label: 'steady' },
  DOWN: { icon: TrendingDown, label: 'cooling' },
};

export function TrendChip({ trend }: { trend: Trend }) {
  const t = TREND[trend];
  return (
    <Chip icon={t.icon} variant="quiet" on="theme">
      {t.label}
    </Chip>
  );
}

/** A skill as a link that says whether the learner has proven it. */
export function SkillPill({
  slug,
  name,
  state,
}: {
  slug: string;
  name: string;
  state: SkillStateName;
}) {
  const done = state === 'done';
  return (
    <Link
      href={`/skills/${slug}`}
      className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-[11.5px] font-bold transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
      style={
        done
          ? { background: PASTEL.mint.fill, color: INK }
          : { background: 'var(--panel-2)', color: 'var(--ink-2)' }
      }
    >
      {done && <Check size={12} strokeWidth={2.8} aria-hidden />}
      {name}
      <span className="sr-only">{done ? ', proven' : ', not proven yet'}</span>
    </Link>
  );
}

/** The rail note every field page carries: where the figures come from. */
export function SourceNote({ data }: { data: CareersPayload }) {
  const sources = [...new Set(data.roles.map((r) => r.source))];
  return (
    <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.peach.fill, color: INK }}>
      <p
        className="text-[10px] font-bold uppercase tracking-[0.12em]"
        style={{ color: inkAlpha(0.55) }}
      >
        Where these figures come from
      </p>
      <p className="mt-2 text-[12.5px] leading-[1.55]" style={{ color: inkAlpha(0.75) }}>
        A curated dataset the North team keeps up to date
        {data.asOf ? `, last checked ${shortDate(data.asOf)}` : ''}. Demand and pay are broad
        estimates for freshers in India, not live postings.
      </p>
      {sources.length > 0 && (
        <ul
          className="mt-2 flex flex-col gap-1 text-[11.5px] leading-[1.5]"
          style={{ color: inkAlpha(0.66) }}
        >
          {sources.slice(0, 3).map((s) => (
            <li key={s}>Source: {s}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Loads the dataset once for every field page and handles the loading,
 * failed and empty states the same way.
 */
export function CareersPage({
  header,
  rail,
  children,
}: {
  header: React.ReactNode;
  rail?: (data: CareersPayload) => React.ReactNode;
  children: (data: CareersPayload) => React.ReactNode;
}) {
  const { data, isPending, refetch } = useCareers();
  if (isPending || !data) {
    return (
      <Page>
        {header}
        <ZoneTabs />
        {isPending ? (
          <div
            className="h-64 animate-pulse rounded-[24px]"
            style={{ background: 'var(--panel-2)' }}
            aria-busy="true"
          />
        ) : (
          <EmptyState
            icon={Briefcase}
            hue="peach"
            title="The careers data did not load"
            body="Nothing is lost. Try again in a moment."
            action={{ label: 'Try again', onClick: () => void refetch() }}
          />
        )}
      </Page>
    );
  }
  return (
    <Page
      rail={
        <>
          {rail?.(data)}
          <SourceNote data={data} />
        </>
      }
    >
      {header}
      <ZoneTabs />
      {data.roles.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          hue="peach"
          title="No roles published yet"
          body="The careers dataset is empty. An admin adds roles and companies from the admin panel."
        />
      ) : (
        children(data)
      )}
    </Page>
  );
}
