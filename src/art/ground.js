// Bakes everything flat or far away into one canvas: mountains, forest wall,
// snow, plaza, streams, bridge deck, ice rink, ponds and spilled light.
import { CONFIG, ref } from '../config.js';
import { createSurface } from './painter.js';
import { makePine } from './trees.js';
import { PAL } from './palette.js';
import { TREE, PLAZA, LANES, STREAMS, BRIDGE, RINK, PONDS } from '../world/layout.js';
import { bridgeGeometry } from '../world/bridge.js';

const pt = (p) => { const w = ref(p[0], p[1]); return [w.x, w.y]; };

function mountains(s, rng) {
  const { w, h } = CONFIG.world;
  const peak = (cx, top, base, spread, body, snow, shadow) => {
    const left = [cx - spread, base];
    const right = [cx + spread, base];
    s.poly([left, [cx - spread * 0.42, top + (base - top) * 0.45], [cx - spread * 0.14, top + 8], [cx, top],
      [cx + spread * 0.2, top + (base - top) * 0.28], [cx + spread * 0.55, top + (base - top) * 0.58],
      right, [right[0], h], [left[0], h]], body);
    // Snow cap with ragged gullies
    s.poly([[cx, top], [cx + spread * 0.2, top + (base - top) * 0.28], [cx + spread * 0.34, top + (base - top) * 0.5],
      [cx + spread * 0.16, top + (base - top) * 0.4], [cx + spread * 0.1, top + (base - top) * 0.62],
      [cx - spread * 0.02, top + (base - top) * 0.34], [cx - spread * 0.2, top + (base - top) * 0.66],
      [cx - spread * 0.22, top + (base - top) * 0.38], [cx - spread * 0.46, top + (base - top) * 0.56],
      [cx - spread * 0.14, top + 8]], snow);
    for (let n = 0; n < spread / 2; n++) {
      const t = 0.15 + rng() * 0.8;
      const x = cx + (rng() * 2 - 1) * spread * t * 0.8;
      const y = top + (base - top) * t;
      s.line(x, y, x + (x < cx ? -5 : 5) * rng(), y + 3 + rng() * 6, rng() < 0.5 ? shadow : snow);
    }
  };
  const base = ref(0, 250).y;
  for (const [x, y, sp] of [[-420, 120, 330], [80, 105, 300], [660, 150, 260], [1030, 128, 280], [1520, 96, 330], [2060, 118, 360]]) {
    const p = ref(x, y);
    peak(p.x, p.y, base, sp / 2, PAL.mtFar, PAL.mtFarSnow, PAL.mtNear);
  }
  for (const [x, y, sp] of [[440, 46, 430], [-120, 165, 280], [1760, 170, 300]]) {
    const p = ref(x, y);
    peak(p.x, p.y, base + 8, sp / 2, PAL.mtNear, PAL.mtFarSnow, PAL.mtFar);
  }
  s.rect(0, base + 6, w, h - base, PAL.mtNear);
}

function snowfield(s, rng) {
  const { w, h } = CONFIG.world;
  const crest = (x) => ref(0, 214).y + Math.sin(x / 73) * 7 + Math.sin(x / 31) * 3;
  const band = (offset, color) => {
    const pts = [[0, h]];
    for (let x = 0; x <= w + 8; x += 8) pts.push([x, crest(x) + offset]);
    pts.push([w, h]);
    s.poly(pts, color);
  };
  band(0, '#5654a0');
  band(28, '#716cb4');
  band(64, '#8c83c8');
  band(98, PAL.ground);
  // Drifts: soft light patches with a darker underside
  for (let n = 0; n < 520; n++) {
    const x = rng() * w;
    const y = crest(x) + 70 + rng() * (h - crest(x) - 70);
    const rx = 12 + rng() * 34;
    s.ellipse(x, y + 2, rx, rx * 0.3, '#998dd0');
    s.ellipse(x - 2, y, rx * 0.92, rx * 0.27, rng() < 0.5 ? '#b3a6e2' : '#bbaee6');
  }
  for (let n = 0; n < 14000; n++) {
    const x = rng() * w;
    const y = crest(x) + 40 + rng() * (h - crest(x) - 40);
    s.rect(x, y, rng() < 0.18 ? 2 : 1, 1, [PAL.snow, PAL.snowHi, PAL.snowShade, '#8f84c6'][rng() * 4 | 0]);
  }
}

// Walks a polyline in short steps.
function along(points, step, visit) {
  for (let n = 0; n + 1 < points.length; n++) {
    const [ax, ay] = points[n];
    const [bx, by] = points[n + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const count = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k < count; k++) {
      const t = k / count;
      visit(ax + (bx - ax) * t, ay + (by - ay) * t, -(by - ay) / len, (bx - ax) / len);
    }
  }
}

function smooth(points, steps = 8) {
  const out = [points[0]];
  for (let n = 0; n + 1 < points.length; n++) {
    const p = [points[Math.max(0, n - 1)], points[n], points[n + 1], points[Math.min(points.length - 1, n + 2)]];
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const at = (c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t
        + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t
        + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}

// Cobbles under a dusting of snow, clipped to whatever path is current.
function paving(s, rng, box, density) {
  const [x0, y0, x1, y1] = box;
  for (let row = 0, y = y0; y < y1; y += 7, row++) {
    for (let x = x0 + (row % 2) * 6; x < x1; x += 12) {
      const px = x + rng() * 3;
      const py = y + rng() * 2;
      if (rng() > density) continue;
      s.ellipse(px, py + 1, 5.5, 3, PAL.plazaStone);
      s.ellipse(px - 0.5, py, 4.5, 2.2, rng() < 0.5 ? PAL.plaza : '#c8abd8');
    }
  }
  for (let n = 0; n < (x1 - x0) * (y1 - y0) / 190; n++) {
    s.ellipse(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 2 + rng() * 9, 1 + rng() * 2,
      rng() < 0.65 ? PAL.plazaHi : '#d6c2ec');
  }
  for (let n = 0; n < (x1 - x0) * (y1 - y0) / 70; n++) {
    s.rect(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 1, 1, rng() < 0.5 ? PAL.snowHi : '#a886bc');
  }
}

function clipped(s, pts, draw) {
  s.ctx.save();
  s.ctx.beginPath();
  pts.forEach((p, n) => (n ? s.ctx.lineTo(p[0], p[1]) : s.ctx.moveTo(p[0], p[1])));
  s.ctx.closePath();
  s.ctx.clip();
  draw();
  s.ctx.restore();
}

function plazaAndLanes(s, rng) {
  for (const [points, half] of LANES) {
    const line = smooth(points.map(pt));
    along(line, 3, (x, y) => s.ellipse(x, y, half / 2 + 4, half / 4 + 3, PAL.snow));
    along(line, 3, (x, y) => s.ellipse(x, y, half / 2, half / 4, '#bd9fcf'));
    along(line, 6, (x, y) => {
      for (let n = 0; n < half / 14; n++) {
        const ox = (rng() - 0.5) * half * 0.8;
        const oy = (rng() - 0.5) * half * 0.34;
        s.ellipse(x + ox, y + oy, 4, 2, rng() < 0.5 ? PAL.plaza : PAL.plazaHi);
      }
    });
  }
  const pts = PLAZA.map(pt);
  const closed = pts.concat([pts[0]]);
  along(closed, 5, (x, y) => s.ellipse(x, y + 2, 9, 5, PAL.snowShade));
  s.poly(pts, PAL.plaza);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  clipped(s, pts, () => paving(s, rng, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], 0.86));
  along(closed, 5, (x, y) => {
    const r = 3 + rng() * 5;
    s.ellipse(x, y, r, r * 0.55, PAL.snow);
    s.ellipse(x - 1, y - 1, r * 0.7, r * 0.34, PAL.snowHi);
  });
  // Snow ring and paved band under the tree
  const c = ref(TREE.ring.x, TREE.ring.y);
  const rx = TREE.ring.rx / 2;
  const ry = TREE.ring.ry / 2;
  s.ellipse(c.x, c.y + 2, rx + 17, ry + 10, '#c4a6d4');
  s.ellipse(c.x, c.y, rx + 12, ry + 7, PAL.plazaHi);
  s.ellipse(c.x, c.y + 1, rx + 1, ry + 1, PAL.snowShade);
  s.ellipse(c.x, c.y, rx - 2, ry - 2, PAL.snow);
  for (let n = 0; n < 120; n++) {
    const a = rng() * 6.283;
    const d = Math.sqrt(rng()) * 0.85;
    s.ellipse(c.x + Math.cos(a) * rx * d, c.y + Math.sin(a) * ry * d, 2 + rng() * 8, 1 + rng() * 2,
      rng() < 0.6 ? PAL.snowHi : PAL.snowMid);
  }
}

function streams(s, rng) {
  const rocks = [];
  for (const [points, half] of STREAMS) {
    const line = smooth(points.map(pt), 10);
    const rx = half / 2 + 4;
    const lay = (grow, dy, color) => along(line, 3, (x, y) =>
      s.ellipse(x, y + dy, rx + grow, (rx + grow) * 0.62, color));
    lay(9, -1, PAL.snow);
    lay(6, 1, PAL.rock);
    lay(2, 3, PAL.rockDark);
    lay(0, 5, PAL.waterDeep);
    lay(-5, 7, PAL.water);
    lay(-14, 8, '#2a4aa4');
    along(line, 5, (x, y) => {
      for (let n = 0; n < 2; n++) {
        const ox = (rng() - 0.5) * rx * 1.3;
        const oy = (rng() - 0.5) * rx * 0.6 + 6;
        const roll = rng();
        s.rect(x + ox, y + oy, 3 + rng() * 8, 1, roll < 0.55 ? '#3a64bc' : roll < 0.85 ? PAL.waterLight : PAL.foam);
      }
      if (rng() < 0.06) {
        for (let k = 0; k < 4; k++) s.rect(x - 4 + rng() * 5, y + 4 + k * 3, 3 + rng() * 4, 1, '#c98a86');
      }
    });
    // Snow-capped boulders along both banks
    along(line, 13, (x, y, nx, ny) => {
      for (const d of [-1, 1]) {
        if (rng() < 0.28) continue;
        const reach = rx + 3 + rng() * 5;
        rocks.push({ x: x + nx * d * reach, y: y + ny * d * reach * 0.64 + 3, r: 4 + rng() * 6 });
      }
    });
  }
  rocks.sort((a, b) => a.y - b.y);
  for (const { x, y, r } of rocks) {
    // A boulder must not sit in another stretch of water.
    s.ellipse(x, y + 2, r, r * 0.65, PAL.rockDark);
    s.ellipse(x - 1, y, r * 0.9, r * 0.55, PAL.rock);
    s.ellipse(x - 1, y - r * 0.32, r * 0.95, r * 0.46, PAL.snowMid);
    s.ellipse(x - 2, y - r * 0.46, r * 0.66, r * 0.28, PAL.snowHi);
  }
}

function bridgeDeck(s, rng) {
  const g = bridgeGeometry();
  const N = 18;
  const side = (t, k) => g.point(t, k);
  // Shadow and the arch face below the near edge
  for (let n = 0; n < N; n++) {
    const a = side(n / N, 1);
    const b = side((n + 1) / N, 1);
    const drop = 9 + Math.sin((n + 0.5) / N * Math.PI) * 4;
    s.poly([a, b, [b[0], b[1] + drop], [a[0], a[1] + drop]], PAL.woodDeep);
    s.poly([a, b, [b[0], b[1] + 4], [a[0], a[1] + 4]], PAL.woodDark);
  }
  for (let n = 0; n < N; n++) {
    const quad = [side(n / N, 0), side((n + 1) / N, 0), side((n + 1) / N, 1), side(n / N, 1)];
    s.poly(quad, n % 2 ? PAL.wood : '#9c5a3e');
    s.line(quad[0][0], quad[0][1], quad[3][0], quad[3][1], PAL.woodDeep);
    for (let k = 0; k < 4; k++) {
      const p = side((n + rng()) / N, rng() < 0.5 ? rng() * 0.18 : 0.82 + rng() * 0.18);
      s.ellipse(p[0], p[1], 2 + rng() * 3, 1.2, PAL.snow);
    }
  }
}

function rink(s, rng) {
  const c = ref(RINK.x, RINK.y);
  const rx = RINK.rx / 2;
  const ry = RINK.ry / 2;
  s.ellipse(c.x, c.y + 5, rx + 14, ry + 11, PAL.snowDeep);
  s.ellipse(c.x, c.y + 1, rx + 13, ry + 9, PAL.snow);
  s.ellipse(c.x, c.y, rx + 3, ry + 3, PAL.iceShade);
  s.ellipse(c.x, c.y + 1, rx, ry, PAL.ice);
  s.ellipse(c.x - 12, c.y - 4, rx * 0.66, ry * 0.56, '#a9c7f5');
  // Skate trails and reflections
  for (let n = 0; n < 46; n++) {
    const a = rng() * 6.283;
    const d = rng() * 0.86;
    const x = c.x + Math.cos(a) * rx * d;
    const y = c.y + Math.sin(a) * ry * d;
    const len = 5 + rng() * 18;
    s.line(x, y, x + len * (rng() < 0.5 ? 1 : -1) * 0.8, y + len * 0.2, rng() < 0.7 ? PAL.iceHi : PAL.iceShade);
  }
  for (let n = 0; n < 9; n++) {
    const x = c.x - rx * 0.7 + n * rx * 0.17;
    for (let k = 0; k < 4; k++) s.rect(x + rng() * 3, c.y - ry * 0.74 + k * 3 + Math.abs(n - 4), 2 + rng() * 3, 1, '#e6c3d2');
  }
}

function ponds(s, rng) {
  for (const p of PONDS) {
    const c = ref(p.x, p.y);
    s.ellipse(c.x, c.y, p.rx / 2 + 7, p.ry / 2 + 6, PAL.snow);
    s.ellipse(c.x, c.y + 2, p.rx / 2 + 2, p.ry / 2 + 2, PAL.snowDeep);
    s.ellipse(c.x, c.y + 3, p.rx / 2, p.ry / 2, PAL.iceShade);
    for (let n = 0; n < 20; n++) {
      s.rect(c.x + (rng() - 0.6) * p.rx * 0.7, c.y + (rng() - 0.5) * p.ry * 0.7, 5 + rng() * 12, 1, PAL.iceHi);
    }
  }
}

// The forest wall behind the village, plus groves around the edges.
function forest(s, rng, keepClear) {
  const { w, h } = CONFIG.world;
  const stamps = (sizes, greens, snow, rim) => sizes.map((size) =>
    makePine(size, rng, { greens, snow, rim }));
  const far = stamps([18, 23, 28], ['#222a62', '#2a3470', '#354380', '#42528e'], 0.5, false);
  const mid = stamps([30, 38, 46], ['#122244', '#1a3254', '#244260', '#31566c'], 0.62, false);
  const near = stamps([48, 60, 72], [PAL.pineDark, PAL.pine, PAL.pineMid, PAL.pineHi], 0.72, true);
  const spots = [];
  for (let gy = ref(0, 190).y; gy < h + 40; gy += 13) {
    for (let gx = -10; gx < w + 10; gx += 19) {
      const x = gx + rng() * 17;
      const y = gy + rng() * 12;
      const rx = (x - CONFIG.core.x) * 2;
      const ry = (y - CONFIG.core.y) * 2;
      if (keepClear(rx, ry)) continue;
      const wave = Math.sin(x / 61 + Math.sin(y / 47) * 2) + Math.sin(y / 33 - x / 97);
      const band = ry < 330 ? 0.88 : wave > (ry > 780 ? 0.25 : -0.2) ? (ry > 780 ? 0.42 : 0.55) : 0.04;
      if (rng() > band) continue;
      const set = ry < 262 ? far : ry < 430 ? mid : near;
      spots.push({ x, y, stamp: set[rng() * set.length | 0] });
    }
  }
  spots.sort((a, b) => a.y - b.y);
  for (const { x, y, stamp } of spots) s.ctx.drawImage(stamp.image, Math.round(x - stamp.ax), Math.round(y - stamp.ay));
}

// Night falls off toward the edges so the lit plaza is the brightest thing.
function nightShade(s) {
  const c = ref(760, 540);
  s.ctx.save();
  s.ctx.globalCompositeOperation = 'source-atop';
  s.ctx.translate(c.x, c.y);
  s.ctx.scale(1, 0.62);
  const g = s.ctx.createRadialGradient(0, 0, 150, 0, 0, 640);
  g.addColorStop(0, 'rgba(40,36,130,0)');
  g.addColorStop(0.55, 'rgba(40,36,130,0.2)');
  g.addColorStop(1, 'rgba(24,24,100,0.42)');
  s.ctx.fillStyle = g;
  s.ctx.fillRect(-1400, -1800, 2800, 3600);
  s.ctx.restore();
}

// Soft warm light lying on the snow around lamps, windows and the tree.
function lightPools(s, pools) {
  for (const p of pools) {
    s.ctx.save();
    s.ctx.translate(p.x, p.y);
    s.ctx.scale(1, p.squash || 0.52);
    const g = s.ctx.createRadialGradient(0, 0, 0, 0, 0, p.r);
    const a = p.strength || 0.5;
    g.addColorStop(0, `rgba(255,186,100,${Math.min(0.9, a * 1.2)})`);
    g.addColorStop(0.5, `rgba(255,146,108,${a * 0.62})`);
    g.addColorStop(1, 'rgba(240,120,150,0)');
    s.ctx.fillStyle = g;
    s.ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
    s.ctx.restore();
  }
}

export function makeGround(rng, pools, shadows, keepClear) {
  const { w, h } = CONFIG.world;
  const s = createSurface(w, h);
  mountains(s, rng);
  snowfield(s, rng);
  forest(s, rng, keepClear);
  plazaAndLanes(s, rng);
  streams(s, rng);
  bridgeDeck(s, rng);
  rink(s, rng);
  ponds(s, rng);
  s.ctx.globalAlpha = 0.3;
  for (const sh of shadows) s.ellipse(sh.x + 3, sh.y + 1, sh.rx, sh.ry, '#33307a');
  s.ctx.globalAlpha = 1;
  nightShade(s);
  lightPools(s, pools);
  return s.canvas;
}
