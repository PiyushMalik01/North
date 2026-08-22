'use client';

import { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  FileCheck2,
  MessageSquare,
  Activity,
  ShieldAlert,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { adminGet, type AdminStats, type Kpi } from '@/lib/admin/client';
import { HealthStrip } from '@/components/admin/HealthStrip';

const kpiIcons: Record<string, React.ReactNode> = {
  users: <Users className="size-4" />,
  active: <Activity className="size-4" />,
  courses: <FileCheck2 className="size-4" />,
  posts: <MessageSquare className="size-4" />,
};

function KpiCard({ id, label, value, delta }: Kpi) {
  const positive = (delta ?? 0) >= 0;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            {label}
          </span>
          <span className="text-muted-foreground">{kpiIcons[id]}</span>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tabular-nums text-foreground">
          {value.toLocaleString()}
        </p>
        {delta === null ? (
          // No prior-period baseline to compare against. Saying so beats
          // printing a made-up percentage.
          <p className="mt-1 text-xs text-muted-foreground">no prior period to compare</p>
        ) : (
          <div
            className={`mt-1 flex items-center gap-1 text-xs font-medium ${positive ? 'text-emerald-500' : 'text-red-500'}`}
          >
            {positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            <span>
              {delta > 0 ? '+' : ''}
              {delta}%
            </span>
            <span className="ml-1 font-normal text-muted-foreground">vs prior period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const tooltipStyle: React.CSSProperties = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--popover-foreground)',
  fontSize: 12,
};

/** Short month/day label from an ISO date, for the axis and tooltip. */
function axisLabel(iso: React.ReactNode): string {
  if (typeof iso !== 'string') return '';
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function humanAction(action: React.ReactNode): string {
  if (typeof action !== 'string') return '';
  return action.replace(/\./g, ' ').replace(/_/g, ' ');
}

export default function Overview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminGet<AdminStats>('/api/admin/stats')
      .then(setStats)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Could not load statistics.')
      );
  }, []);

  return (
    <div className="space-y-6">
      <AdminHeader title="Overview" description="Platform health at a glance." />

      <HealthStrip />

      {error && (
        <Card>
          <CardContent className="py-3 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {/* KPI grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats
          ? stats.kpis.map((kpi) => <KpiCard key={kpi.id} {...kpi} />)
          : Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="h-[92px] animate-pulse" />
              </Card>
            ))}
      </div>

      {stats && stats.secondary.pendingReports > 0 && (
        <Card>
          <CardContent className="py-3">
            <div className="flex flex-wrap items-center gap-3">
              <ShieldAlert className="size-4 shrink-0 text-amber-500" />
              <span className="text-sm font-medium text-foreground">Moderation</span>
              <Badge variant="destructive">{stats.secondary.pendingReports} pending</Badge>
              <span className="text-sm text-muted-foreground">
                Reported content is waiting for a decision.
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Activity ({stats?.windowDays ?? 14} days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-foreground">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart
                  data={stats?.activityTrend ?? []}
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="activeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="currentColor" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="currentColor" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="currentColor" strokeOpacity={0.12} vertical={false} />
                  <XAxis
                    dataKey="day"
                    tickFormatter={axisLabel}
                    tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.6 }}
                    axisLine={{ stroke: 'currentColor', opacity: 0.15 }}
                    tickLine={{ stroke: 'currentColor', opacity: 0.15 }}
                    interval={2}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.6 }}
                    axisLine={{ stroke: 'currentColor', opacity: 0.15 }}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={axisLabel} />
                  <Area
                    type="monotone"
                    dataKey="active"
                    stroke="currentColor"
                    strokeWidth={2}
                    fill="url(#activeGrad)"
                    name="Active users"
                  />
                  <Area
                    type="monotone"
                    dataKey="signups"
                    stroke="currentColor"
                    strokeOpacity={0.4}
                    strokeWidth={1.5}
                    fill="none"
                    name="Signups"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What people are doing</CardTitle>
          </CardHeader>
          <CardContent>
            {stats && stats.actionBreakdown.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No recorded activity in this window yet.
              </p>
            ) : (
              <div className="text-foreground">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={stats?.actionBreakdown ?? []}
                    layout="vertical"
                    margin={{ top: 4, right: 8, left: 8, bottom: 0 }}
                  >
                    <CartesianGrid stroke="currentColor" strokeOpacity={0.12} horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.6 }}
                      axisLine={{ stroke: 'currentColor', opacity: 0.15 }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="action"
                      tickFormatter={humanAction}
                      tick={{ fill: 'currentColor', fontSize: 10, opacity: 0.6 }}
                      axisLine={false}
                      tickLine={false}
                      width={110}
                    />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={humanAction} />
                    <Bar
                      dataKey="count"
                      fill="currentColor"
                      fillOpacity={0.65}
                      radius={[0, 3, 3, 0]}
                      name="Events"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {stats && stats.recentActivity.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nothing logged yet. Events appear here as people use the platform.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {(stats?.recentActivity ?? []).map((event) => (
                <li key={event.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <span className="font-medium text-foreground">{event.user}</span>{' '}
                    <span className="text-muted-foreground">{humanAction(event.action)}</span>
                    {event.xpEarned !== 0 && (
                      <span className="ml-2 text-xs tabular-nums text-muted-foreground">
                        {event.xpEarned > 0 ? '+' : ''}
                        {event.xpEarned} xp
                      </span>
                    )}
                  </div>
                  <time
                    dateTime={event.at}
                    className="shrink-0 text-xs text-muted-foreground"
                    title={new Date(event.at).toLocaleString()}
                  >
                    {new Date(event.at).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
