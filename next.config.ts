import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // This repo is also checked out as git worktrees nested inside itself, so
  // Turbopack's root inference walks up and picks the parent lockfile. Pin the
  // root to whichever copy is actually running.
  turbopack: {
    root: path.resolve(process.cwd()),
  },
};

export default nextConfig;
