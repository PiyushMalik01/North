/** Shared motion vocabulary for the app shell. Keep every zone consistent. */
import type { Variants, Transition } from 'framer-motion';

/** The springy indicator that glides between nav items / pills / capsules. */
export const springIndicator: Transition = {
  type: 'spring',
  stiffness: 480,
  damping: 40,
};

/** The house easing curve for reveals. */
export const easeOut = [0.21, 0.6, 0.35, 1] as const;

/** Page cross-fade + slight lift on route change. */
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: easeOut } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: easeOut } },
};
