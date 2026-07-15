'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  GraduationCap,
  Code2,
  Terminal,
  Sparkles,
  Briefcase,
  Compass,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { INK, PASTEL, type PastelKey } from './palette';

/**
 * The course grid, cloned from the education dashboard: category pills with a
 * black active lens driving an animated grid of colorful course cards (icon
 * chip, category, rating, title, learner count, avatar stack). Recolored to
 * North's pop pastels and wired to filter by category.
 */

interface Cat {
  key: string;
  label: string;
  icon: LucideIcon;
}
const CATS: Cat[] = [
  { key: 'all', label: 'All', icon: GraduationCap },
  { key: 'web', label: 'Web', icon: Code2 },
  { key: 'systems', label: 'Systems', icon: Terminal },
  { key: 'ai', label: 'AI', icon: Sparkles },
  { key: 'career', label: 'Career', icon: Briefcase },
  { key: 'design', label: 'Design', icon: Compass },
];

interface Track {
  id: string;
  cat: string;
  catLabel: string;
  icon: LucideIcon;
  title: string;
  learners: string;
  rating: number;
  fill: PastelKey;
  href: string;
  top?: boolean;
}
const TRACKS: Track[] = [
  { id: 'app-router', cat: 'web', catLabel: 'Web Dev', icon: Code2, title: 'Next.js App Router, End to End', learners: '9,530', rating: 4.8, fill: 'salmon', href: '/trace', top: true },
  { id: 'dsa', cat: 'systems', catLabel: 'Systems', icon: Terminal, title: 'DSA & Problem Solving for Interviews', learners: '2,208', rating: 4.9, fill: 'gold', href: '/trace' },
  { id: 'llm-apps', cat: 'ai', catLabel: 'AI', icon: Sparkles, title: 'Build LLM Apps with the AI SDK', learners: '6,726', rating: 4.7, fill: 'purple', href: '/trace' },
  { id: 'sql', cat: 'systems', catLabel: 'Data', icon: Terminal, title: 'SQL & Databases from Scratch', learners: '3,982', rating: 4.6, fill: 'mint', href: '/trace' },
  { id: 'interview', cat: 'career', catLabel: 'Career', icon: Briefcase, title: 'Land Your First Frontend Internship', learners: '1,463', rating: 4.9, fill: 'peach', href: '/field', top: true },
  { id: 'design-sys', cat: 'design', catLabel: 'Design', icon: Compass, title: 'Design Systems for Engineers', learners: '4,110', rating: 4.5, fill: 'blue', href: '/trace' },
];

export function CourseShelf() {
  const [cat, setCat] = useState('all');
  const reduce = useReducedMotion();
  const tracks = cat === 'all' ? TRACKS : TRACKS.filter((t) => t.cat === cat);

  return (
    <section className="mt-7">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[17px] font-bold" style={{ color: 'var(--ink)' }}>
          Keep climbing
        </h2>
        <Link href="/trace" className="text-[12.5px] font-semibold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]">
          See all
        </Link>
      </div>

      {/* category pills */}
      <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1">
        {CATS.map((c) => {
          const Icon = c.icon;
          const active = cat === c.key;
          return (
            <button
              key={c.key}
              onClick={() => setCat(c.key)}
              aria-pressed={active}
              className="relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-colors"
              style={{ color: active ? 'var(--active-fg)' : 'var(--ink)' }}
            >
              {active && (
                <motion.span
                  layoutId="cat-pill"
                  className="absolute inset-0 -z-0 rounded-full"
                  style={{ background: 'var(--active)' }}
                  transition={{ type: 'spring', stiffness: 480, damping: 40 }}
                />
              )}
              {!active && <span className="absolute inset-0 -z-0 rounded-full" style={{ background: 'var(--panel)', border: '1px solid var(--line)' }} />}
              <Icon size={15} strokeWidth={2} className="relative z-[1]" />
              <span className="relative z-[1]">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* course cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {tracks.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={reduce ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.21, 0.6, 0.35, 1] }}
            >
              <CourseCard track={t} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}

function CourseCard({ track }: { track: Track }) {
  const Icon = track.icon;
  const pal = PASTEL[track.fill];
  return (
    <Link href={track.href} className="block">
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="relative flex h-[172px] flex-col overflow-hidden rounded-[24px] p-[18px]"
        style={{ background: pal.fill, color: INK }}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-white">
            <Icon size={18} strokeWidth={1.9} style={{ color: INK }} />
          </span>
          <span className="mt-3 text-[12.5px] font-semibold">{track.catLabel}</span>
          <div className="ml-auto flex items-center gap-1.5">
            {track.top && (
              <span className="flex h-[30px] items-center rounded-full bg-white/80 px-2.5 text-[11px] font-bold">
                Top 10
              </span>
            )}
            <span className="flex h-[30px] items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-bold">
              <Star size={11} fill="#F2A93B" strokeWidth={0} />
              {track.rating.toFixed(1)}
            </span>
          </div>
        </div>

        <h3 className="mt-auto text-[18px] font-bold leading-[1.25]">{track.title}</h3>
        <p className="mt-1.5 text-[12px] font-medium" style={{ color: `${INK}99` }}>
          {track.learners} learners
        </p>

        {/* decorative learner chips */}
        <span className="absolute bottom-4 right-4 flex">
          {['A', 'R', 'M'].map((c, i) => (
            <span
              key={c}
              className="flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-bold"
              style={{ background: pal.deco, borderColor: pal.fill, color: INK, marginLeft: i === 0 ? 0 : -9, zIndex: i }}
            >
              {c}
            </span>
          ))}
        </span>
      </motion.div>
    </Link>
  );
}
