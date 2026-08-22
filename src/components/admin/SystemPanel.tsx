'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { RotateCcw, ShieldAlert, Wrench, CheckCircle2, XCircle } from 'lucide-react';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { HealthStrip } from '@/components/admin/HealthStrip';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { adminGet, adminWrite, type AdminFlag, type AdminFlagsResponse } from '@/lib/admin/client';
import { MAINTENANCE_FLAG } from '@/lib/platform/flag-definitions';

/**
 * Feature flags and platform health.
 *
 * Flags now live in the database and are enforced server-side in the platform
 * layout, so switching a zone off removes it for everyone and not just from the
 * nav of the browser that clicked the switch. Maintenance mode likewise blocks
 * non-admins for real, which is what its own description always claimed.
 *
 * The zone descriptions come from `components/nest/zones.ts`, so they cannot
 * drift from the product again.
 */
export default function SystemPanel() {
  const [flags, setFlags] = useState<AdminFlag[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const data = await adminGet<AdminFlagsResponse>('/api/admin/flags').catch(
        (err: unknown) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Could not load feature flags.');
          }
          return null;
        }
      );
      if (data && !cancelled) {
        setFlags(data.flags);
        setError(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggle(flag: AdminFlag, enabled: boolean) {
    setBusy(flag.key);
    const result = await adminWrite<AdminFlagsResponse>('/api/admin/flags', {
      key: flag.key,
      enabled,
    });
    setBusy(null);
    if (!result) return;

    setFlags(result.flags);
    if (flag.key === MAINTENANCE_FLAG) {
      toast(enabled ? 'Maintenance mode ON — non-admins are blocked' : 'Maintenance mode off');
    } else {
      toast(enabled ? `${flag.key} enabled` : `${flag.key} disabled`);
    }
  }

  async function reset() {
    setBusy('*');
    const result = await adminWrite<AdminFlagsResponse>('/api/admin/flags', { reset: true });
    setBusy(null);
    if (!result) return;
    setFlags(result.flags);
    toast('Flags reset to defaults');
  }

  const maintenance = flags?.find((f) => f.key === MAINTENANCE_FLAG);
  const zoneFlags = flags?.filter((f) => f.kind === 'zone') ?? [];

  return (
    <div className="space-y-8">
      <AdminHeader title="System" description="Feature flags and platform health." />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Health
        </h2>
        <HealthStrip detailed />
      </section>

      {error && (
        <Card>
          <CardContent className="py-3 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Maintenance
        </h2>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              Maintenance mode
            </CardTitle>
            <CardDescription>
              While this is on, every non-admin is served a maintenance page instead of the app.
              Admins keep full access.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Switch
                id="maintenance-switch"
                checked={!!maintenance?.enabled}
                disabled={!maintenance || busy === MAINTENANCE_FLAG}
                onCheckedChange={(checked) => maintenance && void toggle(maintenance, checked)}
              />
              <Label htmlFor="maintenance-switch" className="cursor-pointer">
                {maintenance?.enabled ? 'ON — the platform is paused' : 'OFF'}
              </Label>
            </div>
            {maintenance?.enabled && (
              <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Students and teachers cannot reach their dashboards until this is turned off.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Feature flags — zones
        </h2>
        <Card>
          <CardHeader>
            <CardTitle>Zone visibility</CardTitle>
            <CardDescription>
              Turning a zone off hides it from the navigation and blocks its routes for everyone
              except admins. No data is deleted.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {!flags &&
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse py-3" />
              ))}

            {zoneFlags.map((flag, i) => (
              <div
                key={flag.key}
                className={`flex items-center justify-between gap-4 py-3 ${i === 0 ? 'pt-0' : ''}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {flag.enabled ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="text-sm font-medium lowercase">{flag.key}</span>
                  </div>
                  <p className="mt-0.5 pl-5 text-xs text-muted-foreground">{flag.description}</p>
                </div>
                <Switch
                  id={`flag-${flag.key}`}
                  aria-label={`Toggle the ${flag.key} zone`}
                  checked={flag.enabled}
                  disabled={busy === flag.key || busy === '*'}
                  onCheckedChange={(checked) => void toggle(flag, checked)}
                />
              </div>
            ))}
          </CardContent>
          <Separator />
          <CardFooter className="pt-4">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2"
              disabled={busy === '*'}
              onClick={() => void reset()}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset all flags
            </Button>
          </CardFooter>
        </Card>
      </section>
    </div>
  );
}
