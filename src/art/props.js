// Village furniture. Anchor = the point touching the ground.
import { createSurface, outline, makeArt } from './painter.js';
import { PAL, BULBS } from './palette.js';
import { drawText, textWidth } from './font.js';

const done = (s, ax, ay, extra) => { outline(s.canvas); return makeArt(s, ax, ay, extra); };

export function makeLamp(rng, tall = 58) {
  const s = createSurface(28, tall + 12);
  const base = tall + 6;
  s.rect(10, base - 5, 9, 5, PAL.iron);
  s.rect(13, base - tall + 17, 3, tall - 20, PAL.iron);
  s.rect(13, base - tall + 17, 1, tall - 20, PAL.ironHi);
  s.rect(11, base - 18, 7, 2, PAL.ironHi);
  const top = base - tall;
  s.poly([[7, top + 8], [22, top + 8], [19, top + 21], [10, top + 21]], PAL.iron);
  s.poly([[9, top + 10], [20, top + 10], [18, top + 19], [11, top + 19]], PAL.warm);
  s.rect(12, top + 11, 4, 6, PAL.warmHi);
  s.rect(14, top + 10, 1, 10, PAL.warmDeep);
  s.poly([[5, top + 9], [14, top + 2], [24, top + 9]], PAL.iron);
  s.clumps(8, top + 7, 21, top + 7, 2.5, PAL.snowHi, rng);
  s.clumps(11, top + 3, 17, top + 3, 2.5, PAL.snowHi, rng);
  s.ellipse(14, base, 8, 2.5, PAL.snow);
  return done(s, 14, base, { lights: [{ x: 14, y: top + 14, r: 34, kind: 'lamp' }] });
}

// A fence between two points, as one sprite per post so people can pass behind.
export function makeFencePiece(dx, dy, rng, o = {}) {
  const { height = 17, lantern = false } = o;
  const pad = lantern ? 8 : 5;
  const w = Math.abs(Math.round(dx)) + pad * 2;
  const h = Math.abs(Math.round(dy)) + height + 18;
  const s = createSurface(w, h);
  const x0 = dx >= 0 ? pad : w - pad;
  const y0 = h - 5 - Math.max(0, dy);
  const x1 = x0 + dx;
  const y1 = y0 + dy;
  for (const lift of [height * 0.78, height * 0.4]) {
    s.line(x0, y0 - lift, x1, y1 - lift, PAL.wood, 3);
    s.line(x0, y0 - lift - 1, x1, y1 - lift - 1, PAL.snow);
  }
  s.rect(x0 - 2, y0 - height, 4, height, PAL.woodLight);
  s.rect(x0, y0 - height, 2, height, PAL.woodDark);
  s.clumps(x0 - 2, y0 - height - 1, x0 + 2, y0 - height - 1, 2.4, PAL.snowHi, rng);
  const extra = {};
  if (lantern) {
    s.rect(x0 - 3, y0 - height - 9, 6, 8, PAL.warm);
    s.rect(x0 - 2, y0 - height - 8, 3, 5, PAL.warmHi);
    s.rect(x0 - 4, y0 - height - 11, 8, 2, PAL.woodDeep);
    s.rect(x0 - 3, y0 - height - 13, 6, 2, PAL.snowHi);
    extra.lights = [{ x: x0, y: y0 - height - 5, r: 17, kind: 'lamp' }];
  }
  return done(s, x0, y0, extra);
}

// Overhead string of lights between two points high above the ground.
export function makeLightString(dx, dy, sag, rng) {
  const w = Math.abs(Math.round(dx)) + 8;
  const top = Math.min(0, dy);
  const h = Math.round(Math.abs(dy) + sag + 10);
  const s = createSurface(w, h);
  const x0 = dx >= 0 ? 4 : w - 4;
  const y0 = 4 - top;
  const bulbs = [];
  const lights = [];
  const count = Math.max(3, Math.round(Math.hypot(dx, dy) / 8));
  let last = null;
  for (let n = 0; n <= count; n++) {
    const t = n / count;
    const x = x0 + dx * t;
    const y = y0 + dy * t + Math.sin(t * Math.PI) * sag;
    if (last) s.line(last[0], last[1], x, y, '#5a3a4e');
    last = [x, y];
    const color = BULBS[(n % 4 === 3) ? 2 : (n % 2)];
    s.rect(x - 1, y + 1, 3, 3, PAL.warm);
    s.rect(x, y + 2, 1, 1, PAL.warmHi);
    bulbs.push({ x: Math.round(x - 1), y: Math.round(y + 1), color, size: 3 });
    if (n % 2 === 0) lights.push({ x, y: y + 2, r: 9, kind: 'bulb' });
  }
  return makeArt(s, x0, y0, { bulbs, lights });
}

export function makePole(height, rng) {
  const s = createSurface(12, height + 8);
  const base = height + 4;
  s.rect(5, base - height, 3, height, PAL.woodDark);
  s.rect(5, base - height, 1, height, PAL.woodLight);
  s.rect(3, base - height - 3, 7, 5, PAL.warm);
  s.rect(4, base - height - 2, 3, 3, PAL.warmHi);
  s.ellipse(6, base, 5, 2, PAL.snow);
  return done(s, 6, base, { lights: [{ x: 6, y: base - height, r: 16, kind: 'lamp' }] });
}

export function makeGift(size, color, ribbon) {
  const w = size + 8;
  const h = size + 12;
  const s = createSurface(w, h);
  const x = 4;
  const y = h - size - 3;
  s.rect(x, y, size, size, color);
  s.rect(x + size * 0.68, y, size * 0.32, size, 'rgba(40,10,50,0.3)');
  s.rect(x - 1, y, size + 2, Math.max(3, size * 0.26), color);
  s.rect(x - 1, y, size + 2, 1, 'rgba(255,255,255,0.55)');
  s.rect(x + size / 2 - 2, y, 3, size, ribbon);
  s.rect(x, y + size * 0.58, size, 2, ribbon);
  s.ellipse(x + size / 2 - 4, y - 2, 3.5, 2.5, ribbon);
  s.ellipse(x + size / 2 + 3, y - 2, 3.5, 2.5, ribbon);
  s.rect(x + size / 2 - 2, y - 3, 3, 3, PAL.warmHi);
  return done(s, w / 2, h - 3);
}

export function makeSnowman(rng) {
  const s = createSurface(66, 90);
  const cx = 31;
  const ball = (y, rx, ry) => {
    s.ellipse(cx, y, rx, ry, PAL.snowShade);
    s.ellipse(cx - 2, y - 2, rx - 2, ry - 2, '#e9e0fb');
    s.ellipse(cx - 6, y - 5, rx * 0.5, ry * 0.45, PAL.white);
  };
  s.line(cx - 16, 52, 6, 42, PAL.woodDeep, 2);
  s.line(9, 44, 8, 37, PAL.woodDeep, 2);
  s.line(cx + 16, 52, 58, 43, PAL.woodDeep, 2);
  s.line(54, 45, 57, 38, PAL.woodDeep, 2);
  ball(67, 22, 18);
  ball(47, 17, 14);
  ball(28, 14, 13);
  // Scarf
  s.ellipse(cx, 39, 14, 4, PAL.red);
  s.rect(cx - 12, 36, 24, 2, PAL.redHi);
  s.poly([[cx + 5, 40], [cx + 13, 40], [cx + 15, 59], [cx + 7, 60]], PAL.red);
  s.rect(cx + 7, 52, 8, 2, PAL.redDark);
  // Face
  for (const x of [cx - 7, cx + 3]) { s.rect(x, 23, 3, 4, PAL.outline); s.px(x, 23, PAL.white); }
  s.poly([[cx - 2, 28], [cx - 15, 31], [cx - 2, 33]], PAL.warmLow);
  for (const [dx, dy] of [[-6, 34], [-3, 35], [0, 36], [3, 35], [6, 34]]) s.rect(cx + dx, dy, 2, 1, PAL.outline);
  for (const y of [47, 54, 64]) s.rect(cx - 3, y, 3, 3, PAL.outline);
  // Top hat
  s.ellipse(cx, 17, 17, 3.5, PAL.iron);
  s.rect(cx - 11, 2, 22, 15, PAL.iron);
  s.rect(cx - 9, 3, 5, 13, PAL.ironHi);
  s.rect(cx - 11, 11, 22, 4, PAL.red);
  s.rect(cx + 6, 10, 4, 5, PAL.gold);
  s.clumps(cx - 9, 2, cx + 9, 2, 2.5, PAL.snowHi, rng);
  s.clumps(11, 82, 52, 82, 4, PAL.snowHi, rng);
  return done(s, cx, 83);
}

export function makeMemoryBoard(rng) {
  const W = 128;
  const H = 82;
  const slope = 0.17;
  const s = createSurface(W + 24, H + W * slope + 58);
  const x0 = 12;
  const y0 = 30;
  const P = (u, v) => [x0 + u, y0 + u * slope + v];
  const quad = (u, v, w, h, c) => s.poly([P(u, v), P(u + w, v), P(u + w, v + h), P(u, v + h)], c);
  const lights = [];
  const bulbs = [];

  for (const u of [2, W - 10]) quad(u, 0, 8, H + 20, PAL.woodDark);
  quad(4, 6, W - 8, H, PAL.woodDeep);
  quad(7, 9, W - 14, H - 6, PAL.wood);
  for (let v = 15; v < H; v += 8) quad(7, v, W - 14, 1, PAL.woodDark);

  // Eight pinned photographs
  const hair = ['#5a2f2a', '#c98b4a', '#2c2547', '#8a4a34', '#e0b66a', '#43284a'];
  const coats = [PAL.red, PAL.blue, PAL.green, PAL.pink, PAL.gold, PAL.purple];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const n = row * 4 + col;
      const u = 13 + col * 27;
      const v = 23 + row * 29 + ((col % 2) ? 1 : 0);
      quad(u, v, 22, 26, '#f6efe4');
      quad(u + 2, v + 2, 18, 18, ['#5568b8', '#7d5aa8', '#4f7f9c', '#a86a7c'][n % 4]);
      const c = P(u + 11, v + 11);
      s.ellipse(c[0], c[1] + 7, 6, 4, coats[(n * 5) % coats.length]);
      s.ellipse(c[0], c[1], 6, 6, hair[(n * 7) % hair.length]);
      s.ellipse(c[0], c[1] + 2, 4, 4, '#ffd9bd');
      s.px(c[0] - 2, c[1] + 1, PAL.outline);
      s.px(c[0] + 2, c[1] + 1, PAL.outline);
      const pin = P(u + 11, v + 1);
      s.rect(pin[0] - 1, pin[1] - 1, 3, 3, PAL.redHi);
    }
  }

  // Name plate
  const label = 'Memory Board';
  const tw = textWidth(label);
  const lu = Math.round((W - tw) / 2);
  quad(lu - 7, -9, tw + 14, 18, PAL.woodDeep);
  quad(lu - 5, -7, tw + 10, 14, PAL.gold);
  quad(lu - 3, -5, tw + 6, 10, PAL.woodDark);
  const t = P(lu, -3);
  drawText(s, label, t[0], t[1], PAL.warmHi, 1, slope);

  // Roof beam, garland, bow and lights
  quad(-2, -12, W + 4, 4, PAL.woodLight);
  const a = P(-2, -13);
  const b = P(W + 2, -13);
  s.clumps(a[0], a[1], b[0], b[1], 3.4, PAL.snowHi, rng);
  const leaf = (x, y) => {
    s.ellipse(x, y, 4, 3, PAL.leaf);
    s.ellipse(x - 1, y - 1, 2, 2, PAL.leafHi);
    if (rng() < 0.3) s.rect(x + 1, y, 2, 2, PAL.redHi);
  };
  for (let v = -6; v < H + 12; v += 5) { const p = P(W - 4 + Math.sin(v / 6) * 2, v); leaf(p[0], p[1]); }
  for (let v = -6; v < 30; v += 5) { const p = P(4 + Math.sin(v / 5) * 2, v); leaf(p[0], p[1]); }
  const knot = P(5, -6);
  s.poly([[knot[0] - 10, knot[1] - 6], [knot[0], knot[1]], [knot[0] - 9, knot[1] + 4]], PAL.red);
  s.poly([[knot[0] + 10, knot[1] - 5], [knot[0], knot[1]], [knot[0] + 9, knot[1] + 5]], PAL.redDark);
  s.rect(knot[0] - 2, knot[1] - 2, 5, 5, PAL.redHi);
  for (let u = 4, n = 0; u <= W - 4; u += 10, n++) {
    const p = P(u, 12 + (n % 2));
    s.rect(p[0], p[1], 2, 2, BULBS[n % BULBS.length]);
    bulbs.push({ x: Math.round(p[0]), y: Math.round(p[1]), color: BULBS[n % BULBS.length], size: 2 });
  }
  const glowAt = P(W / 2, 34);
  lights.push({ x: glowAt[0], y: glowAt[1], r: 62, kind: 'shop' });
  const left = P(6, H + 20);
  const right = P(W - 6, H + 20);
  s.clumps(left[0] - 6, left[1], left[0] + 8, left[1], 4, PAL.snowHi, rng);
  s.clumps(right[0] - 8, right[1], right[0] + 6, right[1], 4, PAL.snowHi, rng);
  return done(s, x0 + W / 2, Math.round(y0 + (W / 2) * slope + H + 20), { lights, bulbs });
}

// Wooden bench. `slope` tilts it to follow the isometric ground.
export function makeBench(rng, length = 36, slope = 0, gift = false) {
  const rise = Math.round(length * Math.abs(slope));
  const s = createSurface(length + 10, 30 + rise);
  const y = 12 + (slope < 0 ? rise : 0);
  const quad = (lift, h, c, inset = 0) => s.poly([[5 + inset, y + lift + inset * slope], [5 + length - inset, y + lift + (length - inset) * slope],
    [5 + length - inset, y + lift + h + (length - inset) * slope], [5 + inset, y + lift + h + inset * slope]], c);
  for (const u of [3, length - 6]) s.rect(5 + u, y + u * slope, 3, 15, PAL.woodDeep);
  quad(-7, 4, PAL.wood);
  quad(-8, 2, PAL.snowHi);
  quad(0, 2, PAL.woodDark);
  quad(5, 4, PAL.woodLight);
  quad(9, 2, PAL.woodDark);
  quad(4, 2, PAL.snow, 3);
  if (gift) {
    s.rect(12, y - 2 + 7 * slope, 8, 7, PAL.red);
    s.rect(15, y - 2 + 7 * slope, 2, 7, PAL.gold);
  }
  return done(s, 5 + length / 2, y + 15 + (length / 2) * slope);
}

export function makeBush(rng, r = 9) {
  const s = createSurface(r * 3, r * 3);
  const cx = r * 1.5;
  const base = r * 2.4;
  s.ellipse(cx, base - r * 0.7, r, r * 0.85, PAL.pine);
  s.ellipse(cx - 2, base - r, r * 0.7, r * 0.5, PAL.pineHi);
  s.ellipse(cx - 1, base - r * 1.35, r * 0.75, r * 0.34, PAL.snowHi);
  for (let n = 0; n < r / 2; n++) s.rect(cx - r * 0.7 + rng() * r * 1.4, base - r + rng() * r * 0.6, 2, 2, n % 2 ? PAL.redHi : PAL.gold);
  s.clumps(cx - r * 0.8, base, cx + r * 0.8, base, 3, PAL.snow, rng);
  return done(s, cx, base);
}
