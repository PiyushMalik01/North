import {
  SMOOTH_CELL, buildMips, clamp, hash2, lerp, pickMip, viewRect,
  type MosaicState, type Pt, type Rect,
} from './mosaicMath';

export interface MosaicOptions {
  mobile: boolean;
  reduced: boolean;
  state: MosaicState;
  /** Mobile floor: blocks are never finer than this (finer than SMOOTH_CELL is the painting). */
  minCell: number;
  lens?: { radius: number; cell: number } | null;
  /** Where the lens rests on touch screens, as image fractions. */
  lensRest?: Pt;
  /** Radial emerge on mount; star is the gold pixel colour that precedes it. */
  emerge?: { ms: number; star?: string } | null;
  /** Animated static laid over the cells (0..1). */
  grain?: number;
  /** Columns left of `at` (0..1 of the width) use `cell` instead of the state cell. */
  split?: { at: number; cell: number } | null;
}

export interface MosaicEngine {
  set(p: Partial<MosaicState>): void;
  resize(): void;
  setActive(v: boolean): void;
  destroy(): void;
}

const CACHE_MAX = 8;
const STAR_IN = 300;
const SPLIT_AT = 800;
const WAVE_AT = 1000;
const LAYERS = 3;

export function createMosaic(canvas: HTMLCanvasElement, img: HTMLImageElement, o: MosaicOptions): MosaicEngine {
  const ctx = canvas.getContext('2d');
  const noop: MosaicEngine = { set() {}, resize() {}, setActive() {}, destroy() {} };
  if (!ctx) return noop;
  const g0: CanvasRenderingContext2D = ctx;

  const mips = buildMips(img);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const st: MosaicState = { ...o.state };
  const dprCap = o.mobile ? 1.5 : 2;
  const coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const lensOn = !!o.lens && !o.reduced;
  const emerge = o.emerge && !o.reduced ? o.emerge : null;

  let dpr = 1;
  let Wd = 0;
  let Hd = 0;
  let raf = 0;
  let dirty = true;
  let active = true;
  let last = 0;
  let t0 = -1;
  let emerging = !!emerge;
  let inside = false;
  let lastDraw = 0;
  let maskData: ImageData | null = null;
  const grain = o.reduced ? 0 : (o.grain ?? 0);
  let grainAt = 0;
  let grainX = 0;
  let grainY = 0;
  let grainTile: HTMLCanvasElement | null = null;
  let grainCd = 0;
  const lens = { x: 0, y: 0, s: 0, tx: 0, ty: 0, ts: 0 };
  const cache = new Map<string, HTMLCanvasElement>();
  const patterns = new Map<number, CanvasPattern>();
  const scratch: HTMLCanvasElement[] = [];
  const layerCv: HTMLCanvasElement[] = [];
  const mask = document.createElement('canvas');

  const dev = (css: number) =>
    css <= SMOOTH_CELL ? 1 : Math.max(1, Math.round(Math.max(css, o.minCell) * dpr));
  const gapDev = () => Math.max(1, Math.round(dpr));

  function view() {
    return viewRect(iw, ih, Wd, Hd, st);
  }

  function sample(r: Rect, cols: number, rows: number, key?: string, slot = 0) {
    let c = key ? cache.get(key) : undefined;
    if (c) return c;
    if (key) {
      if (cache.size >= CACHE_MAX) {
        const oldest = cache.keys().next().value as string;
        c = cache.get(oldest);
        cache.delete(oldest);
      }
      c = c ?? document.createElement('canvas');
    } else {
      c = scratch[slot] ?? (scratch[slot] = document.createElement('canvas'));
    }
    if (c.width !== cols || c.height !== rows) {
      c.width = cols;
      c.height = rows;
    }
    const t = c.getContext('2d');
    if (!t) return c;
    t.imageSmoothingQuality = 'high';
    const m = pickMip(mips.length, r.w, cols);
    const k = 2 ** m;
    t.clearRect(0, 0, cols, rows);
    t.drawImage(mips[m], r.x / k, r.y / k, r.w / k, r.h / k, 0, 0, cols, rows);
    if (key) cache.set(key, c);
    return c;
  }

  function pattern(cd: number) {
    let p = patterns.get(cd);
    if (p) return p;
    const tile = document.createElement('canvas');
    tile.width = cd;
    tile.height = cd;
    const t = tile.getContext('2d');
    if (t) {
      t.fillStyle = '#000';
      t.fillRect(0, 0, cd, gapDev());
      t.fillRect(0, 0, gapDev(), cd);
    }
    p = g0.createPattern(tile, 'repeat') as CanvasPattern;
    patterns.set(cd, p);
    return p;
  }

  /** Paint one region of the picture at a cell size into g at (dx, dy); (cx0, cy0) is where the region sits on the main canvas. */
  function paintLayer(
    g: CanvasRenderingContext2D, dx: number, dy: number, cx0: number, cy0: number,
    w: number, h: number, css: number, key?: string, slot = 0,
  ) {
    const v = view();
    if (css <= SMOOTH_CELL) {
      const r = { x: v.x + cx0 / v.s, y: v.y + cy0 / v.s, w: w / v.s, h: h / v.s };
      const m = pickMip(mips.length, r.w, w);
      const k = 2 ** m;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(mips[m], r.x / k, r.y / k, r.w / k, r.h / k, dx, dy, w, h);
      return;
    }
    const cd = dev(css);
    const cols = Math.ceil(w / cd);
    const rows = Math.ceil(h / cd);
    const r = { x: v.x + cx0 / v.s, y: v.y + cy0 / v.s, w: (cols * cd) / v.s, h: (rows * cd) / v.s };
    const k = key ? `${key}|${cd}|${cols}x${rows}|${r.x.toFixed(1)}|${r.y.toFixed(1)}|${v.s.toFixed(4)}` : undefined;
    const tiny = sample(r, cols, rows, k, slot);
    g.imageSmoothingEnabled = false;
    g.drawImage(tiny, 0, 0, cols, rows, dx, dy, cols * cd, rows * cd);
    const a = clamp((cd / dpr - 1.5) / 2.5, 0, 1);
    if (cd < 3 || a < 0.05) return;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = a;
    g.translate(dx, dy);
    g.fillStyle = pattern(cd);
    g.fillRect(0, 0, cols * cd, rows * cd);
    g.restore();
  }

  function drawEmergeMask(t: number, cd: number) {
    const cols = Math.ceil(Wd / cd);
    const rows = Math.ceil(Hd / cd);
    const waveAt = emerge?.star ? WAVE_AT : 0;
    const p = clamp((t - waveAt) / (emerge?.ms ?? 1), 0, 1);
    const e = p * p * (3 - 2 * p);
    const ox = cols / 2;
    const oy = rows / 2;
    const soft = 7;
    const maxD = Math.hypot(Math.max(ox, cols - ox), Math.max(oy, rows - oy));
    const R = e * (maxD + soft + 6);
    if (mask.width !== cols || mask.height !== rows) {
      mask.width = cols;
      mask.height = rows;
    }
    const mc = mask.getContext('2d');
    if (!mc) return;
    const data = maskData && maskData.width === cols && maskData.height === rows
      ? maskData
      : (maskData = mc.createImageData(cols, rows));
    const px = new Uint32Array(data.data.buffer);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const d = Math.hypot(c + 0.5 - ox, r + 0.5 - oy);
        const a = clamp((R - d - hash2(c, r) * 6) / soft, 0, 1);
        px[r * cols + c] = (Math.round(a * 255) << 24) >>> 0;
      }
    }
    mc.putImageData(data, 0, 0);
    g0.globalCompositeOperation = 'destination-in';
    g0.imageSmoothingEnabled = false;
    g0.drawImage(mask, 0, 0, cols, rows, 0, 0, cols * cd, rows * cd);
    g0.globalCompositeOperation = 'source-over';
    emerging = t < waveAt + (emerge?.ms ?? 0);
  }

  function drawStar(t: number, cd: number) {
    if (!emerge?.star || t > WAVE_AT + 700) return;
    const cols = Math.ceil(Wd / cd);
    const rows = Math.ceil(Hd / cd);
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    const size = cd - gapDev();
    const fadeOut = t < WAVE_AT ? 1 : clamp(1 - (t - WAVE_AT) / 700, 0, 1);
    g0.fillStyle = emerge.star;
    g0.globalAlpha = clamp(t / STAR_IN, 0, 1) * fadeOut;
    g0.fillRect(cx * cd, cy * cd, size, size);
    if (t > SPLIT_AT) {
      const p = clamp((t - SPLIT_AT) / 700, 0, 1);
      const dist = (1 - (1 - p) ** 3) * 6 * cd;
      g0.globalAlpha = (1 - p) * 0.9;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        g0.fillRect(cx * cd + dx * dist, cy * cd + dy * dist, size, size);
      }
    }
    g0.globalAlpha = 1;
  }

  function drawLens(dt: number) {
    if (!o.lens) return;
    const v = view();
    const spot = coarse && o.lensRest
      ? {
          x: (o.lensRest.x * iw - v.x) * v.s + Math.sin(last / 1900) * Wd * 0.03,
          y: (o.lensRest.y * ih - v.y) * v.s + Math.cos(last / 2300) * Hd * 0.02,
        }
      : { x: lens.tx, y: lens.ty };
    const k = 1 - Math.exp(-dt * 11);
    lens.s += (lens.ts - lens.s) * k;
    if (lens.s < 0.004 && lens.ts === 0) { lens.s = 0; return; }
    lens.x += (spot.x - lens.x) * k;
    lens.y += (spot.y - lens.y) * k;
    const R = o.lens.radius * dpr;
    const base = Math.max(st.cell, o.minCell);
    for (let i = 1; i <= LAYERS; i++) {
      const css = Math.exp(lerp(Math.log(base), Math.log(Math.max(o.lens.cell, 1)), i / LAYERS));
      const rad = R * (1 - (i - 1) * 0.26);
      const cd = dev(css);
      const x0 = Math.floor((lens.x - rad) / cd) * cd;
      const y0 = Math.floor((lens.y - rad) / cd) * cd;
      const size = Math.ceil((rad * 2) / cd) * cd + cd;
      const cv = layerCv[i] ?? (layerCv[i] = document.createElement('canvas'));
      if (cv.width !== size) { cv.width = size; cv.height = size; }
      const lg = cv.getContext('2d');
      if (!lg) continue;
      lg.globalCompositeOperation = 'source-over';
      lg.clearRect(0, 0, size, size);
      paintLayer(lg, 0, 0, x0, y0, size, size, css, undefined, i);
      const grad = lg.createRadialGradient(lens.x - x0, lens.y - y0, rad * 0.5, lens.x - x0, lens.y - y0, rad);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lg.globalCompositeOperation = 'destination-in';
      lg.fillStyle = grad;
      lg.fillRect(0, 0, size, size);
      g0.globalAlpha = lens.s;
      g0.drawImage(cv, x0, y0);
    }
    g0.globalAlpha = 1;
  }

  function drawGrain(now: number) {
    if (!grain) return;
    const cd = dev(o.split ? o.split.cell : st.cell);
    if (!grainTile || grainCd !== cd) {
      grainCd = cd;
      grainTile = document.createElement('canvas');
      grainTile.width = grainTile.height = 24 * cd;
      const t = grainTile.getContext('2d');
      if (t) {
        for (let r = 0; r < 24; r++) {
          for (let c = 0; c < 24; c++) {
            const v = hash2(c * 3.1, r * 1.7) > 0.5 ? 255 : 0;
            t.fillStyle = `rgba(${v},${v},${v},${0.35 + hash2(r, c) * 0.65})`;
            t.fillRect(c * cd, r * cd, cd, cd);
          }
        }
      }
    }
    if (now - grainAt > 90) {
      grainAt = now;
      grainX = Math.floor(Math.random() * 24) * cd;
      grainY = Math.floor(Math.random() * 24) * cd;
    }
    g0.save();
    g0.globalCompositeOperation = 'source-atop';
    g0.globalAlpha = grain;
    g0.translate(-grainX, -grainY);
    g0.fillStyle = g0.createPattern(grainTile, 'repeat') as CanvasPattern;
    // With a split, only the coarse side is noisy.
    g0.fillRect(grainX, grainY, o.split ? Math.round(o.split.at * Wd) : Wd, Hd);
    g0.restore();
  }

  function draw(now: number, dt: number) {
    g0.setTransform(1, 0, 0, 1, 0, 0);
    g0.globalCompositeOperation = 'source-over';
    g0.globalAlpha = 1;
    g0.clearRect(0, 0, Wd, Hd);
    const t = t0 < 0 ? 0 : now - t0;
    const waiting = emerge?.star && t < WAVE_AT;
    if (!waiting) {
      if (o.split) {
        const sx = Math.round(o.split.at * Wd);
        g0.save();
        g0.beginPath();
        g0.rect(0, 0, sx, Hd);
        g0.clip();
        paintLayer(g0, 0, 0, 0, 0, Wd, Hd, o.split.cell, 'L');
        g0.restore();
        g0.save();
        g0.beginPath();
        g0.rect(sx, 0, Wd - sx, Hd);
        g0.clip();
        paintLayer(g0, 0, 0, 0, 0, Wd, Hd, st.cell, 'R');
        g0.restore();
      } else {
        paintLayer(g0, 0, 0, 0, 0, Wd, Hd, st.cell, 'B');
      }
    }
    const cd = dev(st.cell);
    if (emerge && emerging && !waiting) drawEmergeMask(t, cd);
    if (emerge) drawStar(t, cd);
    drawLens(dt);
    drawGrain(now);
  }

  function frame(now: number) {
    raf = 0;
    if (!active || document.hidden || !Wd) return;
    if (t0 < 0) t0 = now;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    lens.ts = lensOn && st.lens && !emerging && (coarse || inside) ? (coarse ? 0.92 : 1) : 0;
    const lensBusy = lensOn && (
      Math.abs(lens.s - lens.ts) > 0.004 ||
      (lens.ts > 0 && (coarse || Math.hypot(lens.x - lens.tx, lens.y - lens.ty) > 0.5))
    );
    const live = emerging || lensBusy || !!grain;
    const throttled = coarse && !emerging && now - lastDraw < 32;
    if (dirty || (live && !throttled)) {
      dirty = false;
      lastDraw = now;
      draw(now, dt);
    }
    if (live || dirty) schedule();
  }

  function schedule() {
    if (!raf && active && !document.hidden && Wd) raf = requestAnimationFrame(frame);
  }

  function invalidate() {
    dirty = true;
    schedule();
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    Wd = Math.round(w * dpr);
    Hd = Math.round(h * dpr);
    canvas.width = Wd;
    canvas.height = Hd;
    cache.clear();
    patterns.clear();
    grainTile = null;
    invalidate();
  }

  function onMove(e: PointerEvent) {
    if (e.pointerType === 'touch' || !lensOn) return;
    const r = canvas.getBoundingClientRect();
    inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    lens.tx = (e.clientX - r.left) * dpr;
    lens.ty = (e.clientY - r.top) * dpr;
    if (inside && lens.ts === 0 && lens.s < 0.01) { lens.x = lens.tx; lens.y = lens.ty; }
    schedule();
  }
  function onLeave(e: MouseEvent) {
    if (e.relatedTarget) return;
    inside = false;
    schedule();
  }
  const onVisible = () => { if (!document.hidden) invalidate(); };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('mouseout', onLeave);
  document.addEventListener('visibilitychange', onVisible);
  resize();

  return {
    set(p) {
      Object.assign(st, p);
      invalidate();
    },
    resize,
    setActive(v) {
      active = v;
      if (v) invalidate();
    },
    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
      active = false;
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseout', onLeave);
      document.removeEventListener('visibilitychange', onVisible);
      cache.clear();
    },
  };
}
