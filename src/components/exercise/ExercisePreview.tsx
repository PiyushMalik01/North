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
import { emitTypeScript } from './emitTs';

const DEBOUNCE_MS = 400;

interface ExercisePreviewProps {
  files: PreviewFile[];
  className?: string;
}

/** Runs the learner's HTML, CSS and JavaScript in a sandboxed iframe and lists what it logs. */
export function ExercisePreview({ files, className }: ExercisePreviewProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(files);
  const build = useRef(0);
  const [doc, setDoc] = useState('');
  const [run, setRun] = useState(0);
  const [lines, setLines] = useState<ConsoleLine[]>([]);

  const rebuild = useCallback(async () => {
    const mine = ++build.current;
    const compiled = await emitTypeScript(latest.current);
    if (mine !== build.current) return; // a newer build started meanwhile
    setLines([]);
    setDoc(buildPreviewDoc(compiled));
    setRun((n) => n + 1);
  }, []);

  useEffect(() => {
    latest.current = files;
    const timer = setTimeout(rebuild, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [files, rebuild]);

  // Only the preview's own window is listened to; the sandbox gives it an opaque origin, so the window is the check.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const line = parsePreviewMessage(e.data);
      if (line) setLines((prev) => [...prev, line].slice(-MAX_LINES));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <section
      aria-label="Preview"
      className={cn(
        'flex flex-col rounded-xl overflow-hidden',
        'bg-[var(--card)] border border-[var(--border-color)]',
        className,
      )}
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-color)] bg-[var(--surface-1)]">
        <h2 className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--text-muted)]">
          Preview
        </h2>
        <button
          type="button"
          onClick={rebuild}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded px-1.5 py-1"
        >
          <Play size={12} strokeWidth={2.25} />
          Run
        </button>
      </div>
      <iframe
        key={run}
        ref={frame}
        title="Live preview of your code"
        sandbox="allow-scripts"
        srcDoc={doc}
        className="w-full h-64 bg-white"
      />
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
