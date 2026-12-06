// Snowy pines and the giant centrepiece tree. Anchor = bottom of the trunk.
import { createSurface, createRng, outline, makeArt } from './painter.js';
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

const BOW_PALETTES = {
  red: [PAL.red, PAL.redDark, PAL.redHi],
  gold: [PAL.gold, PAL.goldDark, PAL.warmHi],
  holly: [PAL.leafHi, PAL.leafDark, PAL.redHi],
  ice: ['#70b8ff', '#3a70b8', '#e4fbff'],
  pink: ['#f6a5c0', '#c85b86', '#fff8e6'],
};

function drawBow(s, x, y, style = 'red') {
  const [main, dark, hi] = BOW_PALETTES[style] || BOW_PALETTES.red;
  s.poly([[x - 6, y - 3], [x, y], [x - 6, y + 2]], main);
  s.poly([[x + 6, y - 3], [x, y], [x + 6, y + 2]], dark);
  s.rect(x - 5, y - 2, 2, 1, hi);
  s.rect(x - 1, y - 1, 3, 3, hi);
  s.line(x - 1, y + 2, x - 3, y + 6, main);
  s.line(x + 1, y + 2, x + 3, y + 6, dark);
}

function drawBell(s, x, y) {
  s.rect(x - 1, y - 5, 2, 2, PAL.redHi);
  s.poly([[x - 2, y - 3], [x + 2, y - 3], [x + 4, y + 2], [x - 4, y + 2]], PAL.gold);
  s.rect(x - 3, y + 2, 6, 1, PAL.goldDark);
  s.rect(x - 2, y - 2, 1, 3, PAL.warmHi);
  s.rect(x - 1, y + 3, 2, 2, PAL.woodDeep);
}

function drawCandyCane(s, x, y) {
  s.rect(x - 2, y - 4, 4, 2, PAL.white);
  s.rect(x - 3, y - 3, 2, 2, PAL.red);
  s.rect(x + 1, y - 3, 2, 8, PAL.white);
  s.rect(x + 1, y - 1, 2, 2, PAL.red);
  s.rect(x + 1, y + 3, 2, 2, PAL.red);
}

function drawCookie(s, x, y) {
  s.ellipse(x, y - 3, 3, 3, '#b9714a');
  s.rect(x - 2, y, 4, 4, '#b9714a');
  s.rect(x - 4, y, 8, 2, '#9a5836');
  s.rect(x - 2, y + 4, 1, 2, '#9a5836');
  s.rect(x + 1, y + 4, 1, 2, '#9a5836');
  s.px(x - 1, y - 4, PAL.white);
  s.px(x + 1, y - 4, PAL.white);
  s.px(x, y + 1, PAL.redHi);
  s.px(x, y + 3, PAL.warmHi);
}

function drawSnowflakeOrnament(s, x, y) {
  s.rect(x - 3, y, 7, 1, '#b8f4ff');
  s.rect(x, y - 3, 1, 7, '#b8f4ff');
  s.px(x - 2, y - 2, PAL.white);
  s.px(x + 2, y - 2, PAL.white);
  s.px(x - 2, y + 2, PAL.white);
  s.px(x + 2, y + 2, PAL.white);
  s.px(x, y, PAL.white);
}

function drawStocking(s, x, y) {
  s.rect(x - 2, y - 3, 4, 2, PAL.white);
  s.rect(x - 2, y - 1, 3, 5, PAL.red);
  s.rect(x - 2, y + 2, 5, 2, PAL.redDark);
  s.px(x - 1, y, PAL.redHi);
}

function drawGiftOrnament(s, x, y, idx) {
  const box = idx % 2 ? PAL.red : '#3fae5a';
  const ribbon = idx % 2 ? PAL.gold : PAL.redHi;
  s.rect(x - 3, y - 2, 6, 5, box);
  s.rect(x - 1, y - 2, 2, 5, ribbon);
  s.rect(x - 3, y, 6, 1, ribbon);
  s.rect(x - 2, y - 3, 4, 1, ribbon);
}

function drawJewelStar(s, x, y, idx) {
  const tone = idx % 2 ? PAL.gold : '#8ef2ff';
  s.rect(x - 3, y, 7, 1, tone);
  s.rect(x, y - 3, 1, 7, tone);
  s.rect(x - 1, y - 1, 3, 3, tone);
  s.px(x, y, PAL.white);
}

const LIGHT_SCHEMES = {
  warm: { cord: PAL.goldDark, ring: PAL.goldDark, colors: [PAL.warmHi, PAL.warmHi, PAL.gold, '#ffb86b'] },
  rainbow: { cord: PAL.goldDark, ring: '#3a2244', colors: ['#ff6b6b', '#ffd35a', '#62f57e', '#70d6ff', '#f6a5c0'] },
  frost: { cord: '#6b8cc7', ring: '#35508a', colors: ['#ffffff', '#8ef2ff', '#c8e8ff', '#a8b8ff'] },
  rose: { cord: '#9a5070', ring: '#6e2e4a', colors: ['#ffb8d8', '#ffd35a', '#fff8e6', '#f36a68'] },
  aurora: { cord: '#2a5a68', ring: '#1a3844', colors: ['#62f57e', '#8ef2ff', '#b9a4f0', '#a6ffd0'] },
  'golden-snow': { cord: PAL.goldDark, ring: '#6b4a18', colors: [PAL.gold, PAL.white, PAL.warmHi, '#fff6c8'] },
};

const BAUBLE_SCHEMES = {
  classic: [PAL.red, PAL.gold, PAL.red, PAL.pink, PAL.blue],
  frost: ['#70b8ff', '#e8f4ff', '#8f7ad0', '#9ff5ff', '#c8d6ff'],
  candy: ['#f6a5c0', '#b9a4f0', '#ffd35a', '#ff7aa8', '#fff1b4'],
  emerald: ['#3fae5a', PAL.gold, '#d23f4c', '#62d984', PAL.warmHi],
  'gold-royal': [PAL.gold, PAL.warmHi, PAL.red, '#f4c038', PAL.white],
  aurora: ['#8ef2ff', '#b9a4f0', '#62f57e', '#f6a5c0', '#fff8e6'],
};

// Fixed ornament anchors well inside the 7 branch tiers (never widening the tree).
const ORNAMENT_SPOTS = [
  [-24, 156], [14, 158], [-48, 152], [44, 148],
  [-16, 134], [24, 130], [-36, 126],
  [-8, 110], [16, 108], [-22, 92], [12, 86], [-6, 70],
];

const BOW_SPOTS = [
  [-40, 148], [30, 151], [-4, 133], [-34, 114], [32, 112],
  [8, 94], [-18, 78], [17, 65], [-45, 168], [46, 160],
];

const TIERS = [
  [116, 163, 72], [100, 145, 66], [84, 126, 57], [69, 108, 49],
  [55, 90, 40], [42, 72, 31], [28, 55, 22],
];

function drawTopper(s, cx, sy, topper) {
  const starPoints = (outer, inner) => Array.from({ length: 10 }, (_, n) => {
    const r = n % 2 ? inner : outer;
    const a = -Math.PI / 2 + n * Math.PI / 5;
    return [cx + Math.cos(a) * r, sy + Math.sin(a) * r];
  });

  if (topper === 'ice-star') {
    s.poly(starPoints(19, 8), '#4a76c8');
    s.poly(starPoints(17, 7), '#8ef2ff');
    s.poly(starPoints(11, 5), '#e4fbff');
    s.ellipse(cx, sy, 3, 3, PAL.white);
  } else if (topper === 'red-bow') {
    s.poly([[cx - 17, sy - 9], [cx, sy], [cx - 17, sy + 8]], PAL.red);
    s.poly([[cx + 17, sy - 9], [cx, sy], [cx + 17, sy + 8]], PAL.redDark);
    s.poly([[cx - 13, sy - 6], [cx - 3, sy - 1], [cx - 13, sy + 4]], PAL.redHi);
    s.poly([[cx + 13, sy - 6], [cx + 3, sy - 1], [cx + 13, sy + 4]], PAL.red);
    s.line(cx - 2, sy + 4, cx - 9, sy + 16, PAL.red, 3);
    s.line(cx + 2, sy + 4, cx + 9, sy + 16, PAL.redDark, 3);
    s.ellipse(cx, sy, 5, 5, PAL.gold);
    s.ellipse(cx, sy - 1, 3, 3, PAL.warmHi);
  } else if (topper === 'snowflake') {
    s.rect(cx - 16, sy - 1, 33, 3, PAL.goldDark);
    s.rect(cx - 1, sy - 16, 3, 33, PAL.goldDark);
    s.line(cx - 12, sy - 12, cx + 12, sy + 12, PAL.gold, 2);
    s.line(cx - 12, sy + 12, cx + 12, sy - 12, PAL.gold, 2);
    s.rect(cx - 15, sy, 31, 1, PAL.warmHi);
    s.rect(cx, sy - 15, 1, 31, PAL.warmHi);
    s.ellipse(cx, sy, 6, 6, PAL.gold);
    s.ellipse(cx, sy, 3, 3, PAL.white);
  } else if (topper === 'angel') {
    s.ellipse(cx, sy - 14, 5, 2, PAL.gold);
    s.rect(cx - 3, sy - 15, 6, 1, PAL.warmHi);
    s.poly([[cx, sy - 2], [cx - 15, sy - 9], [cx - 12, sy + 5]], '#e6f4ff');
    s.poly([[cx, sy - 2], [cx + 15, sy - 9], [cx + 12, sy + 5]], '#d0e4ff');
    s.poly([[cx, sy - 1], [cx - 12, sy - 6], [cx - 9, sy + 3]], PAL.white);
    s.poly([[cx, sy - 1], [cx + 12, sy - 6], [cx + 9, sy + 3]], PAL.white);
    s.poly([[cx - 4, sy - 3], [cx + 4, sy - 3], [cx + 8, sy + 13], [cx - 8, sy + 13]], PAL.gold);
    s.rect(cx - 2, sy - 2, 4, 14, PAL.warmHi);
    s.ellipse(cx, sy - 7, 4, 4, '#fff1b4');
  } else if (topper === 'santa-hat') {
    s.poly([[cx - 13, sy + 6], [cx - 2, sy - 14], [cx + 10, sy - 10], [cx + 13, sy + 6]], PAL.red);
    s.poly([[cx + 6, sy - 12], [cx + 17, sy + 1], [cx + 11, sy + 7], [cx + 5, sy - 3]], PAL.redDark);
    s.rect(cx - 8, sy - 6, 7, 3, PAL.redHi);
    s.ellipse(cx, sy + 7, 15, 4, PAL.snowShade);
    s.ellipse(cx, sy + 6, 14, 3.5, PAL.white);
    s.ellipse(cx + 16, sy + 4, 4, 4, PAL.white);
  } else {
    s.poly(starPoints(19, 8), PAL.goldDark);
    s.poly(starPoints(17, 7), PAL.gold);
    s.poly(starPoints(12, 5), PAL.warmHi);
    s.ellipse(cx, sy, 3, 3, PAL.white);
  }
}

// Builds the undecorated base tree canvas once (trunk + 7 snowy tiers + outline).
export function makeGiantTreeBase(rng) {
  const w = 164;
  const h = 196;
  const s = createSurface(w, h);
  const cx = w / 2;
  const base = h - 10;
  const greens = [PAL.leafDark, PAL.leaf, PAL.leafMid, PAL.leafHi];

  s.rect(cx - 10, base - 20, 20, 20, PAL.trunk);
  s.rect(cx - 10, base - 20, 7, 20, PAL.wood);

  TIERS.forEach(([top, bottom, half]) => {
    skirt(s, rng, cx, top, bottom, half, greens, 0.55);
  });
  outline(s.canvas, [13, 36, 38]);
  return s.canvas;
}

// Paints the chosen decorations onto a fresh copy of `baseCanvas`.
// Always stays inside 164x196 with anchor (82, 186) so walkways never change.
export function decorateGiantTree(baseCanvas, config = {}) {
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const cx = w / 2;
  const base = h - 10;
  const s = createSurface(w, h);
  s.ctx.drawImage(baseCanvas, 0, 0);

  const decorRng = createRng(771225);
  const lights = [];
  const bulbs = [];
  const lightScheme = LIGHT_SCHEMES[config.lights] || LIGHT_SCHEMES.warm;
  const baubleColors = BAUBLE_SCHEMES[config.baubles] || BAUBLE_SCHEMES.classic;

  const addBulb = (x, y, color, size = 2) => {
    s.rect(x - 1, y, size + 2, size, lightScheme.ring);
    s.rect(x, y - 1, size, size + 2, lightScheme.ring);
    s.rect(x, y, size, size, color);
    bulbs.push({ x, y, color, size });
  };

  TIERS.forEach(([, bottom, half], index) => {
    const count = Math.round(half / 3.6);
    for (let n = 0; n <= count; n++) {
      const t = n / count;
      const x = Math.round(cx + (t * 2 - 1) * half * 0.76);
      const y = Math.round(bottom - 13 + Math.sin(t * Math.PI) * half * 0.15 + (index % 2 ? t : 1 - t) * 8 - 4);
      if (n) s.line(x, y + 1, x - half * 1.5 / count, y + (index % 2 ? 0 : 2), lightScheme.cord);
      const bulbColor = lightScheme.colors[(n + index) % lightScheme.colors.length];
      addBulb(x, y, bulbColor);
      if (n % 2 === 0) lights.push({ x: x + 1, y: y + 1, r: 9, kind: 'bulb' });
    }
    for (let n = 0; n < Math.round(half / 11); n++) {
      const x = Math.round(cx + (decorRng() * 2 - 1) * half * 0.62);
      const y = Math.round(bottom - 3 - decorRng() * 17);
      const color = baubleColors[(n + index) % baubleColors.length];
      s.ellipse(x, y, 4, 4, PAL.woodDeep);
      s.ellipse(x, y, 3, 3, color);
      s.rect(x - 2, y - 2, 2, 1, PAL.white);
      s.rect(x - 1, y - 5, 2, 2, PAL.gold);
    }
    for (let n = 0; n < half / 9; n++) {
      const accent = lightScheme.colors[(n + 1) % lightScheme.colors.length];
      addBulb(Math.round(cx + (decorRng() * 2 - 1) * half * 0.66), Math.round(bottom - 4 - decorRng() * 18), accent, 1);
    }
  });

  if (config.bows !== 'none') {
    BOW_SPOTS.forEach(([dx, y]) => drawBow(s, cx + dx, y, config.bows || 'red'));
  }

  const orn = config.ornaments || 'classic';
  if (orn !== 'classic') {
    ORNAMENT_SPOTS.forEach(([dx, y], idx) => {
      const px = cx + dx;
      if (orn === 'bells') drawBell(s, px, y);
      else if (orn === 'candy') drawCandyCane(s, px, y);
      else if (orn === 'cookies') (idx % 2 ? drawSnowflakeOrnament : drawCookie)(s, px, y);
      else if (orn === 'stockings') drawStocking(s, px, y);
      else if (orn === 'gifts') drawGiftOrnament(s, px, y, idx);
      else if (orn === 'stars') drawJewelStar(s, px, y, idx);
      else if (orn === 'festive') {
        const pick = idx % 3;
        if (pick === 0) drawBell(s, px, y);
        else if (pick === 1) drawCandyCane(s, px, y);
        else drawSnowflakeOrnament(s, px, y);
      }
    });
  }

  for (const [dx, y, r] of [[-32, 152, 34], [32, 152, 34], [0, 122, 38], [-20, 96, 28], [22, 94, 28], [0, 68, 26], [0, 46, 18]]) {
    lights.push({ x: cx + dx, y, r, kind: 'tree' });
  }

  const sy = 24;
  drawTopper(s, cx, sy, config.topper || 'gold-star');
  lights.push({ x: cx, y: sy, r: 40, kind: 'star' });

  return makeArt(s, cx, base, { lights, bulbs, star: { x: cx, y: sy } });
}

export function makeGiantTree(rng, config = {}) {
  const baseCanvas = makeGiantTreeBase(rng);
  return { ...decorateGiantTree(baseCanvas, config), baseCanvas };
}

const treeIconCache = new Map();

function scale2xIcon(smallCanvas, size = 40) {
  const out = createSurface(size, size);
  out.ctx.imageSmoothingEnabled = false;
  out.ctx.drawImage(smallCanvas, 0, 0, size, size);
  return out.canvas;
}

function drawTreeNoneIcon(s) {
  s.ellipse(20, 20, 10, 10, '#2a336b');
  s.ellipse(20, 20, 7, 7, '#141958');
  s.line(12, 28, 28, 12, '#d23f4c', 3);
  s.line(12, 27, 27, 12, '#f36a68', 1);
}

export function paintTreeOptionIcon(catId, optId) {
  const key = `${catId}:${optId}`;
  if (treeIconCache.has(key)) return treeIconCache.get(key);

  let canvas;
  if (catId === 'topper') {
    const s = createSurface(40, 40);
    s.poly([[20, 25], [8, 39], [32, 39]], PAL.leafDark);
    s.poly([[20, 27], [10, 39], [30, 39]], PAL.leaf);
    s.poly([[20, 27], [15, 34], [25, 34]], PAL.snow);
    drawTopper(s, optId === 'santa-hat' ? 18 : 20, optId === 'santa-hat' ? 20 : 19, optId);
    canvas = s.canvas;
  } else if (catId === 'lights') {
    const s = createSurface(40, 40);
    const scheme = LIGHT_SCHEMES[optId] || LIGHT_SCHEMES.warm;
    s.poly([[3, 27], [14, 18], [26, 20], [37, 26], [37, 37], [3, 37]], PAL.leafDark);
    s.poly([[5, 29], [16, 21], [27, 23], [35, 29], [35, 35], [5, 35]], PAL.leaf);
    s.line(4, 16, 20, 22, scheme.cord, 2);
    s.line(20, 22, 36, 15, scheme.cord, 2);
    const spots = [[6, 17], [13, 20], [20, 22], [27, 19], [34, 16]];
    spots.forEach(([bx, by], i) => {
      const c = scheme.colors[i % scheme.colors.length];
      s.ellipse(bx, by, 5, 5, 'rgba(255,255,255,0.16)');
      s.rect(bx - 2, by - 1, 5, 4, scheme.ring);
      s.rect(bx - 1, by - 2, 3, 6, scheme.ring);
      s.rect(bx - 1, by - 1, 3, 4, c);
      s.px(bx - 1, by - 1, PAL.white);
    });
    canvas = s.canvas;
  } else if (catId === 'baubles') {
    const s = createSurface(40, 40);
    const colors = BAUBLE_SCHEMES[optId] || BAUBLE_SCHEMES.classic;
    [[11, 25, 0], [29, 26, 1], [20, 14, 2]].forEach(([bx, by, ci]) => {
      s.line(bx, 2, bx, by - 7, PAL.gold);
      s.rect(bx - 2, by - 7, 4, 2, PAL.gold);
      s.ellipse(bx, by, 6, 6, PAL.woodDeep);
      s.ellipse(bx, by, 5, 5, colors[ci % colors.length]);
      s.rect(bx - 3, by - 3, 2, 2, PAL.white);
    });
    canvas = s.canvas;
  } else if (catId === 'bows') {
    if (optId === 'none') {
      const s = createSurface(40, 40);
      drawTreeNoneIcon(s);
      canvas = s.canvas;
    } else {
      const sm = createSurface(20, 20);
      drawBow(sm, 10, 8, optId);
      outline(sm.canvas, [18, 12, 36]);
      canvas = scale2xIcon(sm.canvas);
    }
  } else {
    const sm = createSurface(20, 20);
    if (optId === 'classic') {
      sm.rect(9, 15, 2, 2, PAL.trunk);
      sm.poly([[10, 3], [4, 15], [16, 15]], PAL.leaf);
      sm.poly([[10, 3], [6, 9], [14, 9]], PAL.leafHi);
      sm.px(10, 3, PAL.snow);
      sm.px(8, 11, PAL.gold);
      sm.px(12, 13, PAL.gold);
    } else if (optId === 'bells') {
      drawBell(sm, 10, 10);
    } else if (optId === 'candy') {
      drawCandyCane(sm, 10, 9);
    } else if (optId === 'cookies') {
      drawCookie(sm, 10, 9);
    } else if (optId === 'stockings') {
      drawStocking(sm, 9, 10);
    } else if (optId === 'gifts') {
      drawGiftOrnament(sm, 6, 12, 0);
      drawGiftOrnament(sm, 13, 8, 1);
    } else if (optId === 'stars') {
      drawJewelStar(sm, 7, 8, 0);
      drawJewelStar(sm, 13, 13, 1);
    } else if (optId === 'festive') {
      drawBell(sm, 6, 12);
      drawCandyCane(sm, 14, 10);
      drawSnowflakeOrnament(sm, 10, 5);
    }
    outline(sm.canvas, [18, 12, 36]);
    canvas = scale2xIcon(sm.canvas);
  }

  treeIconCache.set(key, canvas);
  return canvas;
}
