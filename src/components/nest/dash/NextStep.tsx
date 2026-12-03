'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Clock3 } from 'lucide-react';
import type { NextStep as Step, Snapshot } from '@/lib/dashboard/metrics';
import { cn } from '@/lib/utils';
import { useRecommendations } from '@/lib/recommend/useRecommendations';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';

/**
 * "Your next move" - the one card that answers the question a student actually
 * arrives with. It replaced a decorative sentence ("about 40 minutes from your
 * next unlock") that was true of nobody; the target, the reason and the time
 * cost are all computed from where this learner actually is.
 */
export function NextStep({ snap }: { snap: Snapshot }) {
  const reduce = useReducedMotion();
  const { data, loaded } = useRecommendations();
  const top = data?.recommendations[0];
  // The server's pick wins; the browser's guess is only the fallback.
  const step: Step = top
    ? {
        title: `${top.state === 'in-progress' ? 'Continue' : 'Start'} ${top.name}`,
        why: top.reason,
        href: `/skills/${top.slug}`,
        cta: top.state === 'in-progress' ? 'Continue' : 'Open the skill',
      }
    : snap.nextStep;

  return (
    <motion.div
      initial={reduce ? false : { y: 14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, delay: 0.05, ease: [0.21, 0.6, 0.35, 1] }}
      className="relative mt-5 overflow-hidden rounded-[24px] p-5"
      style={{ background: PASTEL.gold.fill, color: INK }}
    >
      {/* the north star, the one mark this card gets */}
      <svg
        className="pointer-events-none absolute -right-6 -top-8 rotate-[12deg]"
        width="150"
        height="150"
        viewBox="0 0 100 100"
        fill={PASTEL.gold.deco}
        aria-hidden
      >
        <path d="M50 0 L58 42 L100 50 L58 58 L50 100 L42 58 L0 50 L42 42 Z" />
      </svg>

      {/* Hidden, not removed, until the server answers: the card keeps its size and never shows one step then another. */}
      <div
        className={cn(
          'relative flex flex-wrap items-end justify-between gap-x-6 gap-y-4',
          !loaded && 'invisible'
        )}
      >
        <div className="min-w-0 max-w-[46ch]">
          <p
            className="text-[10px] font-bold uppercase tracking-[0.14em]"
            style={{ color: inkAlpha(0.55) }}
          >
            Your next move
          </p>
          <p className="mt-2 text-[21px] font-extrabold leading-[1.2] tracking-[-0.01em]">
            {step.title}
          </p>
          <p className="mt-1.5 text-[13px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
            {step.why}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {step.minutes ? (
            <span
              className="flex items-center gap-1.5 text-[12px] font-semibold"
              style={{ color: inkAlpha(0.6) }}
            >
              <Clock3 size={13} strokeWidth={2.2} />
              about {step.minutes} min
            </span>
          ) : null}
          <Link
            href={step.href}
            className="flex items-center gap-2 rounded-full px-5 py-3 text-[13.5px] font-bold transition-transform hover:scale-[1.03]"
            style={{ background: INK, color: '#FFFFFF' }}
          >
            {step.cta}
            <ArrowRight size={15} strokeWidth={2.4} />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
