'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { CodeEditor } from '@/components/shared/CodeEditor';

export interface CodeFile {
  filename: string;
  content: string;
  language?: string;
}

interface ExerciseEditorProps {
  files: CodeFile[];
  values: Record<string, string>;
  onChange: (filename: string, content: string) => void;
  onPasteAttempt?: (chars: number) => void;
  className?: string;
}

function inferLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'html':
      return 'html';
    case 'py':
      return 'python';
    case 'md':
      return 'markdown';
    default:
      return 'typescript';
  }
}

export function ExerciseEditor({
  files,
  values,
  onChange,
  onPasteAttempt,
  className,
}: ExerciseEditorProps) {
  const [activeFile, setActiveFile] = useState(files[0]?.filename ?? '');
  const language =
    files.find((f) => f.filename === activeFile)?.language ?? inferLanguage(activeFile);

  return (
    <div
      className={cn(
        'flex flex-col rounded-xl overflow-hidden',
        'bg-[var(--card)] border border-[var(--border-color)]',
        className,
      )}
    >
      {/* Tabs */}
      <div
        className={cn(
          'flex items-center gap-1 px-2 pt-2',
          'border-b border-[var(--border-color)]',
          'bg-[var(--surface-1)]',
          'overflow-x-auto',
        )}
      >
        {files.map((f) => {
          const isActive = f.filename === activeFile;
          return (
            <button
              key={f.filename}
              type="button"
              onClick={() => setActiveFile(f.filename)}
              className={cn(
                'inline-flex items-center gap-2',
                'px-3 py-1.5 -mb-px rounded-t-md',
                'text-[12px] font-mono tracking-tight',
                'border-x border-t',
                'whitespace-nowrap',
                'transition-colors duration-150',
                isActive
                  ? 'bg-[var(--card)] border-[var(--border-color)] text-[var(--text-primary)]'
                  : 'bg-transparent border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
              )}
            >
              {f.filename}
            </button>
          );
        })}
      </div>

      {/* Editor */}
      <div className="flex-1 min-h-[300px]">
        <CodeEditor
          label={`Code: ${activeFile}`}
          path={activeFile}
          language={language}
          value={values[activeFile] ?? ''}
          onChange={(v) => onChange(activeFile, v)}
          blockPaste
          onPasteAttempt={onPasteAttempt}
        />
      </div>
    </div>
  );
}
