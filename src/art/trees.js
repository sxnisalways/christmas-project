// Snowy pines and the giant centrepiece tree. Anchor = bottom of the trunk.
import { createSurface, outline, makeArt } from './painter.js';
import { PAL, BULBS } from './palette.js';

// One skirt of branches with a ragged lower edge.
function skirt(s, rng, cx, top, bottom, half, greens, snow) {
  const [dark, base, mid, hi] = greens;
  const teeth = Math.max(3, Math.round(half / 6));
  const edge = [];
  for (let n = 0; n <= teeth * 2; n++) {
    const t = n / (teeth * 2);
    const sag = Math.sin(t * Math.PI) * half * 0.2;
    edge.push([cx - half + t * half * 2,
      bottom + sag + (n % 2 ? -Math.max(2, half * 0.11) : 1 + rng() * 2)]);
  }
  s.poly([[cx, top], ...edge.slice().reverse()], base);
  s.poly([[cx, top], [edge[0][0], edge[0][1]], [cx - half * 0.3, bottom]], mid);
  s.poly([[cx, top], [edge[edge.length - 1][0], edge[edge.length - 1][1]], [cx + half * 0.28, bottom + 2]], dark);
  const height = bottom - top;
  // Needle strokes
  for (let n = 0; n < half * height / 9; n++) {
    const t = 0.15 + rng() * 0.9;
    const x = cx + (rng() * 2 - 1) * half * Math.min(1, t) * 0.9;
    const y = top + t * height;
    const tone = x < cx ? (rng() < 0.45 ? hi : mid) : (rng() < 0.6 ? dark : mid);
    s.rect(x, y, 2 + rng() * 2, 1, tone);
    s.px(x + (x < cx ? -1 : 3), y + 1, tone);
  }
  if (!snow) return;
  // Heavy snow lying on the branch tips
  for (let n = 0; n < edge.length; n += 2) {
    const [x, y] = edge[n];
    const r = Math.max(2, half * 0.12) * (0.6 + rng() * 0.7) * snow;
    const px = x + (x < cx ? r * 0.8 : -r * 0.8);
    s.ellipse(px, y - 3, r + 1, r * 0.55 + 0.5, PAL.snowShade);
    s.ellipse(px - 0.5, y - 4, r, r * 0.45 + 0.5, x < cx + half * 0.2 ? PAL.snow : PAL.snowMid);
  }
  for (let n = 0; n < half / 5 * snow; n++) {
    const t = 0.3 + rng() * 0.55;
    const x = cx + (rng() * 2 - 1) * half * t * 0.8;
    s.ellipse(x, top + t * height, 2 + rng() * half * 0.09, 1.4, x < cx ? PAL.snow : PAL.snowShade);
  }
}

export function makePine(height, rng, o = {}) {
  const { greens = [PAL.pineDark, PAL.pine, PAL.pineMid, PAL.pineHi], snow = 0.74, lit = false,
    rim = true } = o;
  const half = Math.round(height * 0.34);
  const w = half * 2 + 10;
  const h = height + 14;
  const s = createSurface(w, h);
  const cx = Math.round(w / 2);
  const base = h - 5;
  s.rect(cx - 3, base - 9, 6, 9, PAL.trunk);
  const tiers = Math.max(3, Math.min(6, Math.round(height / 16)));
  const top = base - height;
  const step = (height - 9) / tiers;
  for (let n = tiers - 1; n >= 0; n--) {
    const spread = half * (0.34 + 0.66 * (n + 1) / tiers);
    skirt(s, rng, cx, top + n * step * 0.84, top + (n + 1) * step, spread, greens, snow);
  }
  s.rect(cx - 1, top - 1, 2, 4, snow ? PAL.snowHi : greens[3]);
  const bulbs = [];
  if (lit) {
    for (let n = 0; n < height / 4; n++) {
      const t = 0.2 + rng() * 0.72;
      const x = Math.round(cx + (rng() * 2 - 1) * half * t * 0.75);
      const y = Math.round(top + t * (height - 8));
      const color = BULBS[n % BULBS.length];
      s.rect(x, y, 2, 2, color);
      bulbs.push({ x, y, color, size: 2 });
    }
  }
  if (rim) outline(s.canvas);
  return makeArt(s, cx, base, { bulbs });
}

function bow(s, x, y) {
  s.poly([[x - 6, y - 3], [x, y], [x - 6, y + 2]], PAL.red);
  s.poly([[x + 6, y - 3], [x, y], [x + 6, y + 2]], PAL.redDark);
  s.rect(x - 5, y - 2, 2, 1, PAL.redHi);
  s.rect(x - 1, y - 1, 3, 3, PAL.redHi);
  s.line(x - 1, y + 2, x - 3, y + 6, PAL.red);
  s.line(x + 1, y + 2, x + 3, y + 6, PAL.redDark);
}

export function makeGiantTree(rng) {
  const w = 164;
  const h = 196;
  const s = createSurface(w, h);
  const cx = w / 2;
  const base = h - 10;
  const lights = [];
  const bulbs = [];
  const greens = [PAL.leafDark, PAL.leaf, PAL.leafMid, PAL.leafHi];

  s.rect(cx - 10, base - 20, 20, 20, PAL.trunk);
  s.rect(cx - 10, base - 20, 7, 20, PAL.wood);

  // top, bottom, half width; painted from the bottom up
  const tiers = [[116, 163, 72], [100, 145, 66], [84, 126, 57], [69, 108, 49],
    [55, 90, 40], [42, 72, 31], [28, 55, 22]];
  const garland = [];
  tiers.forEach(([top, bottom, half], index) => {
    skirt(s, rng, cx, top, bottom, half, greens, 0.55);
    garland.push({ bottom, half, index });
  });
  outline(s.canvas, [13, 36, 38]);

  // Decorations are added after the rim so they stay crisp and bright.
  const addBulb = (x, y, color, size = 2) => {
    s.rect(x - 1, y, size + 2, size, PAL.goldDark);
    s.rect(x, y - 1, size, size + 2, PAL.goldDark);
    s.rect(x, y, size, size, color);
    bulbs.push({ x, y, color, size });
  };
  garland.forEach(({ bottom, half, index }) => {
    const count = Math.round(half / 3.6);
    for (let n = 0; n <= count; n++) {
      const t = n / count;
      const x = Math.round(cx + (t * 2 - 1) * half * 0.76);
      const y = Math.round(bottom - 13 + Math.sin(t * Math.PI) * half * 0.15 + (index % 2 ? t : 1 - t) * 8 - 4);
      if (n) s.line(x, y + 1, x - half * 1.5 / count, y + (index % 2 ? 0 : 2), PAL.goldDark);
      addBulb(x, y, n % 3 ? PAL.warmHi : BULBS[(n / 3 + index) % BULBS.length | 0]);
      if (n % 2 === 0) lights.push({ x: x + 1, y: y + 1, r: 9, kind: 'bulb' });
    }
    for (let n = 0; n < Math.round(half / 11); n++) {
      const x = Math.round(cx + (rng() * 2 - 1) * half * 0.62);
      const y = Math.round(bottom - 3 - rng() * 17);
      const color = [PAL.red, PAL.gold, PAL.red, PAL.pink, PAL.blue][(n + index) % 5];
      s.ellipse(x, y, 4, 4, PAL.woodDeep);
      s.ellipse(x, y, 3, 3, color);
      s.rect(x - 2, y - 2, 2, 1, PAL.white);
      s.rect(x - 1, y - 5, 2, 2, PAL.gold);
    }
    for (let n = 0; n < half / 9; n++) {
      addBulb(Math.round(cx + (rng() * 2 - 1) * half * 0.66), Math.round(bottom - 4 - rng() * 18), PAL.warmHi, 1);
    }
  });
  [[-40, 148], [30, 151], [-4, 133], [-34, 114], [32, 112], [8, 94], [-18, 78], [17, 65], [-45, 168], [46, 160]]
    .forEach(([dx, y]) => bow(s, cx + dx, y));

  for (const [dx, y, r] of [[-32, 152, 34], [32, 152, 34], [0, 122, 38], [-20, 96, 28], [22, 94, 28], [0, 68, 26], [0, 46, 18]]) {
    lights.push({ x: cx + dx, y, r, kind: 'tree' });
  }

  // Star
  const sy = 24;
  const points = (outer, inner) => Array.from({ length: 10 }, (_, n) => {
    const r = n % 2 ? inner : outer;
    const a = -Math.PI / 2 + n * Math.PI / 5;
    return [cx + Math.cos(a) * r, sy + Math.sin(a) * r];
  });
  s.poly(points(19, 8), PAL.goldDark);
  s.poly(points(17, 7), PAL.gold);
  s.poly(points(12, 5), PAL.warmHi);
  s.ellipse(cx, sy, 3, 3, PAL.white);
  lights.push({ x: cx, y: sy, r: 40, kind: 'star' });

  return makeArt(s, cx, base, { lights, bulbs, star: { x: cx, y: sy } });
}
