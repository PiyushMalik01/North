'use client';

import { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, RotateCcw, Terminal, Trash2 } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { INK, PASTEL } from '@/components/app/ui/palette';
import { cn } from '@/lib/utils';
import { useThemeStore } from '@/store/themeStore';
import { diveExercises, type DiveExercise } from '@/data/platform/dive';

/**
 * dive — the editor.
 *
 * The exercise list, the brief, the editor and the console each sat in their own
 * floating glass card, which made a single task read as four unrelated widgets.
 * It is now one workspace panel with the exercise rail beside it, and the
 * console says what it is waiting for instead of sitting blank.
 */
export default function DiveView() {
  const theme = useThemeStore((s) => s.theme);
  const [selectedId, setSelectedId] = useState(diveExercises[0].id);
  const [code, setCode] = useState(diveExercises[0].starter);
  const [output, setOutput] = useState('');
  const [ran, setRan] = useState(false);

  const selected = diveExercises.find((e) => e.id === selectedId) ?? diveExercises[0];
  const dirty = code !== selected.starter;

  function selectExercise(ex: DiveExercise) {
    setSelectedId(ex.id);
    setCode(ex.starter);
    setOutput('');
    setRan(false);
  }

  function resetCode() {
    setCode(selected.starter);
    setOutput('');
    setRan(false);
  }

  function runCode() {
    const logs: string[] = [];
    const fakeConsole = {
      log: (...a: unknown[]) => logs.push(a.map(String).join(' ')),
    };
    try {
      const fn = new Function('console', code);
      fn(fakeConsole);
      setOutput(logs.length ? logs.join('\n') : 'Ran with no output. Add a console.log to see something here.');
    } catch (err) {
      setOutput('Error: ' + (err instanceof Error ? err.message : String(err)));
    }
    setRan(true);
  }

  const isError = output.startsWith('Error:');

  return (
    <Page>
      <PageHeader
        zone="dive"
        title="Write and run code"
        lead="A real editor with a real console, in the browser. Nothing here is graded — it is for trying things until they work."
        actions={
          <button
            type="button"
            onClick={resetCode}
            disabled={!dirty}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-colors',
              !dirty && 'cursor-not-allowed',
            )}
            style={{
              background: 'var(--panel-2)',
              color: dirty ? 'var(--ink)' : 'var(--ink-3)',
            }}
          >
            <RotateCcw size={13} strokeWidth={2.3} />
            Reset to starter
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[236px_1fr]">
        <aside
          className="h-fit rounded-[24px] p-4"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
            Exercises
          </p>
          <div className="flex flex-col gap-1">
            {diveExercises.map((ex) => {
              const active = ex.id === selectedId;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => selectExercise(ex)}
                  aria-current={active ? 'true' : undefined}
                  className="rounded-[14px] px-3 py-2.5 text-left text-[13px] font-semibold leading-snug transition-colors"
                  style={
                    active
                      ? { background: 'var(--active)', color: 'var(--active-fg)' }
                      : { color: 'var(--ink-2)' }
                  }
                >
                  {ex.title}
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-3.5">
          <section
            className="rounded-[24px] p-[18px]"
            style={{ background: PASTEL.purple.fill, color: INK }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.1em]" style={{ opacity: 0.6 }}>
              The brief
            </p>
            <p className="mt-1.5 text-[14px] font-semibold leading-[1.55]">{selected.brief}</p>
          </section>

          <section
            className="overflow-hidden rounded-[24px]"
            style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
          >
            <div className="overflow-hidden rounded-[20px] p-1.5">
              <Editor
                height="380px"
                language="javascript"
                value={code}
                onChange={(v) => setCode(v ?? '')}
                theme={theme === 'light' ? 'light' : 'vs-dark'}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  scrollBeyondLastLine: false,
                  fontFamily: 'ui-monospace, "Cascadia Code", monospace',
                  lineDecorationsWidth: 4,
                  padding: { top: 12, bottom: 12 },
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3">
              <p className="text-[11.5px] font-semibold text-[var(--ink-3)]">
                Runs in your browser. Nothing is uploaded.
              </p>
              <button
                type="button"
                onClick={runCode}
                className="flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-bold transition-transform hover:scale-105"
                style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
              >
                <Play size={14} strokeWidth={2.4} />
                Run
              </button>
            </div>
          </section>

          <section
            className="rounded-[24px] p-[18px]"
            style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
                <Terminal size={12} strokeWidth={2.3} />
                Console
              </p>
              {ran && (
                <button
                  type="button"
                  onClick={() => {
                    setOutput('');
                    setRan(false);
                  }}
                  className="flex items-center gap-1 text-[11px] font-bold text-[var(--ink-3)] transition-colors hover:text-[var(--ink)]"
                >
                  <Trash2 size={11} strokeWidth={2.3} />
                  Clear
                </button>
              )}
            </div>
            <pre
              className="min-h-[88px] whitespace-pre-wrap rounded-[16px] p-3.5 font-mono text-[12.5px] leading-[1.6]"
              style={{
                background: isError ? PASTEL.salmon.wash : 'var(--panel-2)',
                color: output ? 'var(--ink)' : 'var(--ink-3)',
              }}
            >
              {output || 'Press Run and anything you console.log will appear here.'}
            </pre>
          </section>
        </div>
      </div>
    </Page>
  );
}
