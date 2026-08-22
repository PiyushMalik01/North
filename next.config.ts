import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

/**
 * Find the directory that owns `node_modules/next`.
 *
 * This repo is developed in git worktrees nested inside the main checkout, and
 * they share the parent's `node_modules`. Without an explicit root, Turbopack
 * infers the worktree, then fails because it cannot resolve `next` from there.
 * Walking up finds the same answer from the main checkout and from a worktree,
 * so this is safe to commit.
 */
function workspaceRoot(start: string): string {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, 'node_modules', 'next'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return path.resolve(start);
    dir = parent;
  }
}

/**
 * Security headers.
 *
 * The app previously shipped none. These are the defaults that cost nothing and
 * close off clickjacking, MIME sniffing, and referrer leakage. A full CSP is
 * deliberately not set here: Next injects inline scripts for hydration and the
 * theme flash-guard, so a strict policy needs per-request nonces and belongs in
 * the proxy once the inline surface is nonce-able.
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  // Only meaningful over HTTPS; browsers ignore it on http://localhost.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  turbopack: { root: workspaceRoot(path.dirname(fileURLToPath(import.meta.url))) },

  images: {
    // Course thumbnails are hosted on Unsplash's CDN.
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' }],
  },

  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // API responses are per-user and must never be cached by a shared proxy.
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, must-revalidate' }],
      },
    ];
  },
};

export default nextConfig;
