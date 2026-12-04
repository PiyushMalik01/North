export interface Cohort {
  students: number;
  activeRecently: number;
  activeDays: number;
  averageReadiness: number | null;
  scoredStudents: number;
  readinessBands: { label: string; count: number }[];
  testsTaken: number;
  testsPassed: number;
  passRate: number | null;
  skillsProven: number;
  byBranch: { branch: string; students: number; averageReadiness: number | null; skillsPerStudent: number }[];
  topSkills: { skill: string; students: number }[];
}

export interface Placements {
  session: string;
  source: string | null;
  sourceUpdatedAt: string | null;
  summary: {
    totalOffersExtended?: number;
    uniqueCompanies?: number;
    averagePackageSecuredLPA?: number;
    medianPackageSecuredLPA?: number;
    highestPackageSecured?: { company: string; ctcLPA: number };
    averageStipendSecuredINRPerMonth?: number;
  };
  companies: number;
  roles: number;
  pendingRoles: number;
  branches: { branch: string; offers: number; batchStrength: number | null; offersPer100: number | null }[];
  ctcBands: { label: string; roles: number; offers: number }[];
  byMonth: { month: string; roles: number; offers: number }[];
  byKind: { kind: string; offers: number }[];
  topCompanies: { company: string; offers: number; bestCtcLPA: number | null; roles: number }[];
}

export interface AnalyticsResponse {
  staff: boolean;
  cohort: Cohort | null;
  placements: Placements | null;
}
