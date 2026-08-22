'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import { youtubeEmbedUrl, youtubeThumbnail } from '@/lib/media/youtube';
import { cn } from '@/lib/utils';

interface VideoEmbedProps {
  videoId: string;
  title: string;
  className?: string;
}

/**
 * Click-to-play YouTube player.
 *
 * The iframe is only mounted after the viewer asks for it. Mounting it eagerly
 * would pull roughly a megabyte of player code per material and let YouTube set
 * cookies on a page nobody chose to watch a video on yet.
 */
export default function VideoEmbed({ videoId, title, className }: VideoEmbedProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <div
      className={cn('relative w-full overflow-hidden rounded-[12px]', className)}
      style={{ aspectRatio: '16 / 9', background: 'var(--panel-2)' }}
    >
      {playing ? (
        <iframe
          src={`${youtubeEmbedUrl(videoId)}&autoplay=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play "${title}"`}
          className="group absolute inset-0 h-full w-full cursor-pointer border-0 p-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- i.ytimg.com is
              not in the image config, and a poster frame needs no optimisation. */}
          <img
            src={youtubeThumbnail(videoId)}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span
            className="absolute inset-0 transition-colors"
            style={{ background: 'rgba(15, 14, 12, 0.28)' }}
          />
          <span
            className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform group-hover:scale-105 group-focus-visible:scale-105"
            style={{ background: 'var(--panel)', color: 'var(--ink)' }}
          >
            <Play size={22} strokeWidth={2.4} className="ml-[3px]" fill="currentColor" />
          </span>
        </button>
      )}
    </div>
  );
}
