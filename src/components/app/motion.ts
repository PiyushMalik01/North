/** Shared motion vocabulary for the app shell. Keep every zone consistent. */
import type { Variants, Transition } from 'framer-motion';

/** The springy indicator that glides between nav items / pills / capsules. */
export const springIndicator: Transition = {
  type: 'spring',
  stiffness: 480,
  damping: 40,
};

/** A softer spring for cards lifting / bridges. */
export const springSoft: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
};

/** The house easing curve for reveals. */
export const easeOut = [0.21, 0.6, 0.35, 1] as const;

/** Stagger container — children rise in sequence. */
export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

/** A single item rising into place. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOut } },
};

/** Page cross-fade + slight lift on route change. */
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: easeOut } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: easeOut } },
};
