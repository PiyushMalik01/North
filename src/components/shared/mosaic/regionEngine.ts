import { SMOOTH_CELL, buildMips, clamp, hash2, lerp, pickMip, viewRect, type Pt } from './mosaicMath';

/** A rectangle as fractions of the canvas. */
export interface RegionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * What the painter draws. Every field can be tweened from outside: the painter
 * only reads it, so a GSAP timeline owns all the motion.
 */
export interface RegionState {
  /** Cell size in CSS px for each region. At or below SMOOTH_CELL a region is the plain painting. */
  cells: number[];
  /** 0..1 share of cells that are painted; the rest are left as paper. */
  fill: number;
  /** 0..1 pull of every region toward the finished painting. */
  resolve: number;
  /** Per region: -1 idle, otherwise 0..1 progress of a gold sweep. */
  sweep: number[];
  /** 0..1 gold shimmer on cells that are mid-reveal. */
  shimmer: number;
}

export interface RegionOptions {
  mobile: boolean;
  regions: RegionRect[];
  focus: Pt;
  /** Where filling starts, as canvas fractions: cells nearest it are earned first. */
  origin: Pt;
  /** Paper colour as "r,g,b": unearned cells are the painting seen faintly through it. */
  paper: [number, number, number];
  /** Gold as "r,g,b", for sweeps and fresh cells. */
  gold: [number, number, number];
}

export interface RegionPainter {
  state: RegionState;
  invalidate(): void;
  resize(): void;
  setActive(v: boolean): void;
  destroy(): void;
}

const MASK_MIN = 4;
const MASK_MAX = 14;
/** How much paper covers an unearned cell: a pencil under-drawing, not a hole. */
const VEIL = 0.84;

export function createRegionPainter(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  o: RegionOptions,
  initial: RegionState,
): RegionPainter {
  const ctx = canvas.getContext('2d');
  const state: RegionState = { ...initial, cells: [...initial.cells], sweep: [...initial.sweep] };
  const noop: RegionPainter = { state, invalidate() {}, resize() {}, setActive() {}, destroy() {} };
  if (!ctx) return noop;
  const g: CanvasRenderingContext2D = ctx;
  const mips = buildMips(img);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const dprCap = o.mobile ? 1.5 : 2;
  const [gr, gg, gb] = o.gold;
  const [pr, pg, pb] = o.paper;
  const paperPx = (pb << 16) | (pg << 8) | pr;
  const goldPx = (255 << 24) | (gb << 16) | (gg << 8) | gr;

  let dpr = 1;
  let scale = 1;
  let W = 0;
  let H = 0;
  let raf = 0;
  let active = true;
  const tiny = document.createElement('canvas');
  const mask = document.createElement('canvas');
  const fresh = document.createElement('canvas');

  function paintRegion(i: number, rect: RegionRect) {
    const rx = Math.round(rect.x * W);
    const ry = Math.round(rect.y * H);
    const rw = Math.round((rect.x + rect.w) * W) - rx;
    const rh = Math.round((rect.y + rect.h) * H) - ry;
    const k = clamp(state.resolve, 0, 1);
    // Blocks shrink with a narrow canvas so a phone still shows a picture, not eight squares.
    const raw = state.cells[i];
    const sized = raw <= SMOOTH_CELL ? raw : Math.max(SMOOTH_CELL + 0.01, raw * scale);
    const css = Math.exp(lerp(Math.log(Math.max(sized, 1)), 0, k));
    const fill = lerp(state.fill, 1, k);
    const v = viewRect(iw, ih, W, H, { cell: css, zoom: 1, fx: o.focus.x, fy: o.focus.y, lens: false });

    g.save();
    g.beginPath();
    g.rect(rx, ry, rw, rh);
    g.clip();

    // 1. colour: the painting at this region's cell size
    if (css <= SMOOTH_CELL) {
      const r = { x: v.x + rx / v.s, y: v.y + ry / v.s, w: rw / v.s, h: rh / v.s };
      const m = pickMip(mips.length, r.w, rw);
      const f = 2 ** m;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(mips[m], r.x / f, r.y / f, r.w / f, r.h / f, rx, ry, rw, rh);
    } else {
      const cd = Math.max(1, Math.round(css * dpr));
      const cols = Math.ceil(rw / cd);
      const rows = Math.ceil(rh / cd);
      const r = { x: v.x + rx / v.s, y: v.y + ry / v.s, w: (cols * cd) / v.s, h: (rows * cd) / v.s };
      if (tiny.width !== cols || tiny.height !== rows) { tiny.width = cols; tiny.height = rows; }
      const t = tiny.getContext('2d');
      if (t) {
        const m = pickMip(mips.length, r.w, cols);
        const f = 2 ** m;
        t.imageSmoothingQuality = 'high';
        t.clearRect(0, 0, cols, rows);
        t.drawImage(mips[m], r.x / f, r.y / f, r.w / f, r.h / f, 0, 0, cols, rows);
        g.imageSmoothingEnabled = false;
        g.drawImage(tiny, 0, 0, cols, rows, rx, ry, cols * cd, rows * cd);
      }
    }

    // 2. paper: cells not yet earned are veiled, leaving a ghost of the painting
    const md = Math.max(1, Math.round(clamp(css, MASK_MIN, MASK_MAX) * dpr));
    const mc = Math.ceil(rw / md);
    const mr = Math.ceil(rh / md);
    if (mask.width !== mc || mask.height !== mr) { mask.width = mc; mask.height = mr; }
    if (fresh.width !== mc || fresh.height !== mr) { fresh.width = mc; fresh.height = mr; }
    const mg = mask.getContext('2d');
    const fg = fresh.getContext('2d');
    if (mg && fg) {
      const a = mg.createImageData(mc, mr);
      const b = fg.createImageData(mc, mr);
      const pa = new Uint32Array(a.data.buffer);
      const pb = new Uint32Array(b.data.buffer);
      const soft = 0.06;
      const aspect = W / H;
      const dmax = Math.hypot(Math.max(o.origin.x, 1 - o.origin.x) * aspect, Math.max(o.origin.y, 1 - o.origin.y));
      for (let r = 0; r < mr; r++) {
        for (let c = 0; c < mc; c++) {
          // Cells grow outward from the origin, jittered by a hash so the edge is ragged, not a circle.
          const gx = (rx + (c + 0.5) * md) / W;
          const gy = (ry + (r + 0.5) * md) / H;
          const dn = Math.hypot((gx - o.origin.x) * aspect, gy - o.origin.y) / dmax;
          const h = 0.9 * Math.min(1, dn) + 0.1 * hash2(c + i * 97, r + i * 31);
          const rev = clamp((fill * (1 + soft) - h) / soft, 0, 1);
          pa[r * mc + c] = (((Math.round((1 - rev) * VEIL * 255) << 24) | paperPx) >>> 0);
          const glow = rev > 0 && rev < 1 ? 4 * rev * (1 - rev) * state.shimmer : 0;
          pb[r * mc + c] = (((Math.round(glow * 200) << 24) | (goldPx & 0xffffff)) >>> 0);
        }
      }
      mg.putImageData(a, 0, 0);
      fg.putImageData(b, 0, 0);
      g.imageSmoothingEnabled = false;
      g.drawImage(mask, 0, 0, mc, mr, rx, ry, mc * md, mr * md);
      if (state.shimmer > 0.01) g.drawImage(fresh, 0, 0, mc, mr, rx, ry, mc * md, mr * md);
    }

    // 4. a proven skill: one gold sweep across the region
    const p = state.sweep[i] ?? -1;
    if (p >= 0 && p <= 1) {
      const band = rw * 0.5;
      const x0 = rx - band + (rw + band * 2) * p;
      const grad = g.createLinearGradient(x0, ry, x0 + band, ry);
      const peak = Math.sin(p * Math.PI);
      grad.addColorStop(0, `rgba(${gr},${gg},${gb},0)`);
      grad.addColorStop(0.5, `rgba(${gr},${gg},${gb},${0.8 * peak})`);
      grad.addColorStop(1, `rgba(${gr},${gg},${gb},0)`);
      g.fillStyle = grad;
      g.fillRect(rx, ry, rw, rh);
    }
    g.restore();
  }

  function draw() {
    raf = 0;
    if (!W || !active) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    o.regions.forEach((r, i) => paintRegion(i, r));
  }

  const api: RegionPainter = {
    state,
    invalidate() {
      if (!raf && active) raf = requestAnimationFrame(draw);
    },
    resize() {
      dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      scale = clamp(w / 900, 0.45, 1);
      W = Math.round(w * dpr);
      H = Math.round(h * dpr);
      canvas.width = W;
      canvas.height = H;
      api.invalidate();
    },
    setActive(v) {
      active = v;
      if (v) api.invalidate();
    },
    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
      active = false;
    },
  };
  api.resize();
  return api;
}
