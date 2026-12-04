import { prisma } from '@/lib/prisma';

const CTC_BANDS = [
  { label: 'Under 6 LPA', min: 0, max: 6 },
  { label: '6 to 10', min: 6, max: 10 },
  { label: '10 to 15', min: 10, max: 15 },
  { label: '15 to 25', min: 15, max: 25 },
  { label: '25 to 50', min: 25, max: 50 },
  { label: '50 LPA and up', min: 50, max: Infinity },
];

const isFullTime = (kind: string) => kind === 'FTE' || kind === 'INTERN_FTE' || kind === 'PPO';

/** The college's latest placement season, summarised for charts. Null when none was imported. */
export async function placementSummary(collegeId: string) {
  const season = await prisma.placementSeason.findFirst({
    where: { collegeId },
    orderBy: { session: 'desc' },
    include: {
      branches: true,
      companies: { include: { offers: true } },
    },
  });
  if (!season) return null;

  const offers = season.companies.flatMap((c) => c.offers.map((o) => ({ ...o, company: c.name })));
  const selected = (o: { selected: number | null }) => o.selected ?? 0;

  const ctc = CTC_BANDS.map((b) => ({ label: b.label, roles: 0, offers: 0 }));
  for (const o of offers) {
    if (!isFullTime(o.kind) || o.ctcLPA == null) continue;
    const i = CTC_BANDS.findIndex((b) => o.ctcLPA! >= b.min && o.ctcLPA! < b.max);
    ctc[i].roles++;
    ctc[i].offers += selected(o);
  }

  const months = new Map<string, { roles: number; offers: number }>();
  for (const o of offers) {
    if (!o.noticeDate) continue;
    const m = o.noticeDate.toISOString().slice(0, 7);
    const v = months.get(m) ?? { roles: 0, offers: 0 };
    v.roles++;
    v.offers += selected(o);
    months.set(m, v);
  }

  const kinds = new Map<string, number>();
  for (const o of offers) kinds.set(o.kind, (kinds.get(o.kind) ?? 0) + selected(o));

  const byCompany = season.companies
    .map((c) => ({
      company: c.name,
      offers: c.offers.reduce((n, o) => n + selected(o), 0),
      bestCtcLPA: Math.max(0, ...c.offers.filter((o) => isFullTime(o.kind)).map((o) => o.ctcLPA ?? 0)) || null,
      roles: c.offers.length,
    }))
    .sort((a, b) => b.offers - a.offers || a.company.localeCompare(b.company));

  return {
    session: season.session,
    source: season.source,
    sourceUpdatedAt: season.sourceUpdatedAt?.toISOString() ?? null,
    summary: season.summary,
    companies: season.companies.length,
    roles: offers.length,
    pendingRoles: offers.filter((o) => o.selected == null).length,
    branches: season.branches
      .map((b) => ({
        branch: b.branch,
        offers: b.offers,
        batchStrength: b.batchStrength,
        offersPer100: b.batchStrength ? Math.round((b.offers / b.batchStrength) * 100) : null,
      }))
      .sort((a, b) => b.offers - a.offers),
    ctcBands: ctc,
    byMonth: [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, ...v })),
    byKind: [...kinds.entries()].map(([kind, offers]) => ({ kind, offers })),
    topCompanies: byCompany.slice(0, 15),
  };
}

/** Every role of the latest season, flat, for the CSV export. */
export async function placementRows(collegeId: string) {
  const season = await prisma.placementSeason.findFirst({
    where: { collegeId },
    orderBy: { session: 'desc' },
    include: { companies: { orderBy: { name: 'asc' }, include: { offers: { orderBy: { noticeDate: 'asc' } } } } },
  });
  if (!season) return [];
  return season.companies.flatMap((c) =>
    c.offers.map((o) => ({
      session: season.session,
      company: c.name,
      role: o.role,
      type: o.kindLabel,
      noticeDate: o.noticeDate?.toISOString().slice(0, 10) ?? '',
      ctcLPA: o.ctcLPA ?? '',
      stipendPerMonth: o.stipendPerMonth ?? '',
      eligibleBranches: o.eligibleBranches.join(' '),
      cgpaCutoff: o.cgpaCutoff ?? '',
      selected: o.selected ?? 'pending',
    }))
  );
}
