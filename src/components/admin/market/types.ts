import type { Trend } from '@/lib/careers/types';

export interface AdminRole {
  id: string;
  slug: string;
  title: string;
  summary: string;
  demand: number;
  trend: Trend;
  salaryMinLpa: number | null;
  salaryMaxLpa: number | null;
  source: string;
  sourceUrl: string | null;
  asOf: string;
  published: boolean;
  sortOrder: number;
  skills: { nodeId: string; weight: number }[];
}

export interface AdminFirm {
  id: string;
  slug: string;
  name: string;
  blurb: string;
  sector: string;
  url: string | null;
  stack: string[];
  published: boolean;
  sortOrder: number;
  roleIds: string[];
}

export interface AdminMarket {
  roles: AdminRole[];
  firms: AdminFirm[];
  nodes: { id: string; slug: string; name: string }[];
}

export const FIELD =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
