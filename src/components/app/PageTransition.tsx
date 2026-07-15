'use client';

import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { pageTransition } from './motion';

/**
 * Cross-fades + lifts page content on every route change. Keyed by pathname so
 * each page re-mounts its entrance; no AnimatePresence needed (avoids the
 * double-mount flash with App Router layouts).
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <motion.div key={pathname} variants={pageTransition} initial="hidden" animate="show">
      {children}
    </motion.div>
  );
}
