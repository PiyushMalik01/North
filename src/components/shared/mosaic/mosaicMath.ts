/** Pure helpers for the pixel mosaic engine: camera maths, mip chain, hashing. */

/** A cell size at or below this renders as the plain painting (no blocks). */
export const SMOOTH_CELL = 1.2;

export interface Pt {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MosaicState {
  /** Cell size in CSS px. */
  cell: number;
  /** Camera zoom, 1 = cover fit. */
  zoom: number;
  /** Camera centre as image fractions. */
  fx: number;
  fy: number;
  /** Pointer / resting clarity lens on or off. */
  lens: boolean;
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function hash2(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const loaded = new Map<string, Promise<HTMLImageElement>>();
const mipCache = new WeakMap<HTMLImageElement, CanvasImageSource[]>();

/** One decoded image per src, shared by every mosaic on the page. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = loaded.get(src);
  if (!p) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    p = img.decode().then(() => img);
    p.catch(() => loaded.delete(src));
    loaded.set(src, p);
  }
  return p;
}

/** Half-size copies of the image so big downscales average instead of alias. Built once per image. */
export function buildMips(img: HTMLImageElement): CanvasImageSource[] {
  const hit = mipCache.get(img);
  if (hit) return hit;
  const mips: CanvasImageSource[] = [img];
  mipCache.set(img, mips);
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  let prev: CanvasImageSource = img;
  while (w >= 256) {
    w = Math.floor(w / 2);
    h = Math.floor(h / 2);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const t = c.getContext('2d');
    if (!t) break;
    t.imageSmoothingQuality = 'high';
    t.drawImage(prev, 0, 0, w, h);
    mips.push(c);
    prev = c;
  }
  return mips;
}

/** Smallest mip that still has about twice the target resolution. */
export function pickMip(count: number, srcW: number, targetW: number) {
  let m = 0;
  while (m < count - 1 && srcW / 2 ** (m + 1) >= targetW * 1.5) m++;
  return m;
}

/** Visible source rect (image px) for a canvas of W x H device px, plus device px per image px. */
export function viewRect(iw: number, ih: number, W: number, H: number, st: MosaicState) {
  const s = Math.max(W / iw, H / ih) * st.zoom;
  const w = W / s;
  const h = H / s;
  return {
    x: clamp(st.fx * iw - w / 2, 0, Math.max(0, iw - w)),
    y: clamp(st.fy * ih - h / 2, 0, Math.max(0, ih - h)),
    w,
    h,
    s,
  };
}
