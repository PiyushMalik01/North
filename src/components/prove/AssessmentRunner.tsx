'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, Clock, ChevronRight, RotateCcw, Trophy } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { cn } from '@/lib/utils';
import { INK, PASTEL } from '@/components/app/ui/palette';
import type { Assessment } from '@/data/platform/prove';

interface AssessmentRunnerProps {
  assessment: Assessment;
  onExit: () => void;
  onPassed: () => void;
}

type Phase = 'quiz' | 'result';

/**
 * Runs one assessment.
 *
 * The mechanics were sound; what it lacked was legibility. Right and wrong now
 * read as green and red instead of two shades of grey, the result screen says
 * in words what the score means and what it changed, and everything sits in the
 * app's own type rather than the display face used on the landing page.
 */
export default function AssessmentRunner({ assessment, onExit, onPassed }: AssessmentRunnerProps) {
  const { questions, passPct, durationSec } = assessment;
  const total = questions.length;
  const isRapid = assessment.kind === 'rapid' && durationSec != null;

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [phase, setPhase] = useState<Phase>('quiz');
  const [timeLeft, setTimeLeft] = useState(durationSec ?? null);
  const [finalCorrect, setFinalCorrect] = useState(0);
  const passCalledRef = useRef(false);
  const correctRef = useRef(0); // mirror for use inside interval

  // Keep ref in sync so the interval can read without stale closure
  useEffect(() => {
    correctRef.current = correctCount;
  }, [correctCount]);

  // Countdown for rapid kind
  useEffect(() => {
    if (!isRapid || phase !== 'quiz') return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t === null || t <= 1) {
          clearInterval(id);
          setFinalCorrect(correctRef.current);
          setPhase('result');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRapid, phase]);

  const currentQ = questions[index];
  const resultPct = phase === 'result' ? Math.round((finalCorrect / total) * 100) : 0;
  const passed = resultPct >= passPct;

  useEffect(() => {
    if (phase === 'result' && passed && !passCalledRef.current) {
      passCalledRef.current = true;
      onPassed();
    }
  }, [phase, passed, onPassed]);

  function handleSelect(i: number) {
    if (selected !== null) return;
    setSelected(i);
    if (i === currentQ.answer) setCorrectCount((c) => c + 1);
  }

  function handleNext() {
    if (index + 1 >= total) {
      setFinalCorrect(correctCount);
      setPhase('result');
    } else {
      setIndex((n) => n + 1);
      setSelected(null);
    }
  }

  function handleRetry() {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinalCorrect(0);
    setPhase('quiz');
    setTimeLeft(durationSec ?? null);
    passCalledRef.current = false;
  }

  if (phase === 'result') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-center gap-5 py-8 text-center"
      >
        <span
          className="flex h-16 w-16 items-center justify-center rounded-full"
          style={{
            background: passed ? PASTEL.mint.fill : PASTEL.salmon.fill,
            color: INK,
          }}
        >
          {passed ? <Trophy size={26} strokeWidth={1.8} /> : <X size={26} strokeWidth={2} />}
        </span>

        <div>
          <p className="text-[44px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
            {resultPct}%
          </p>
          <p className="mt-1.5 text-[13px] font-semibold text-[var(--ink-2)]">
            {finalCorrect} of {total} correct · {passPct}% needed to pass
          </p>
        </div>

        <p className="max-w-[44ch] text-[13.5px] leading-[1.55] text-[var(--ink-2)]">
          {passed
            ? `Passed. "${assessment.title}" is now marked proven on this device. Quiz results are not saved to your account yet, so this one does not add XP.`
            : `Not this time. Nothing is lost: your streak, XP and skills are untouched. Review the explanations above and retake it whenever you like.`}
        </p>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleRetry}
            className="flex items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-colors"
            style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
          >
            <RotateCcw size={13} strokeWidth={2.3} /> Try again
          </button>
          <button
            type="button"
            onClick={onExit}
            className="rounded-full px-5 py-2.5 text-[12.5px] font-bold transition-transform hover:scale-105"
            style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
          >
            Back to assessments
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-bold text-[var(--ink-2)]">
          Question {index + 1} of {total}
        </span>
        {isRapid && timeLeft !== null && (
          <span
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold tabular-nums"
            style={{
              background: timeLeft <= 10 ? PASTEL.salmon.fill : 'var(--panel-2)',
              color: timeLeft <= 10 ? INK : 'var(--ink-2)',
            }}
          >
            <Clock size={12} strokeWidth={2.4} /> {timeLeft}s left
          </span>
        )}
      </div>

      <Meter value={Math.round((index / total) * 100)} height={5} hue="salmon" />

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-4"
        >
          <p className="text-[16.5px] font-bold leading-snug text-[var(--ink)]">
            {currentQ.prompt}
          </p>

          <div className="flex flex-col gap-2">
            {currentQ.options.map((opt, i) => {
              const isCorrect = i === currentQ.answer;
              const isPicked = i === selected;
              const answered = selected !== null;

              const background = !answered
                ? 'var(--panel)'
                : isCorrect
                  ? PASTEL.mint.wash
                  : isPicked
                    ? PASTEL.salmon.wash
                    : 'var(--panel)';
              const borderColor = !answered
                ? 'var(--line-2)'
                : isCorrect
                  ? PASTEL.mint.deco
                  : isPicked
                    ? PASTEL.salmon.deco
                    : 'var(--line)';

              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSelect(i)}
                  disabled={answered}
                  className={cn(
                    'flex items-center gap-3 rounded-[14px] px-4 py-3 text-left text-[13.5px] font-medium transition-colors',
                    !answered && 'hover:bg-[var(--panel-2)]',
                  )}
                  style={{
                    border: `1.5px solid ${borderColor}`,
                    background,
                    color: 'var(--ink)',
                    opacity: answered && !isCorrect && !isPicked ? 0.55 : 1,
                  }}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                    style={{ background: 'var(--panel-2)', color: 'var(--ink-2)' }}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {answered && isCorrect && <Check size={16} strokeWidth={3} />}
                  {answered && isPicked && !isCorrect && <X size={16} strokeWidth={3} />}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-3"
            >
              <div
                className="rounded-[14px] px-4 py-3"
                style={{ background: 'var(--panel-2)' }}
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
                  {selected === currentQ.answer ? 'Correct' : 'Why the answer is ' + String.fromCharCode(65 + currentQ.answer)}
                </p>
                <p className="mt-1 text-[13px] leading-[1.55] text-[var(--ink-2)]">
                  {currentQ.explain}
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[12.5px] font-bold transition-transform hover:scale-105"
                  style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
                >
                  {index + 1 >= total ? 'See your score' : 'Next question'}
                  <ChevronRight size={14} strokeWidth={2.4} />
                </button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
