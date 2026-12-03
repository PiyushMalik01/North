'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  MAX_LINES,
  buildPreviewDoc,
  parsePreviewMessage,
  type ConsoleLine,
  type PreviewFile,
} from '@/lib/exercise/previewDoc';
import { saveDraft } from '@/lib/exercise/draft';
import { emitTypeScript } from './emitTs';

interface ExercisePreviewProps {
  slug: string;
  files: PreviewFile[];
  className?: string;
}

const snapshot = (files: PreviewFile[]) => JSON.stringify(files);

/**
 * Runs the learner's code in a sandboxed iframe, only when they press Run.
 * The frame shares this page's thread, so code is never run on its own while typing.
 */
export function ExercisePreview({ slug, files, className }: ExercisePreviewProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(files);
  const build = useRef(0);
  const count = useRef(0);
  const [doc, setDoc] = useState('');
  const [run, setRun] = useState(0);
  const [ranWith, setRanWith] = useState<string | null>(null);
  const [lines, setLines] = useState<ConsoleLine[]>([]);

  useEffect(() => {
    latest.current = files;
  });

  const rebuild = useCallback(async () => {
    const mine = ++build.current;
    const current = latest.current;
    // Saved first: if the learner's own code hangs this tab, a reload brings their work back.
    saveDraft(
      sessionStorage,
      slug,
      Object.fromEntries(current.map((f) => [f.filename, f.content])),
    );
    const compiled = await emitTypeScript(current);
    if (mine !== build.current) return; // a newer run started meanwhile
    count.current = compiled.errors.length;
    setLines(compiled.errors.map((text) => ({ level: 'error', text })));
    setRanWith(snapshot(current));
    setDoc(buildPreviewDoc(compiled.files));
    setRun((n) => n + 1);
  }, [slug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        void rebuild();
      }
    };
    // Capture phase: the editor handles Ctrl+Enter itself and would otherwise swallow it.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [rebuild]);

  // Only the preview's own window is listened to; the sandbox gives it an opaque origin, so the window is the check.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      if (count.current > MAX_LINES) return; // capped: no more state updates until the next run
      const line = parsePreviewMessage(e.data);
      if (!line) return;
      count.current += 1;
      const next = count.current > MAX_LINES ? { level: 'warn' as const, text: 'Output truncated.' } : line;
      setLines((prev) => [...prev, next]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const stale = ranWith !== null && ranWith !== snapshot(files);

  return (
    <section
      aria-label="Preview"
      className={cn(
        'flex flex-col rounded-xl overflow-hidden',
        'bg-[var(--card)] border border-[var(--border-color)]',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-color)] bg-[var(--surface-1)]">
        <h2 className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--text-muted)]">
          Preview
          {stale && <span className="ml-2 normal-case tracking-normal">(out of date)</span>}
        </h2>
        <button
          type="button"
          onClick={() => void rebuild()}
          title="Ctrl+Enter"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded px-1.5 py-1"
        >
          <Play size={12} strokeWidth={2.25} />
          Run
        </button>
        <p className="basis-full text-[11px] text-[var(--text-muted)]">
          Your code runs when you press Run (or Ctrl+Enter). Your files are saved just before each run, so if your code
          freezes the tab, reload to get them back.
        </p>
      </div>
      {ranWith === null ? (
        <p className="h-64 flex items-center justify-center text-sm text-[var(--text-muted)]">
          Press Run to see your code.
        </p>
      ) : (
        <iframe
          key={run}
          ref={frame}
          title="Live preview of your code"
          sandbox="allow-scripts"
          srcDoc={doc}
          className="w-full h-64 bg-white"
        />
      )}
      <div
        role="log"
        aria-label="Preview console"
        className="max-h-40 min-h-12 overflow-y-auto border-t border-[var(--border-color)] bg-[var(--surface-1)] p-2 font-mono text-xs"
      >
        {lines.length === 0 ? (
          <p className="text-[var(--text-muted)]">Console output appears here.</p>
        ) : (
          lines.map((l, i) => (
            <p
              key={i}
              className={cn(
                'whitespace-pre-wrap break-words',
                l.level === 'error' && 'text-[var(--destructive)]',
                l.level === 'warn' && 'text-[var(--accent-text)]',
                l.level === 'log' && 'text-[var(--text-primary)]',
              )}
            >
              {l.text}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
