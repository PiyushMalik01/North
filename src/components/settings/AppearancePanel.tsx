'use client';

import { Check, Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { ACCENT_LABEL, APP_ACCENTS, type AppThemeName } from '@/lib/theme/accents';
import { useAppearance, useSaveAppearance } from '@/lib/theme/useAppearance';

const THEMES: { id: AppThemeName; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

/**
 * The app's theme and accent, saved to the profile so they follow the learner
 * to another device. Each swatch reads its accent's token for the current theme.
 */
export function AppearancePanel() {
  const { data } = useAppearance();
  const save = useSaveAppearance();
  const theme = data?.theme ?? 'light';
  const accent = data?.accent ?? 'ink';

  return (
    <Panel className="mt-6 space-y-5">
      <PanelTitle>Appearance</PanelTitle>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--ink)]">App theme</p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-2)]">
            Saved to your account, so it follows you to other devices.
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="App theme"
          className="flex gap-1 rounded-full bg-[var(--panel-2)] p-1"
        >
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={theme === t.id}
              disabled={!data}
              onClick={() => save.mutate({ theme: t.id })}
              className={cn(
                'inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 text-[12.5px] font-bold transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
                theme === t.id
                  ? 'bg-[var(--active)] text-[var(--active-fg)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              )}
            >
              <t.icon size={14} aria-hidden /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="text-sm text-[var(--ink)]">Accent</p>
        <div role="radiogroup" aria-label="Accent" className="flex flex-wrap gap-2.5">
          {APP_ACCENTS.map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={accent === a}
              aria-label={ACCENT_LABEL[a]}
              title={ACCENT_LABEL[a]}
              disabled={!data}
              onClick={() => save.mutate({ accent: a })}
              className={cn(
                'rounded-full p-[3px] transition-transform hover:scale-105',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]',
                accent === a ? 'ring-2 ring-[var(--ink)]' : 'ring-1 ring-[var(--line-2)]'
              )}
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{ background: `var(--pick-${a})`, color: `var(--pick-${a}-fg)` }}
              >
                {accent === a && <Check size={16} strokeWidth={3} aria-hidden />}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
        <div>
          <p className="text-sm text-[var(--ink)]">Public pages and code editor</p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-2)]">
            The landing pages and Monaco keep their own dark and light switch, saved on this device.
          </p>
        </div>
        <ThemeToggle />
      </div>
    </Panel>
  );
}
