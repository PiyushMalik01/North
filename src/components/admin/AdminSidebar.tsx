'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  ClipboardCheck,
  Building2,
  GraduationCap,
  BookOpenCheck,
  Layers,
  Bot,
  SlidersHorizontal,
  ArrowLeft,
  Megaphone,
  Briefcase,
  UserSearch,
  Newspaper,
  FileText,
  Sparkles,
  Copy,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants';

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/moderation', label: 'Moderation', icon: ShieldAlert },
  { href: '/admin/reviews', label: 'Reviews', icon: ClipboardCheck },
  { href: '/admin/similarity', label: 'Similarity', icon: Copy },
  { href: '/admin/colleges', label: 'Colleges', icon: Building2 },
  { href: '/admin/teachers', label: 'Teachers', icon: GraduationCap },
  { href: '/admin/lessons', label: 'Lessons', icon: BookOpenCheck },
  { href: '/admin/content', label: 'Content', icon: Layers },
  { href: '/admin/ai', label: 'nor · AI', icon: Bot },
  { href: '/admin/system', label: 'System', icon: SlidersHorizontal },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/admin/market', label: 'Careers data', icon: Briefcase },
  { href: '/admin/newsletter', label: 'Newsletter', icon: Newspaper },
  { href: '/recruit', label: 'Find learners', icon: UserSearch },
  {
    href: ROUTES.ADMIN_PAPERS,
    label: 'Past papers',
    icon: FileText,
    except: ROUTES.ADMIN_PAPER_DRAFTS,
  },
  { href: ROUTES.ADMIN_PAPER_DRAFTS, label: 'Paper drafts', icon: Sparkles },
];

/** Persistent admin sidebar with active-route highlighting. */
export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 flex-col border-r border-border bg-card md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-border px-5">
        <span className="font-[family-name:var(--font-oswald)] text-lg font-bold tracking-tight">
          North
        </span>
        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          admin
        </span>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV.map(({ href, label, icon: Icon, exact, except }) => {
          const active =
            (exact ? pathname === href : pathname.startsWith(href)) &&
            !(except && pathname.startsWith(except));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          back to app
        </Link>
      </div>
    </aside>
  );
}

/** The same links as a scrolling row for phones, where the sidebar is hidden. */
export function AdminMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin sections"
      className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 md:hidden"
    >
      {[...NAV, { href: '/dashboard', label: 'back to app', icon: ArrowLeft, exact: true }].map(
        ({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </Link>
          );
        }
      )}
    </nav>
  );
}
