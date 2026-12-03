'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Building2,
  Briefcase,
  MapPin,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { jobs, companies, skillDemand } from '@/data/platform/field';
import { useProgressStore } from '@/store/progressStore';
import { useContentStore } from '@/store/contentStore';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { Chip } from '@/components/app/ui/Chip';
import { Meter } from '@/components/app/ui/Meter';
import { Explain } from '@/components/app/ui/Explain';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';

/**
 * field - careers and the market.
 *
 * Three sub-routes rather than an in-page toggle sitting under a sub-nav that
 * pointed somewhere else entirely. The one genuinely computed number here is
 * the skill match: it compares the tags on the courses you have finished with
 * the skills a role asks for, and it says so rather than leaving a bare
 * percentage to be taken on faith.
 */

const TYPE_LABEL: Record<string, string> = {
  internship: 'Internship',
  'full-time': 'Full time',
  contract: 'Contract',
};

/** Which of a role's skills you can already evidence, and which you cannot. */
function useSkillMatch(jobSkills: string[]) {
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);
  const courses = useContentStore((s) => s.courses);

  const userTags = new Set(
    courses
      .filter((c) => completedCourseIds.includes(c.id))
      .flatMap((c) => c.tags ?? [])
      .map((t) => t.toLowerCase()),
  );

  const have = jobSkills.filter((s) => userTags.has(s.toLowerCase()));
  const missing = jobSkills.filter((s) => !userTags.has(s.toLowerCase()));
  const pct = jobSkills.length ? Math.round((have.length / jobSkills.length) * 100) : 0;
  return { have, missing, pct, known: userTags.size > 0 };
}

export function FieldView() {
  const pathname = usePathname();
  const tab = pathname.startsWith('/field/firms')
    ? 'companies'
    : pathname.startsWith('/field/market')
      ? 'demand'
      : 'jobs';

  const lead =
    tab === 'companies'
      ? 'Who is hiring near you and what they build with. Matching a stack matters more than matching a job title.'
      : tab === 'demand'
        ? 'How much each skill is being asked for right now, and which way it is moving. Use it to choose what to learn next, not to panic.'
        : 'Open roles for students. Each one shows how much of its skill list you can already evidence from finished courses.';

  return (
    <Page rail={<FieldRail />}>
      <PageHeader zone="field" title="Careers and the market" lead={lead} />
      <ZoneTabs />

      {tab === 'jobs' && (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

      {tab === 'companies' && (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {companies.map((company) => (
            <CompanyCard key={company.id} company={company} />
          ))}
        </div>
      )}

      {tab === 'demand' && <Demand />}
    </Page>
  );
}

function JobCard({ job }: { job: (typeof jobs)[number] }) {
  const match = useSkillMatch(job.skills);

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col gap-3.5 rounded-[22px] p-[18px]"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[16px] font-bold leading-tight text-[var(--ink)]">{job.title}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-semibold text-[var(--ink-2)]">
            <span className="flex items-center gap-1">
              <Building2 size={11} strokeWidth={2.2} />
              {job.company}
            </span>
            <span className="text-[var(--ink-3)]">·</span>
            <span className="flex items-center gap-1">
              <MapPin size={11} strokeWidth={2.2} />
              {job.location}
            </span>
          </p>
        </div>
        <Chip variant="solid" hue="blue">
          {TYPE_LABEL[job.type]}
        </Chip>
      </div>

      <div>
        <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink-3)]">
          Skills asked for
          <Explain text="Green means you have finished a course tagged with that skill. Grey means North has no evidence of it yet." />
        </p>
        <div className="flex flex-wrap gap-1.5">
          {job.skills.map((skill) => {
            const have = match.have.includes(skill);
            return (
              <span
                key={skill}
                className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                style={{
                  background: have ? PASTEL.mint.wash : 'var(--panel-2)',
                  color: have ? INK : 'var(--ink-3)',
                }}
              >
                {skill}
              </span>
            );
          })}
        </div>
      </div>

      <div className="mt-auto">
        <Meter
          value={match.pct}
          hue={match.pct >= 50 ? 'mint' : 'blue'}
          height={5}
          caption={
            match.known
              ? `${match.have.length} of ${job.skills.length} skills evidenced`
              : 'Finish a course to start matching'
          }
        />
        <p className="mt-2 text-[11px] font-semibold text-[var(--ink-3)]">Posted {job.postedAgo}</p>
      </div>
    </motion.article>
  );
}

function CompanyCard({ company }: { company: (typeof companies)[number] }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col gap-3 rounded-[22px] p-[18px]"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[16px] font-bold text-[var(--ink)]">{company.name}</h3>
        <Chip variant="solid" hue={company.openRoles > 0 ? 'mint' : 'gold'}>
          {company.openRoles} open
        </Chip>
      </div>
      <p className="text-[12.5px] leading-[1.55] text-[var(--ink-2)]">{company.blurb}</p>
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink-3)]">
          Their stack
        </p>
        <div className="flex flex-wrap gap-1.5">
          {company.stack.map((tech) => (
            <Chip key={tech}>{tech}</Chip>
          ))}
        </div>
      </div>
    </motion.article>
  );
}

const TrendIcon = { up: TrendingUp, flat: Minus, down: TrendingDown } as const;
const TREND_COPY = {
  up: 'more openings than last quarter',
  flat: 'steady',
  down: 'fewer openings than last quarter',
} as const;

function Demand() {
  const sorted = [...skillDemand].sort((a, b) => b.demand - a.demand);

  return (
    <Section
      title="Skill demand index"
      hint="100 means the most-requested skill North tracks. Everything else is scored against it."
      className="mt-0"
    >
      <div
        className="flex flex-col gap-4 rounded-[24px] p-5"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        {sorted.map(({ skill, demand, trend }) => {
          const Icon = TrendIcon[trend];
          return (
            <div key={skill}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="text-[13px] font-bold text-[var(--ink)]">{skill}</span>
                <span
                  className="flex items-center gap-1.5 text-[11.5px] font-semibold"
                  style={{
                    color:
                      trend === 'up'
                        ? PASTEL.mint.deco
                        : trend === 'down'
                          ? PASTEL.salmon.deco
                          : 'var(--ink-3)',
                  }}
                  title={TREND_COPY[trend]}
                >
                  <Icon size={12} strokeWidth={2.4} />
                  {TREND_COPY[trend]}
                  <span className="ml-1 tabular-nums text-[var(--ink-2)]">{demand}</span>
                </span>
              </div>
              <Meter value={demand} hue={trend === 'down' ? 'salmon' : 'mint'} height={6} />
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function FieldRail() {
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);
  const courses = useContentStore((s) => s.courses);
  const evidenced = new Set(
    courses
      .filter((c) => completedCourseIds.includes(c.id))
      .flatMap((c) => c.tags ?? [])
      .map((t) => t.toLowerCase()),
  );

  const best = [...jobs]
    .map((j) => ({
      job: j,
      pct: j.skills.length
        ? Math.round(
            (j.skills.filter((s) => evidenced.has(s.toLowerCase())).length / j.skills.length) * 100,
          )
        : 0,
    }))
    .sort((a, b) => b.pct - a.pct)[0];

  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.blue.fill, color: INK }}>
        <p
          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Skills you can evidence
          <Explain
            on="ink"
            text="Every course carries tags. Finishing a course adds its tags here, and that is what job matching runs on."
          />
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {evidenced.size}
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          {evidenced.size === 0
            ? 'None yet. Matching stays at zero until you finish your first course.'
            : best && best.pct > 0
              ? `Your closest role right now is ${best.job.title} at ${best.job.company} - ${best.pct}% matched.`
              : 'No role matches these yet. Look at the demand tab to pick your next skill.'}
        </p>
      </div>

      <Link
        href="/trace/courses"
        className="flex items-center gap-3 rounded-[24px] p-[18px] transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]"
          style={{ background: PASTEL.mint.fill, color: INK }}
        >
          <Briefcase size={18} strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-[var(--ink)]">
            Close a gap in the library
          </span>
          <span className="block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
            Pick a course tagged with a skill a role is asking for
          </span>
        </span>
      </Link>
    </>
  );
}
