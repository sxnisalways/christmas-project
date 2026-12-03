// Storybook 3/4-view buildings, authored in art pixels.
// Anchor = bottom centre of the front wall.
import { createSurface, outline, makeArt } from './painter.js';
import { PAL, BULBS } from './palette.js';
import { drawText, textWidth } from './font.js';

// Collects light sources while a building is painted.
function kit(w, h, rng) {
  const s = createSurface(w, h);
  const lights = [];
  const bulbs = [];
  const smoke = [];

  const glow = (x, y, r, kind = 'window') => lights.push({ x, y, r, kind });

  const bulb = (x, y, n = 0, size = 2) => {
    const color = BULBS[n % BULBS.length];
    s.rect(x - 2, y, 1, 1, PAL.goldDark);
    s.rect(x, y, size, size, color);
    bulbs.push({ x: Math.round(x), y: Math.round(y), color, size });
  };

  // String of lights hanging between two points.
  const string = (x0, y0, x1, y1, sag = 3, gap = 6) => {
    const count = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap));
    let last = null;
    for (let n = 0; n <= count; n++) {
      const t = n / count;
      const p = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag];
      if (last) s.line(last[0], last[1], p[0], p[1], PAL.woodDeep);
      last = p;
      bulb(p[0], p[1] + 1, n);
    }
  };

  const window_ = (x, y, ww, wh, arch = false) => {
    if (arch) s.ellipse(x + ww / 2, y, ww / 2 + 2, ww / 2 + 2, PAL.woodDeep);
    s.rect(x - 2, y - (arch ? 0 : 2), ww + 4, wh + (arch ? 2 : 4), PAL.woodDeep);
    if (arch) s.ellipse(x + ww / 2, y, ww / 2, ww / 2, PAL.warmHi);
    s.rect(x, y, ww, wh, PAL.warm);
    s.rect(x, y, ww, Math.ceil(wh * 0.42), PAL.warmHi);
    s.rect(x, y + wh - 3, ww, 3, PAL.warmLow);
    s.rect(x + Math.floor(ww / 2), y - (arch ? ww / 2 : 0), 1, wh + (arch ? ww / 2 : 0), PAL.warmDeep);
    s.rect(x, y + Math.floor(wh / 2), ww, 1, PAL.warmDeep);
    s.rect(x - 3, y + wh + 1, ww + 6, 2, PAL.woodLight);
    s.clumps(x - 2, y + wh + 1, x + ww + 2, y + wh + 1, 2.2, PAL.snowHi, rng);
    glow(x + ww / 2, y + wh / 2, Math.round(ww + 9));
  };

  const wreath = (x, y, r = 5) => {
    s.ellipse(x, y, r, r, PAL.leaf);
    s.ellipse(x - 1, y - 1, r - 1, r - 1, PAL.leafMid);
    s.ellipse(x, y, r - 3, r - 3, PAL.woodDeep);
    for (let n = 0; n < 6; n++) s.px(x + Math.cos(n) * (r - 1), y + Math.sin(n) * (r - 1), PAL.redHi);
    s.rect(x - 2, y + r - 2, 5, 2, PAL.red);
    s.rect(x - 2, y + r, 1, 3, PAL.red);
    s.rect(x + 2, y + r, 1, 3, PAL.red);
  };

  // Plank or plaster wall filling a polygon; courses follow the top edge slope.
  const wall = (pts, base, seam, slope = 0) => {
    s.poly(pts, base);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    s.ctx.save();
    s.ctx.beginPath();
    pts.forEach((p, n) => (n ? s.ctx.lineTo(p[0], p[1]) : s.ctx.moveTo(p[0], p[1])));
    s.ctx.clip();
    for (let y = Math.min(...ys) - 40; y < Math.max(...ys) + 40; y += 5) {
      s.line(x0, y, x1, y + (x1 - x0) * slope, seam);
    }
    for (let n = 0; n < (x1 - x0) * (Math.max(...ys) - Math.min(...ys)) / 90; n++) {
      s.rect(x0 + rng() * (x1 - x0), Math.min(...ys) + rng() * (Math.max(...ys) - Math.min(...ys)), 3, 1,
        rng() < 0.5 ? seam : PAL.woodDark);
    }
    s.ctx.restore();
  };

  // A snow-covered roof slope with texture, a thick lumpy lower lip and icicles.
  const snowRoof = (pts, eaveA, eaveB, trim = PAL.woodDark) => {
    s.poly(pts.map((p) => [p[0], p[1] + 4]), trim);
    s.poly(pts, PAL.snow);
    s.ctx.save();
    s.ctx.beginPath();
    pts.forEach((p, n) => (n ? s.ctx.lineTo(p[0], p[1]) : s.ctx.moveTo(p[0], p[1])));
    s.ctx.clip();
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const bx = Math.min(...xs);
    const by = Math.min(...ys);
    const bw = Math.max(...xs) - bx;
    const bh = Math.max(...ys) - by;
    for (let n = 0; n < bw * bh / 120; n++) {
      const x = bx + rng() * bw;
      const y = by + rng() * bh;
      const low = (y - by) / bh;
      s.ellipse(x, y, 3 + rng() * 6, 1 + rng() * 2,
        low > 0.55 ? (rng() < 0.7 ? PAL.snowMid : PAL.snow) : (rng() < 0.7 ? PAL.snowHi : PAL.snowMid));
    }
    // Shingle rows peeking through
    for (let n = 0; n < bw * bh / 260; n++) {
      s.rect(bx + rng() * bw, by + bh * (0.35 + rng() * 0.6), 4 + rng() * 4, 1, PAL.snowShade);
    }
    s.ctx.restore();
    s.clumps(eaveA[0], eaveA[1] + 1, eaveB[0], eaveB[1] + 1, 3.6, PAL.snowMid, rng);
    s.clumps(eaveA[0], eaveA[1] - 1, eaveB[0], eaveB[1] - 1, 3.2, PAL.snowHi, rng);
    const span = Math.abs(eaveB[0] - eaveA[0]);
    for (let d = 4; d < span - 2; d += 5) {
      if (rng() < 0.45) continue;
      const t = d / span;
      s.rect(eaveA[0] + (eaveB[0] - eaveA[0]) * t, eaveA[1] + (eaveB[1] - eaveA[1]) * t + 3,
        1, 2 + rng() * 4, PAL.foam);
    }
  };

  const chimney = (x, y, ch = 20) => {
    s.rect(x - 7, y - ch, 14, ch, PAL.stone);
    s.rect(x + 2, y - ch, 5, ch, PAL.stoneDark);
    for (let row = y - ch + 3; row < y; row += 5) s.rect(x - 7, row, 14, 1, PAL.stoneDark);
    s.rect(x - 9, y - ch - 3, 18, 4, PAL.stoneDark);
    s.clumps(x - 7, y - ch - 4, x + 7, y - ch - 4, 3.5, PAL.snowHi, rng);
    s.clumps(x - 8, y, x + 8, y, 3, PAL.snow, rng);
    smoke.push({ x, y: y - ch - 8 });
  };

  const shrub = (x, y, r = 5) => {
    s.ellipse(x, y, r, r * 0.9, PAL.pine);
    s.ellipse(x - 1, y - 2, r - 2, r * 0.5, PAL.pineHi);
    s.ellipse(x - 1, y - r + 2, r - 2, 2, PAL.snowHi);
    s.px(x + 2, y, PAL.redHi);
    s.px(x - 2, y + 1, PAL.gold);
  };

  const finish = (ax, ay) => {
    outline(s.canvas);
    return makeArt(s, ax, ay, { lights, bulbs, smoke });
  };

  return { s, lights, bulbs, smoke, glow, bulb, string, window: window_, wreath, wall,
    snowRoof, chimney, shrub, finish };
}

const WALLS = {
  timber: [PAL.wood, PAL.woodDark, '#6d382f'],
  cocoa: ['#7d4a46', '#5a2f39', '#4b2833'],
  cream: [PAL.plaster, PAL.plasterShade, '#c0a79f'],
  slate: ['#6c6394', '#4a436f', '#5a527f'],
  rose: ['#9a5560', '#703a4c', '#833f4e'],
};

// Gable-fronted cottage with a side wall running back to one side.
export function makeCottage(rng, o = {}) {
  const { w = 62, wall = 36, rise = 30, side = 34, dir = 1, tone = 'timber', lights = true,
    porch = true, chimneyOn = true } = o;
  const depthRise = side * 0.42;
  const pad = 16;
  const W = w + side + pad * 2;
  const H = wall + rise + depthRise + 36;
  const k = kit(W, H, rng);
  const { s } = k;
  const base = H - 10;
  // `dir` 1: side wall recedes to the right; -1: to the left.
  const x0 = dir === 1 ? pad : pad + side;
  const x1 = x0 + w;
  const mid = x0 + w / 2;
  const sx = dir === 1 ? x1 : x0;           // front corner shared with the side wall
  const bx = sx + side * dir;               // back corner
  const eave = base - wall;
  const apex = eave - rise;
  const [main, shade, seam] = WALLS[tone];

  // Side wall
  k.wall([[sx, base], [bx, base - depthRise], [bx, eave - depthRise], [sx, eave]], shade, PAL.woodDeep,
    -0.42 * dir);
  // Front gable wall
  k.wall([[x0, base], [x1, base], [x1, eave], [mid, apex], [x0, eave]], main, seam);
  // Corner posts and footing
  for (const px of [x0, x1 - 3]) s.rect(px, eave, 3, wall, PAL.woodDeep);
  s.rect(bx - 1, eave - depthRise, 2, wall, PAL.woodDeep);
  s.rect(x0, base - 5, w, 5, PAL.stoneDark);
  for (let x = x0 + 1; x < x1 - 4; x += 7) s.rect(x, base - 4, 5, 3, PAL.stone);

  // Side windows follow the receding wall
  for (const t of side > 28 ? [0.28, 0.68] : [0.45]) {
    const wx = sx + side * dir * t - 5;
    k.window(wx, base - depthRise * t - wall * 0.66, 9, 13);
  }

  // Far-side roof slope, then the visible one
  const back = [mid + side * dir, apex - depthRise];
  const farX = dir === 1 ? x0 - 7 : x1 + 7;
  s.poly([[mid, apex - 3], back, [farX + side * dir * 0.5, eave - depthRise * 0.6], [farX, eave + 4]],
    PAL.snowShade);
  const lipX = sx + 7 * dir;
  k.snowRoof([[mid, apex - 5], [back[0], back[1] - 4], [bx + 7 * dir, eave - depthRise + 3], [lipX, eave + 5]],
    [lipX, eave + 5], [bx + 7 * dir, eave - depthRise + 3]);

  // Front gable trim under snow
  for (const [ex, ey] of [[x0 - 6, eave + 4], [x1 + 6, eave + 4]]) {
    s.line(mid, apex - 2, ex, ey, PAL.woodDeep, 6);
    s.clumps(mid, apex - 5, ex, ey - 2, 3.4, PAL.snowHi, rng);
  }

  // Door
  const doorW = Math.max(14, Math.round(w * 0.24));
  const doorX = Math.round(mid - doorW / 2);
  s.rect(doorX - 2, base - 24, doorW + 4, 24, PAL.woodDeep);
  s.ellipse(mid, base - 23, doorW / 2 + 2, 5, PAL.woodDeep);
  s.rect(doorX, base - 22, doorW, 22, PAL.woodLight);
  s.ellipse(mid, base - 22, doorW / 2, 4, PAL.woodLight);
  s.rect(mid, base - 24, 1, 24, PAL.woodDark);
  s.px(mid + 3, base - 11, PAL.gold);
  k.wreath(mid, base - 17, 4);
  if (w >= 52) {
    k.window(x0 + 7, base - 25, 10, 14);
    k.window(x1 - 17, base - 25, 10, 14);
  }
  k.window(mid - 6, apex + rise * 0.52, 12, 12, true);

  if (porch) {
    k.snowRoof([[doorX - 5, base - 29], [mid, base - 37], [doorX + doorW + 5, base - 29]],
      [doorX - 5, base - 29], [doorX + doorW + 5, base - 29]);
    k.glow(mid, base - 6, 20, 'lamp');
  }
  if (chimneyOn) k.chimney(Math.round(mid + side * dir * 0.62), Math.round(apex + rise * 0.28 - depthRise * 0.62 + 8), 18);
  if (lights) {
    k.string(x0 - 4, eave + 7, mid, apex + 4, 2, 7);
    k.string(mid, apex + 4, x1 + 4, eave + 7, 2, 7);
    k.string(lipX, eave + 10, bx + 5 * dir, eave - depthRise + 8, 3, 7);
  }
  s.clumps(x0 - 2, base, x1 + 2, base, 3.5, PAL.snow, rng);
  k.shrub(x0 + 2, base - 3);
  k.shrub(x1 - 2, base - 3);
  return k.finish(Math.round(mid), base);
}

export function makeBakery(rng) {
  const k = kit(176, 176, rng);
  const { s } = k;
  const base = 164;

  // Left gable end and the long shop front
  k.wall([[14, base - 14], [56, base], [56, base - 72], [34, base - 104], [14, base - 80]],
    '#6a372f', PAL.woodDeep, 0.3);
  k.wall([[56, base], [158, base], [158, base - 74], [56, base - 74]], PAL.wood, '#6d382f');
  for (const x of [56, 102, 155]) s.rect(x, base - 74, 3, 74, PAL.woodDeep);
  s.rect(56, base - 5, 102, 5, PAL.stoneDark);
  k.window(26, base - 66, 15, 19);
  k.wreath(34, base - 80, 5);
  k.window(26, base - 36, 13, 15);

  // Main roof with two dormers
  k.snowRoof([[34, base - 112], [138, base - 118], [168, base - 70], [52, base - 68]],
    [52, base - 68], [168, base - 70]);
  s.line(34, base - 108, 8, base - 76, PAL.woodDeep, 6);
  s.clumps(34, base - 112, 8, base - 80, 4, PAL.snowHi, rng);
  s.line(35, base - 108, 56, base - 70, PAL.woodDeep, 5);
  s.clumps(35, base - 111, 56, base - 73, 3.5, PAL.snowHi, rng);

  k.chimney(52, base - 100, 30);
  for (const x of [80, 122]) {
    k.wall([[x - 13, base - 78], [x + 13, base - 78], [x + 13, base - 96], [x, base - 108], [x - 13, base - 96]],
      '#7d4234', PAL.woodDeep);
    k.window(x - 7, base - 94, 14, 13);
    for (const dx of [-17, 17]) {
      s.line(x, base - 110, x + dx, base - 94, PAL.woodDeep, 4);
      s.clumps(x, base - 113, x + dx, base - 96, 3.2, PAL.snowHi, rng);
    }
  }

  // Shop window full of bread and cakes, and the door
  s.rect(62, base - 40, 56, 36, PAL.woodDeep);
  s.rect(64, base - 38, 52, 30, PAL.warm);
  s.rect(64, base - 38, 52, 12, PAL.warmHi);
  for (let row = 0; row < 2; row++) {
    s.rect(64, base - 24 + row * 11, 52, 2, PAL.warmDeep);
    for (let x = 68; x < 114; x += 8) {
      s.ellipse(x + 1, base - 27 + row * 11, 3, 2.5, [PAL.warmDeep, '#d9923f', '#c76a4a'][(x + row) % 3]);
      s.px(x, base - 29 + row * 11, PAL.warmHi);
    }
  }
  for (const x of [64, 81, 98, 115]) s.rect(x, base - 38, 2, 31, PAL.woodDark);
  s.rect(124, base - 40, 26, 40, PAL.woodDeep);
  s.rect(126, base - 38, 22, 38, PAL.woodLight);
  s.rect(130, base - 34, 14, 15, PAL.warm);
  s.rect(136, base - 34, 2, 15, PAL.woodDark);
  k.wreath(137, base - 14, 5);
  k.glow(90, base - 22, 38, 'shop');
  k.glow(137, base - 26, 18);

  // Red and white striped awning
  const stripes = 10;
  for (let n = 0; n < stripes; n++) {
    const c = n % 2 ? PAL.snowHi : PAL.red;
    const top = 66 + n * 8.6;
    const low = 58 + n * 10.6;
    s.poly([[top, base - 58], [top + 8.6, base - 58], [low + 10.6, base - 40], [low, base - 40]], c);
    s.ellipse(low + 5.3, base - 40, 5, 4, c);
    s.poly([[top, base - 58], [top + 8.6, base - 58], [top + 8.6, base - 55], [top, base - 55]],
      n % 2 ? PAL.snow : PAL.redDark);
  }
  s.clumps(68, base - 59, 150, base - 59, 3, PAL.snowHi, rng);

  // Sign
  const label = 'Bakery';
  const tw = textWidth(label, 2);
  const sx = 107 - Math.round(tw / 2);
  s.rect(sx - 6, base - 82, tw + 12, 22, PAL.woodDeep);
  s.rect(sx - 4, base - 80, tw + 8, 18, PAL.gold);
  s.rect(sx - 2, base - 78, tw + 4, 14, '#b4562c');
  drawText(s, label, sx + 1, base - 77, PAL.woodDeep, 2);
  drawText(s, label, sx, base - 78, PAL.warmHi, 2);
  s.clumps(sx - 2, base - 83, sx + tw + 2, base - 83, 2.6, PAL.snowHi, rng);
  k.glow(107, base - 71, 30, 'lamp');

  k.string(56, base - 62, 160, base - 63, 3, 7);
  k.string(8, base - 73, 52, base - 62, 3, 7);
  for (const x of [58, 121, 157]) k.shrub(x, base - 4, 6);
  s.clumps(14, base - 13, 56, base + 1, 3.4, PAL.snow, rng);
  s.clumps(60, base + 1, 120, base + 1, 3, PAL.snow, rng);
  return k.finish(106, base);
}

export function makeChurch(rng) {
  const k = kit(150, 186, rng);
  const { s } = k;
  const base = 174;
  const mid = 62;

  // Side wing receding to the right
  k.wall([[92, base], [134, base - 18], [134, base - 52], [92, base - 40]], '#9d8498', '#8a7089', -0.42);
  k.window(103, base - 34, 8, 13, true);
  k.window(120, base - 41, 8, 13, true);
  k.snowRoof([[62, base - 98], [104, base - 112], [143, base - 49], [97, base - 34]],
    [97, base - 34], [143, base - 49]);

  // Front facade
  k.wall([[27, base], [97, base], [97, base - 52], [mid, base - 96], [27, base - 52]], PAL.plaster, '#c3a9a4');
  for (const x of [27, 93]) s.rect(x, base - 52, 4, 52, PAL.plasterShade);
  for (const [ex, ey] of [[18, base - 44], [106, base - 44]]) {
    s.line(mid, base - 96, ex, ey, PAL.woodDark, 7);
    s.clumps(mid, base - 101, ex, ey - 3, 4.2, PAL.snowHi, rng);
  }

  // Bell tower and spire
  k.wall([[mid - 15, base - 84], [mid + 15, base - 84], [mid + 15, base - 126], [mid - 15, base - 126]],
    PAL.plaster, '#c3a9a4');
  s.rect(mid + 8, base - 126, 7, 42, PAL.plasterShade);
  k.window(mid - 5, base - 114, 10, 14, true);
  k.snowRoof([[mid - 20, base - 124], [mid, base - 162], [mid + 20, base - 124]],
    [mid - 20, base - 124], [mid + 20, base - 124], PAL.woodDark);
  s.rect(mid - 1, base - 173, 3, 13, PAL.warmHi);
  s.rect(mid - 4, base - 170, 9, 3, PAL.warmHi);
  k.glow(mid, base - 168, 13, 'lamp');
  k.snowRoof([[mid - 22, base - 80], [mid - 14, base - 88], [mid + 14, base - 88], [mid + 22, base - 80]],
    [mid - 22, base - 80], [mid + 22, base - 80]);

  // Arched door, windows and wreath
  s.ellipse(mid, base - 27, 15, 14, PAL.woodDeep);
  s.rect(mid - 15, base - 27, 30, 27, PAL.woodDeep);
  s.ellipse(mid, base - 26, 12, 11, PAL.warm);
  s.rect(mid - 12, base - 26, 24, 26, PAL.warmLow);
  s.rect(mid - 10, base - 22, 20, 22, PAL.woodLight);
  s.rect(mid - 1, base - 22, 2, 22, PAL.woodDark);
  k.glow(mid, base - 18, 30, 'shop');
  k.window(35, base - 35, 10, 17, true);
  k.window(79, base - 35, 10, 17, true);
  k.window(mid - 7, base - 60, 14, 14, true);
  k.wreath(mid, base - 45, 6);

  k.string(20, base - 43, mid, base - 92, 3, 7);
  k.string(mid, base - 92, 105, base - 43, 3, 7);
  k.string(97, base - 31, 141, base - 46, 3, 7);
  for (const x of [26, 40, 84, 99]) k.shrub(x, base - 4, 6);
  s.clumps(24, base + 1, 46, base + 1, 3.4, PAL.snowHi, rng);
  s.clumps(80, base, 134, base - 18, 3.4, PAL.snow, rng);
  return k.finish(mid, base);
}

// The decorated hut on the left edge of the plaza.
export function makeMarketHut(rng) {
  const k = kit(150, 104, rng);
  const { s } = k;
  const base = 94;
  k.wall([[12, base - 20], [38, base - 8], [38, base - 52], [12, base - 60]], '#6a372f', PAL.woodDeep, 0.4);
  k.window(19, base - 44, 12, 15);
  s.poly([[38, base - 8], [136, base + 2], [136, base - 40], [38, base - 52]], PAL.woodDeep);
  s.poly([[42, base - 22], [132, base - 12], [132, base - 36], [42, base - 46]], '#8d3f2e');
  // Shelves stacked with toys and sweets
  const colors = [PAL.red, PAL.gold, PAL.green, PAL.warmHi, PAL.blue, PAL.pink];
  for (let row = 0; row < 2; row++) {
    for (let x = 45; x < 128; x += 7) {
      const y = base - 34 + row * 11 + (x - 45) * 0.1;
      const h = 5 + (rng() * 4 | 0);
      s.rect(x, y - h, 6, h, colors[(rng() * colors.length) | 0]);
      s.rect(x + 2, y - h, 1, h, PAL.warmHi);
    }
    s.line(42, base - 34 + row * 11, 132, base - 25 + row * 11, PAL.woodLight, 2);
  }
  // Counter
  s.poly([[36, base - 21], [138, base - 11], [138, base - 6], [36, base - 16]], PAL.woodLight);
  s.poly([[38, base - 16], [136, base - 6], [136, base + 2], [38, base - 8]], PAL.wood);
  for (let x = 44; x < 134; x += 9) s.rect(x, base - 15 + (x - 38) * 0.1, 1, 8, PAL.woodDark);
  for (const x of [38, 86, 133]) s.rect(x, base - 52 + (x - 38) * 0.12, 4, 44, PAL.woodDark);
  // Striped valance and long snow roof
  for (let n = 0; n < 12; n++) {
    const x = 36 + n * 8.6;
    const y = base - 53 + (x - 36) * 0.12;
    const c = [PAL.red, PAL.snowHi, PAL.green, PAL.snowHi][n % 4];
    s.poly([[x, y], [x + 8.6, y + 1], [x + 8.6, y + 8], [x, y + 7]], c);
    s.ellipse(x + 4.3, y + 8, 4, 3, c);
  }
  k.snowRoof([[22, base - 80], [122, base - 68], [146, base - 40], [34, base - 53]],
    [34, base - 53], [146, base - 40]);
  s.line(22, base - 77, 6, base - 58, PAL.woodDeep, 5);
  s.clumps(22, base - 81, 6, base - 61, 4, PAL.snowHi, rng);
  k.string(36, base - 42, 138, base - 30, 4, 6);
  k.string(6, base - 54, 34, base - 49, 2, 6);
  k.glow(86, base - 24, 52, 'shop');
  k.shrub(16, base - 20, 6);
  k.shrub(136, base - 2, 6);
  return k.finish(82, base);
}

// The gift stall near the bottom of the plaza.
export function makeGiftStall(rng) {
  const k = kit(112, 104, rng);
  const { s } = k;
  const base = 94;
  s.rect(18, base - 56, 76, 44, PAL.woodDeep);
  s.rect(22, base - 48, 68, 24, '#8d3f2e');
  const colors = [PAL.red, PAL.gold, PAL.green, PAL.warmHi, PAL.blue, PAL.pink];
  for (let row = 0; row < 2; row++) {
    for (let x = 23; x < 86; x += 7) {
      const h = 5 + (rng() * 5 | 0);
      const y = base - 30 + row * 8;
      s.rect(x, y - h, 6, h, colors[(rng() * colors.length) | 0]);
      s.rect(x + 2, y - h, 2, h, PAL.warmHi);
      s.rect(x + 1, y - h - 2, 4, 2, PAL.gold);
    }
  }
  s.rect(13, base - 22, 86, 5, PAL.woodLight);
  s.rect(16, base - 17, 80, 17, PAL.wood);
  for (let x = 24; x < 94; x += 10) s.rect(x, base - 16, 1, 15, PAL.woodDark);
  for (const x of [16, 92]) s.rect(x, base - 60, 4, 60, PAL.woodDark);
  for (let n = 0; n < 9; n++) {
    const c = n % 2 ? PAL.snowHi : PAL.red;
    s.poly([[24 + n * 7.2, base - 74], [31.2 + n * 7.2, base - 74], [8 + (n + 1) * 10.7, base - 54], [8 + n * 10.7, base - 54]], c);
    s.ellipse(13.4 + n * 10.7, base - 54, 5, 4, c);
  }
  k.snowRoof([[28, base - 86], [84, base - 86], [92, base - 72], [20, base - 72]],
    [20, base - 72], [92, base - 72]);
  k.string(10, base - 49, 104, base - 49, 5, 6);
  k.glow(56, base - 30, 48, 'shop');
  k.shrub(12, base - 46, 7);
  k.shrub(100, base - 46, 7);
  s.clumps(14, base + 1, 98, base + 1, 3.4, PAL.snow, rng);
  return k.finish(56, base);
}
