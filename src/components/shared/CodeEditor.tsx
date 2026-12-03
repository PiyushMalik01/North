'use client';

import { useEffect, useId, useRef } from 'react';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';
import { useThemeStore } from '@/store/themeStore';
import { useEditorCodeStore } from '@/store/editorCodeStore';
import { refusePaste } from './pastePolicy';

// The only place in the app that loads Monaco, and never on the server.
const Monaco = dynamic(() => import('@monaco-editor/react').then((m) => m.Editor), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-xs text-[var(--text-muted)]">
      loading editor…
    </div>
  ),
});

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  /** A Monaco language id. */
  language: string;
  label: string;
  /** Gives each file or language its own undo history. */
  path?: string;
  readOnly?: boolean;
  /** Refuses paste (keyboard, menu) and drop. Off by default: practice screens allow paste. */
  blockPaste?: boolean;
  onPasteAttempt?: (chars: number) => void;
  height?: string;
  className?: string;
}

export function CodeEditor({
  value,
  onChange,
  language,
  label,
  path,
  readOnly,
  blockPaste,
  onPasteAttempt,
  height = '100%',
  className,
}: CodeEditorProps) {
  const theme = useThemeStore((s) => s.theme);
  const ref = useRef<HTMLDivElement>(null);
  const attempt = useRef(onPasteAttempt);
  useEffect(() => {
    attempt.current = onPasteAttempt;
  });

  // Tell Nor what is in the editor; withdrawn when this editor goes away.
  const owner = useId();
  useEffect(() => {
    useEditorCodeStore.getState().publish(owner, { language, source: value });
  }, [owner, language, value]);
  useEffect(() => () => useEditorCodeStore.getState().clear(owner), [owner]);

  // Capture on the wrapper so Monaco's own handlers never see the event.
  useEffect(() => {
    const el = ref.current;
    if (!el || !blockPaste) return;
    const refuse = (e: ClipboardEvent | DragEvent) => refusePaste(e, (n) => attempt.current?.(n));
    el.addEventListener('paste', refuse, true);
    el.addEventListener('drop', refuse, true);
    return () => {
      el.removeEventListener('paste', refuse, true);
      el.removeEventListener('drop', refuse, true);
    };
  }, [blockPaste]);

  return (
    <div ref={ref} className={cn('h-full w-full', className)}>
      <Monaco
        height={height}
        theme={theme === 'light' ? 'vs' : 'vs-dark'}
        language={language}
        path={path}
        value={value}
        onChange={(v) => onChange?.(v ?? '')}
        options={{
          ariaLabel: label,
          readOnly,
          contextmenu: !blockPaste,
          minimap: { enabled: false },
          fontSize: 13,
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          padding: { top: 12, bottom: 12 },
          automaticLayout: true,
        }}
      />
    </div>
  );
}
