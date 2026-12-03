'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { isPreviewable } from '@/lib/exercise/previewDoc';
import { loadDraft } from '@/lib/exercise/draft';
import { TaskPanel, type PracticeChallenge } from './TaskPanel';
import { ExerciseEditor, type CodeFile } from './ExerciseEditor';
import { ExercisePreview } from './ExercisePreview';
import type { SkillExercise } from '@/lib/skills/types';

interface ExerciseRunnerProps {
  skill: { slug: string; name: string; exercise: SkillExercise };
  challenges: PracticeChallenge[];
}

const DEFAULT_FILES: CodeFile[] = [{ filename: 'index.ts', content: '// Your solution here\n\n' }];

export function ExerciseRunner({ skill, challenges }: ExerciseRunnerProps) {
  const files: CodeFile[] = skill.exercise.starterCode ?? DEFAULT_FILES;

  const [codeValues, setCodeValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(files.map((f) => [f.filename, f.content])),
  );

  // After a hung tab was reloaded: put back the files saved at the last run.
  useEffect(() => {
    const saved = loadDraft(
      sessionStorage,
      skill.slug,
      files.map((f) => f.filename),
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage exists only in the browser, so this can not be the initial state
    if (saved) setCodeValues((prev) => ({ ...prev, ...saved }));
  }, [skill.slug, files]);

  const onCodeChange = useCallback((filename: string, content: string) => {
    setCodeValues((prev) => ({ ...prev, [filename]: content }));
  }, []);

  const previewFiles = useMemo(
    () => files.map((f) => ({ filename: f.filename, content: codeValues[f.filename] ?? '' })),
    [files, codeValues],
  );

  return (
    <div
      className={cn(
        'flex flex-col lg:flex-row',
        'min-h-[calc(100vh-3.5rem)]',
        'bg-[var(--background)]',
      )}
    >
      <TaskPanel
        skillName={skill.name}
        skillSlug={skill.slug}
        exercise={skill.exercise}
        challenges={challenges}
      />

      <main className="flex-1 p-5 lg:p-8 flex flex-col gap-5 lg:gap-6 min-w-0">
        <div className="h-[460px] lg:h-auto lg:flex-1 lg:min-h-[460px]">
          <ExerciseEditor
            files={files}
            values={codeValues}
            onChange={onCodeChange}
            className="h-full"
          />
        </div>

        {isPreviewable(previewFiles) && <ExercisePreview slug={skill.slug} files={previewFiles} />}
      </main>
    </div>
  );
}
