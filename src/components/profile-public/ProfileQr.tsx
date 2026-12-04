import { QrCode } from 'lucide-react';
import { qrMatrix, qrPath } from '@/lib/qr/encode';

/**
 * A QR code for the public profile, drawn on the server as SVG: a recruiter
 * scans it off a printed resume or a phone screen and lands on this page.
 * Dark modules on the white panel, with the standard four-module quiet zone.
 */
export function ProfileQr({ url }: { url: string }) {
  const m = qrMatrix(url);
  const n = m.length + 8;
  return (
    <section className="mx-auto mt-6 flex w-full max-w-[880px] flex-col items-center gap-5 rounded-[22px] bg-[var(--panel)] p-5 sm:flex-row sm:p-6">
      <svg
        viewBox={`0 0 ${n} ${n}`}
        className="h-40 w-40 shrink-0 bg-[var(--panel)] fill-[var(--ink)]"
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR code for ${url}`}
      >
        <path d={qrPath(m)} />
      </svg>
      <div className="min-w-0 text-center sm:text-left">
        <h2 className="flex items-center justify-center gap-2 text-[15px] font-bold tracking-[-0.01em] sm:justify-start">
          <QrCode size={16} aria-hidden /> Scan to open this profile
        </h2>
        <p className="mt-1 text-[13px] text-[var(--ink-2)]">
          Put it on a resume or a slide. It opens this page, with every skill proven and every
          credential checkable.
        </p>
        <p className="mt-2 break-all font-mono text-[12px] text-[var(--ink-3)]">{url}</p>
      </div>
    </section>
  );
}
