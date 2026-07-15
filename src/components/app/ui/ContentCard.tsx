'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Star, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { POP, type PopHue } from '../nav';
import { Avatars } from './Avatars';

interface ContentCardProps {
  hue: PopHue;
  icon?: LucideIcon;
  category: string;
  title: string;
  /** e.g. "1,463 learners" */
  meta?: string;
  rating?: number;
  learners?: string[];
  href?: string;
  /** Featured cards use a full hue gradient; the rest use a soft tint. */
  featured?: boolean;
  className?: string;
}

/**
 * A course / content card — icon chip, category, rating pill, title, meta, and
 * an avatar stack. Featured variant fills with the zone gradient (education's
 * hero card); the default is a quiet tinted panel. Lifts on hover.
 */
export function ContentCard({
  hue,
  icon: Icon,
  category,
  title,
  meta,
  rating,
  learners = [],
  href,
  featured = false,
  className,
}: ContentCardProps) {
  const pop = POP[hue];
  const onGradient = featured;

  const body = (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className={cn(
        'squircle relative flex h-full min-h-[184px] flex-col rounded-3xl p-5',
        featured ? 'text-[var(--accent-fg)]' : 'app-card',
        className,
      )}
      style={
        featured
          ? {
              background: `linear-gradient(135deg, ${pop.color} 0%, color-mix(in srgb, ${pop.color} 65%, #000) 100%)`,
              color: '#0A0A0B',
            }
          : undefined
      }
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <span
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{
              background: onGradient ? 'rgba(255,255,255,0.9)' : pop.soft,
              color: onGradient ? '#0A0A0B' : pop.color,
            }}
          >
            <Icon size={19} />
          </span>
        )}
        <span
          className={cn(
            'mt-2.5 text-[13px] font-semibold',
            onGradient ? 'text-black/80' : 'text-[var(--text-secondary)]',
          )}
        >
          {category}
        </span>
        {rating != null && (
          <span
            className={cn(
              'ml-auto flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-bold',
              onGradient ? 'bg-white/90 text-black' : 'text-[var(--text-primary)]',
            )}
            style={onGradient ? undefined : { background: 'var(--surface-3)' }}
          >
            <Star size={11} fill="#F5B301" strokeWidth={0} />
            {rating.toFixed(1)}
          </span>
        )}
      </div>

      <h3
        className={cn(
          'mt-auto text-[19px] font-bold leading-snug tracking-tight',
          onGradient ? 'text-black' : 'text-[var(--text-primary)]',
        )}
      >
        {title}
      </h3>

      <div className="mt-3 flex items-center justify-between">
        {meta && (
          <span
            className={cn(
              'text-[12px] font-medium',
              onGradient ? 'text-black/60' : 'text-[var(--text-muted)]',
            )}
          >
            {meta}
          </span>
        )}
        {learners.length > 0 && (
          <Avatars names={learners} size={28} ring={onGradient ? pop.color : 'var(--card-bg)'} />
        )}
      </div>
    </motion.div>
  );

  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
