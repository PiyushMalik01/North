'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { adminGet, type AdminHealth, type HealthState } from '@/lib/admin/client';

const TONE: Record<HealthState, { label: string; className: string }> = {
  healthy: { label: 'Healthy', className: 'bg-emerald-600 text-white hover:bg-emerald-700' },
  degraded: { label: 'Degraded', className: 'bg-amber-500 text-white hover:bg-amber-600' },
  down: { label: 'Down', className: 'bg-destructive text-destructive-foreground' },
};

/**
 * Live health checks, shared by the Overview and System screens.
 *
 * Both used to render literal strings - including "Database: Offline (ENOTFOUND)"
 * which would have kept showing after the database recovered.
 */
export function HealthStrip({ detailed = false }: { detailed?: boolean }) {
  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setHealth(await adminGet<AdminHealth>('/api/admin/health'));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Health checks failed to run.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between gap-3 py-3 text-sm text-destructive">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={() => void load()} disabled={refreshing}>
            <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="ml-1.5">Re-check</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!health) {
    return (
      <Card>
        <CardContent className="h-14 animate-pulse" />
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">System status</span>
          <Badge className={TONE[health.overall].className}>{TONE[health.overall].label}</Badge>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void load()} disabled={refreshing}>
          <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="ml-1.5">Re-check</span>
        </Button>
      </div>

      <div className={detailed ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4' : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4'}>
        {health.checks.map((check) => (
          <Card key={check.id}>
            <CardContent className="space-y-1 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">{check.label}</span>
                <Badge className={TONE[check.state].className}>{TONE[check.state].label}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{check.detail}</p>
              {check.latencyMs !== undefined && (
                <p className="text-xs tabular-nums text-muted-foreground">{check.latencyMs} ms</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Checked {new Date(health.checkedAt).toLocaleTimeString()}
      </p>
    </div>
  );
}
