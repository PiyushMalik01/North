'use client';

import { useState } from 'react';
import { useCardKeys } from './hooks';
import { OptionButton } from './parts';

/** Numbered options, picked by tap or by the keys 1 to n. The first pick is the answer. */
export function PickOptions({
  options,
  locked,
  answerIndex,
  onPick,
}: {
  options: string[];
  locked: boolean;
  /** The right option, once revealed. */
  answerIndex?: number;
  onPick: (choice: number) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);

  function pick(i: number) {
    if (locked || picked !== null || i < 0 || i >= options.length) return;
    setPicked(i);
    onPick(i);
  }
  useCardKeys((e) => {
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1) pick(n - 1);
  });

  return (
    <ol className="mt-4 flex flex-col gap-2.5">
      {options.map((option, i) => (
        <li key={i}>
          <OptionButton
            index={i}
            label={option}
            picked={picked === i}
            right={answerIndex === i}
            wrong={answerIndex !== undefined && picked === i && answerIndex !== i}
            locked={locked || picked !== null}
            onPick={() => pick(i)}
          />
        </li>
      ))}
    </ol>
  );
}
