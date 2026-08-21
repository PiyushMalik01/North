'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bot, Save, RotateCcw, KeyRound, Link2, Unlink, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

import { AdminHeader } from '@/components/admin/AdminHeader';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { adminGet, adminWrite, type AiStatus } from '@/lib/admin/client';

/**
 * nor's configuration, bound to the real `AIConfig` row.
 *
 * The previous version of this screen wrote provider, model, temperature and
 * system prompt to localStorage, which nothing read; showed a hardcoded
 * "Degraded — credential store unreachable" banner regardless of state; and
 * offered Anthropic and Google in a dropdown that the backend cannot use. The
 * component that talked to the real endpoints was never rendered anywhere.
 */
export default function AiSettings() {
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [connecting, setConnecting] = useState(false);

  type Settings = { model: string; temperature: number; systemPrompt: string };
  const BLANK: Settings = { model: '', temperature: 0.7, systemPrompt: '' };

  const [draft, setDraft] = useState<Settings>(BLANK);
  const [saved, setSaved] = useState<Settings>(BLANK);

  const apply = useCallback((data: AiStatus) => {
    const next: Settings = {
      model: data.model,
      temperature: data.temperature,
      systemPrompt: data.systemPrompt,
    };
    setStatus(data);
    setSaved(next);
    setDraft(next);
  }, []);

  const load = useCallback(async () => {
    const data = await adminGet<AiStatus>('/api/ai/status').catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not read the AI configuration.');
      return null;
    });
    if (data) {
      apply(data);
      setError(null);
    }
  }, [apply]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const data = await adminGet<AiStatus>('/api/ai/status').catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not read the AI configuration.');
        }
        return null;
      });
      if (data && !cancelled) apply(data);
    })();
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const dirty =
    draft.model !== saved.model ||
    draft.temperature !== saved.temperature ||
    draft.systemPrompt !== saved.systemPrompt;

  async function save() {
    setSaving(true);
    const result = await adminWrite<AiStatus>('/api/ai/status', draft);
    setSaving(false);
    if (!result) return;
    apply(result);
    toast.success('Saved');
  }

  async function connectKey() {
    if (!apiKey.trim()) return;
    setConnecting(true);
    const result = await adminWrite<{ connected: boolean; hint: string }>(
      '/api/ai/connect',
      { method: 'api_key', key: apiKey.trim() },
      'POST'
    );
    setConnecting(false);
    if (!result) return;
    setApiKey('');
    toast.success('Key verified with OpenAI and stored');
    await load();
  }

  async function disconnect(method: 'api_key' | 'device_code') {
    const result = await adminWrite<AiStatus>('/api/ai/disconnect', { method }, 'POST');
    if (!result) return;
    setStatus(result);
    toast('Disconnected');
  }

  const connected = !!status && (status.apiKey.connected || status.oauth.connected);

  return (
    <div className="space-y-6">
      <AdminHeader title="nor · AI" description="Configure the platform's AI guide.">
        {dirty && (
          <Badge variant="outline" className="border-amber-500 text-amber-500">
            unsaved changes
          </Badge>
        )}
      </AdminHeader>

      {error && (
        <Card>
          <CardContent className="py-3 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {status && !status.encryptionConfigured && (
        <Card>
          <CardContent className="flex items-start gap-2 py-3 text-sm text-destructive">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>SECRETS_ENCRYPTION_KEY is not set.</strong> Provider credentials are stored
              encrypted at rest, so connecting a key is blocked until this is configured. Generate
              one with{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                node -e &quot;console.log(require(&apos;crypto&apos;).randomBytes(32).toString(&apos;base64&apos;))&quot;
              </code>
              .
            </span>
          </CardContent>
        </Card>
      )}

      {/* Connection */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Provider connection</CardTitle>
            <Badge
              className={
                connected
                  ? 'ml-auto bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'ml-auto bg-destructive text-destructive-foreground'
              }
            >
              {connected ? 'Connected' : 'Not connected'}
            </Badge>
          </div>
          <CardDescription>
            nor answers through an OpenAI API key. Nothing else on the platform can call the
            provider.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {status?.apiKey.connected ? (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-border p-3">
              <KeyRound className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">
                API key ending <code className="font-mono">…{status.apiKey.hint}</code>
              </span>
              <Badge variant="outline">
                {status.apiKey.source === 'environment' ? 'from environment' : 'stored'}
              </Badge>
              {status.apiKey.source === 'environment' ? (
                <span className="text-xs text-muted-foreground">
                  Set through OPENAI_API_KEY — change it there, not here.
                </span>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto gap-1.5"
                  onClick={() => void disconnect('api_key')}
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Disconnect
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="api-key">OpenAI API key</Label>
              <div className="flex gap-2">
                <Input
                  id="api-key"
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-…"
                />
                <Button
                  onClick={() => void connectKey()}
                  disabled={!apiKey.trim() || connecting || !status?.encryptionConfigured}
                >
                  {connecting ? 'Verifying…' : 'Connect'}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                The key is checked against OpenAI before it is saved, and stored encrypted. Only its
                last four characters are ever shown again.
              </p>
            </div>
          )}

          {status?.oauth.connected && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-border p-3">
              <span className="text-sm">ChatGPT sign-in connected</span>
              {status.oauth.expiresAt && (
                <span className="text-xs text-muted-foreground">
                  expires {new Date(status.oauth.expiresAt).toLocaleString()}
                </span>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto gap-1.5"
                onClick={() => void disconnect('device_code')}
              >
                <Unlink className="h-3.5 w-3.5" />
                Disconnect
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generation settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Model settings</CardTitle>
          </div>
          <CardDescription>
            These apply to nor&apos;s next reply. Existing conversations are unaffected.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="model">Model</Label>
            <Select
              value={draft.model}
              onValueChange={(v) => v && setDraft((d) => ({ ...d, model: v }))}
            >
              <SelectTrigger id="model" className="w-full">
                <SelectValue placeholder="Select model" />
              </SelectTrigger>
              <SelectContent>
                {(status?.allowedModels ?? []).map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Only models the server accepts are listed — an arbitrary string used to be writable
              straight through to the provider.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="temperature">Temperature</Label>
              <span className="text-sm tabular-nums text-muted-foreground">
                {draft.temperature.toFixed(1)}
              </span>
            </div>
            <input
              id="temperature"
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={draft.temperature}
              onChange={(e) => setDraft((d) => ({ ...d, temperature: Number(e.target.value) }))}
              className="w-full accent-primary"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="system-prompt">System prompt</Label>
            <textarea
              id="system-prompt"
              value={draft.systemPrompt}
              onChange={(e) => setDraft((d) => ({ ...d, systemPrompt: e.target.value }))}
              className="flex min-h-40 w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            <p className="text-xs text-muted-foreground">
              Used for nor&apos;s general conversations. Onboarding builds its own prompt from the
              student&apos;s answers, server-side.
            </p>
          </div>
        </CardContent>

        <CardFooter className="flex items-center gap-3">
          <Button onClick={() => void save()} disabled={!dirty || saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Saving…' : 'Save'}
          </Button>
          <Button variant="ghost" onClick={() => setDraft(saved)} disabled={!dirty || saving}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset to saved
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
