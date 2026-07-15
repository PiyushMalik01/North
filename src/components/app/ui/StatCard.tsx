'use client';

import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { POP, type PopHue } from '../nav';
import { rise } from '../motion';

interface StatCardProps {
  hue: PopHue;
  icon?: LucideIcon;
  label: string;
  value: React.ReactNode;
  /** Small note under the value (delta, unit, context). */
  sub?: React.ReactNode;
  /** Optional visual in the lower area (spark, bars). */
  children?: React.ReactNode;
  className?: string;
}

/**
 * A pop-tinted stat tile with a big decorative glyph bleeding out of the corner
 * — the intelly stat-card silhouette, in North's chrome + one hue. Rises on
 * mount and lifts on hover.
 */
export function StatCard({ hue, icon: Icon, label, value, sub, children, className }: StatCardProps) {
  const pop = POP[hue];
  return (
    <motion.div
      variants={rise}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className={cn('app-card squircle relative overflow-hidden rounded-3xl p-5', className)}
    >
      {/* zone-hue wash */}
      <div
        className="pointer-events-none absolute inset-0 -z-0"
        style={{ background: `radial-gradient(120% 90% at 100% 0%, ${pop.soft} 0%, transparent 60%)` }}
      />
      {/* oversized decorative glyph */}
      {Icon && (
        <Icon
          size={130}
          strokeWidth={1}
          className="pointer-events-none absolute -bottom-8 -right-6 -z-0 opacity-[0.06]"
          style={{ color: pop.color }}
        />
      )}

      <div className="relative z-[1] flex items-center gap-2">
        {Icon && (
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ background: pop.soft, color: pop.color }}
          >
            <Icon size={16} />
          </span>
        )}
        <span className="text-[13px] font-medium text-[var(--text-secondary)]">{label}</span>
      </div>

      <div className="relative z-[1] mt-3 font-[family-name:var(--font-oswald)] text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        {value}
      </div>
      {sub && <div className="relative z-[1] mt-1 text-[12px] text-[var(--text-muted)]">{sub}</div>}
      {children && <div className="relative z-[1] mt-3">{children}</div>}
    </motion.div>
  );
}
