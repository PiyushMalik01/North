'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOnboardingStore } from '@/store/onboardingStore';
import { OnboardingProgress } from './OnboardingProgress';
import { WelcomeStep } from './steps/WelcomeStep';
import { CollegeStep } from './steps/CollegeStep';
import { KnownSkillsStep } from './steps/KnownSkillsStep';
import { FindYourLoveStep } from './steps/FindYourLoveStep';
import { TheChoicesStep } from './steps/TheChoicesStep';
import { NorStep } from './steps/NorStep';
import { FirstWin } from './FirstWin';
import { cn } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';
import type { YearValue } from '@/types';

const TOTAL_STEPS = 6;

const stepVariants = {
  enter: { opacity: 0, y: 24 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

interface WizardProps {
  /** What the account already knows, so it is not asked again. */
  known?: { name: string; college: string; year: YearValue | null };
  /** Step key to open on, e.g. "choices" when retaking the personality questions. */
  startAt?: string;
  /** The signed-in learner's id when they may still play the first-win round. */
  firstWinFor?: string;
}

export function OnboardingWizard({ known, startAt, firstWinFor }: WizardProps) {
  const { currentStep, nextStep, prevStep, setStep, markFirstWin } = useOnboardingStore();
  // Decided once in the browser, where the saved draft is known. Only a learner who may get the round waits (null).
  const [firstWin, setFirstWin] = useState<boolean | null>(firstWinFor ? null : false);
  useEffect(() => {
    const saved = useOnboardingStore.getState();
    setFirstWin(!!firstWinFor && saved.firstWinUser !== firstWinFor && saved.currentStep === 0 && !startAt);
    // Once on mount: the props come from the server and never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNext = useCallback(() => nextStep(), [nextStep]);
  const handleBack = useCallback(() => prevStep(), [prevStep]);

  const steps = [
    <WelcomeStep key="welcome" onNext={handleNext} />,
    <CollegeStep key="college" onNext={handleNext} />,
    <KnownSkillsStep key="known" onNext={handleNext} />,
    <FindYourLoveStep key="love" onNext={handleNext} />,
    <TheChoicesStep key="choices" onNext={handleNext} />,
    <NorStep key="nor" />,
  ];

  useEffect(() => {
    const { data, updateData } = useOnboardingStore.getState();
    if (known) {
      updateData({
        name: data.name || known.name,
        college: data.college || known.college,
        // The year has a default, so an untouched draft is the only safe time to fill it.
        ...(known.year && !data.college ? { year: known.year } : {}),
      });
    }
    const at = steps.findIndex((s) => s.key === startAt);
    if (at >= 0) setStep(at);
    // Once on mount: the props come from the server and never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 bg-[var(--background)] overflow-hidden flex flex-col">
      {/* Top bar */}
      <div
        className={cn(
          'relative z-20 flex items-center justify-between px-6 pt-5 pb-2',
          'max-w-2xl mx-auto w-full',
        )}
      >
        {currentStep > 0 ? (
          <button
            onClick={handleBack}
            className="p-2 -ml-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft size={18} />
          </button>
        ) : (
          <div className="w-[34px]" />
        )}

        <OnboardingProgress currentStep={currentStep} totalSteps={TOTAL_STEPS} onStepClick={firstWin ? undefined : setStep} />

        <div className="w-[34px]" />
      </div>

      {/* Step content */}
      <div className="relative flex-1 overflow-hidden">
        {firstWin && firstWinFor ? (
          // Outside the keyed step, so nothing the learner clicks can remount the round.
          <div className="absolute inset-0 flex justify-center px-4 py-4 sm:px-6">
            <FirstWin onUsed={() => markFirstWin(firstWinFor)} onDone={() => setFirstWin(false)} />
          </div>
        ) : (
          firstWin === false && (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
                className="absolute inset-0 flex items-stretch justify-center px-4 py-4 sm:px-6"
              >
                {steps[currentStep]}
              </motion.div>
            </AnimatePresence>
          )
        )}
      </div>
    </div>
  );
}
