/**
 * Recognise a YouTube URL that points at a single, embeddable video.
 *
 * A channel or playlist link (`youtube.com/@cs50`) is deliberately not
 * embeddable here: it would render an empty player. Callers fall back to an
 * ordinary outbound link when this returns null.
 */

const ID = /^[A-Za-z0-9_-]{11}$/;

export function youtubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  const host = parsed.hostname.replace(/^www\./, '');

  // https://youtu.be/<id>
  if (host === 'youtu.be') {
    const id = parsed.pathname.slice(1).split('/')[0];
    return ID.test(id) ? id : null;
  }

  if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'youtube-nocookie.com') {
    return null;
  }

  // https://youtube.com/watch?v=<id>
  const v = parsed.searchParams.get('v');
  if (v && ID.test(v)) return v;

  // https://youtube.com/embed/<id>, /shorts/<id>, /live/<id>
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length === 2 && ['embed', 'shorts', 'live'].includes(segments[0])) {
    return ID.test(segments[1]) ? segments[1] : null;
  }

  return null;
}

/**
 * The privacy-enhanced embed URL. youtube-nocookie.com does not write tracking
 * cookies until the viewer actually plays, which matters because these players
 * sit on a page students are required to visit.
 */
export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
}

/** Thumbnail for the click-to-play poster, so no iframe loads until asked. */
export function youtubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
