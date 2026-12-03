// Hard-edged drawing primitives. Canvas paths anti-alias, so we fill by rows.
export function createSurface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Optional colour filter applied to everything painted while it is set.
  const surface = { canvas, ctx, grade: null };
  const paint = (c) => { ctx.fillStyle = surface.grade ? surface.grade(c) : c; };

  const rect = (x, y, rw, rh, c) => {
    paint(c);
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh));
  };
  const px = (x, y, c) => rect(x, y, 1, 1, c);

  const poly = (pts, c) => {
    paint(c);
    let min = Infinity;
    let max = -Infinity;
    for (const p of pts) { min = Math.min(min, p[1]); max = Math.max(max, p[1]); }
    for (let y = Math.floor(min); y < Math.ceil(max); y++) {
      const mid = y + 0.5;
      const xs = [];
      for (let n = 0; n < pts.length; n++) {
        const a = pts[n];
        const b = pts[(n + 1) % pts.length];
        if ((a[1] <= mid && b[1] > mid) || (b[1] <= mid && a[1] > mid)) {
          xs.push(a[0] + (mid - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let n = 0; n + 1 < xs.length; n += 2) {
        const x0 = Math.round(xs[n]);
        const x1 = Math.round(xs[n + 1]);
        if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1);
      }
    }
  };

  const line = (x0, y0, x1, y1, c, thick = 1) => {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let s = 0; s <= steps; s++) {
      rect(x0 + (x1 - x0) * s / steps, y0 + (y1 - y0) * s / steps, 1, thick, c);
    }
  };

  const ellipse = (cx, cy, rx, ry, c) => {
    for (let y = -Math.floor(ry); y <= Math.floor(ry); y++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      rect(cx - half, cy + y, half * 2, 1, c);
    }
  };

  // A row of overlapping lumps: snow caps, eaves, banks and garlands.
  const clumps = (x0, y0, x1, y1, r, c, rng, flat = 0.62) => {
    const length = Math.hypot(x1 - x0, y1 - y0);
    const count = Math.max(1, Math.round(length / (r * 1.1)));
    for (let n = 0; n <= count; n++) {
      const t = n / count;
      const size = r * (0.75 + rng() * 0.5);
      ellipse(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + rng() * 1.5),
        Math.round(size), Math.max(1, Math.round(size * flat)), c);
    }
  };

  return Object.assign(surface, { rect, px, poly, line, ellipse, clumps });
}

// One-pixel dark rim around a sprite. This is what makes shapes read as
// deliberate pixel art against busy backgrounds.
export function outline(canvas, color = [36, 22, 57], alpha = 235) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  const solid = new Uint8Array(w * h);
  for (let n = 0; n < solid.length; n++) solid[n] = d[n * 4 + 3] > 140 ? 1 : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = y * w + x;
      if (solid[n]) continue;
      if ((x > 0 && solid[n - 1]) || (x < w - 1 && solid[n + 1])
        || (y > 0 && solid[n - w]) || (y < h - 1 && solid[n + w])) {
        d[n * 4] = color[0]; d[n * 4 + 1] = color[1]; d[n * 4 + 2] = color[2];
        d[n * 4 + 3] = alpha;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

// Every sprite generator returns this shape. (ax, ay) is the ground contact point.
export const makeArt = (s, ax, ay, extra = {}) =>
  Object.assign({ image: s.canvas, ax, ay, lights: [], bulbs: [], smoke: [] }, extra);

// Small seeded random generator: the village looks identical on every load.
export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
