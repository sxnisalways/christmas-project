// Where the player may walk. The grid is built once from the real sprites, so a
// moved or new object blocks the way without any hand-typed obstacle list.
//
// A cell is open when it is inside the plaza, a landing or the bridge deck, the
// player's feet would not touch any drawn object, and it is away from the tree
// ring, water, standing villagers, Pip, and the lines that strolling villagers
// walk. No step may cross the foot of a bridge rail: the rails are drawn above
// the ground, so feet could otherwise slip underneath them. Only cells connected
// to the starting spot are kept.
import { ref } from '../config.js';
import { bridgeGeometry, RAIL_SPANS } from './bridge.js';

export const CELL = 4;                       // art pixels
const FEET = { left: 6, right: 6, up: 2, down: 1 };
const OVERHEAD = ['light-string'];           // hangs above heads
const KEEP_AWAY = { x: 18, y: 11 };          // from a villager, art pixels
const RING_MARGIN = { x: 3, y: 2 };
const BODY = { half: 10, top: 36, hidden: 0.12 };
const HIDDEN = { x: 10, y: 20 };            // no walking close behind a standing villager
const BEHIND = { x: 20, y: 32 };             // no stopping just behind a villager
// `edge` is the share of the deck's width kept off each side. The walkable deck
// runs a little past the top end of the rails (`end` 1), so that their last
// pixels do not close the way off the bridge.
const DECK = { edge: 0.08, end: 1.08, steps: 12 };
const FAR_BANK = 0.05;                       // along the bridge: this low is across it
const PLAZA_SIDE = 1.4;                      // and this far past its top is back on the plaza

function inPolygon(x, y, pts) {
  let inside = false;
  for (let n = 0, m = pts.length - 1; n < pts.length; m = n++) {
    const a = pts[n];
    const b = pts[m];
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

// Distance from a point to a segment, in units of the KEEP_AWAY oval.
function crowding(x, y, a, b) {
  const px = (x - a.x) / KEEP_AWAY.x;
  const py = (y - a.y) / KEEP_AWAY.y;
  const vx = (b.x - a.x) / KEEP_AWAY.x;
  const vy = (b.y - a.y) / KEEP_AWAY.y;
  const t = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - vx * t, py - vy * t);
}

// The walkable part of the bridge deck, following the arch.
function deckOutline() {
  const bridge = bridgeGeometry();
  const side = (k) => Array.from({ length: DECK.steps + 1 }, (_, n) => bridge.point(DECK.end * n / DECK.steps, k));
  return [...side(DECK.edge), ...side(1 - DECK.edge).reverse()].map(([x, y]) => ({ x, y }));
}

// The lines on the ground under both bridge rails, one piece per span.
function railFeet() {
  const bridge = bridgeGeometry();
  const at = (n, k) => {
    const [x, y] = bridge.point(n / RAIL_SPANS, k);
    return { x, y };
  };
  return [0, 1].flatMap((k) => Array.from({ length: RAIL_SPANS }, (_, n) => [at(n, k), at(n + 1, k)]));
}

// Which side of the line a-b the point c is on.
const sideOf = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));

const crosses = (a, b, c, d) => sideOf(a, b, c) * sideOf(a, b, d) <= 0
  && sideOf(c, d, a) * sideOf(c, d, b) <= 0
  && Math.max(a.x, b.x) >= Math.min(c.x, d.x) && Math.max(c.x, d.x) >= Math.min(a.x, b.x);

// One bit per pixel of the area: is anything drawn there?
function drawnPixels(objects, box, skip = []) {
  const canvas = document.createElement('canvas');
  canvas.width = box.w;
  canvas.height = box.h;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  for (const o of objects) {
    if (!OVERHEAD.includes(o.id) && !skip.includes(o.id)) g.drawImage(o.image, o.x - box.x, o.y - box.y);
  }
  const data = g.getImageData(0, 0, box.w, box.h).data;
  return (x, y) => data[((y - box.y) * box.w + (x - box.x)) * 4 + 3] > 40;
}

export function createWalkMap({ objects, layout, start }) {
  const [plaza, ...landings] = [layout.PLAZA, ...layout.LANDINGS]
    .map((area) => area.map(([x, y]) => ref(x, y)));
  const deck = deckOutline();
  const every = [plaza, ...landings, deck].flat();
  // The grid is lined up on the plaza, so adding ground elsewhere does not move
  // the cells that were already there.
  const lineUp = (axis) => {
    const base = Math.floor(Math.min(...plaza.map((p) => p[axis])));
    const low = Math.min(...every.map((p) => p[axis]));
    return base - Math.max(0, Math.ceil((base - low) / CELL)) * CELL;
  };
  const x0 = lineUp('x');
  const y0 = lineUp('y');
  const cols = Math.ceil((Math.max(...every.map((p) => p.x)) - x0) / CELL) + 1;
  const rows = Math.ceil((Math.max(...every.map((p) => p.y)) - y0) / CELL) + 1;
  const box = { x: x0 - 12, y: y0 - 8, w: cols * CELL + 24, h: rows * CELL + 16 };
  const drawn = drawnPixels(objects, box);
  // On the deck the rails are no obstacle: the deck outline keeps feet inside them.
  const drawnOnDeck = drawnPixels(objects, box, ['bridge-rail']);

  const ring = layout.TREE.ring;
  const tree = ref(ring.x, ring.y);
  const villagers = [...layout.PEOPLE.filter((p) => p.mode !== 'skate'), layout.PIP].map((p) => {
    const a = ref(p.at[0], p.at[1]);
    return [a, p.to ? ref(p.to[0], p.to[1]) : a];     // same point: stands still
  });

  const clear = (x, y) => {
    const onDeck = inPolygon(x, y, deck);
    if (!onDeck && ![plaza, ...landings].some((area) => inPolygon(x, y, area))) return false;
    const blocked = onDeck ? drawnOnDeck : drawn;
    if (((x - tree.x) / (ring.rx / 2 + RING_MARGIN.x)) ** 2
      + ((y - tree.y) / (ring.ry / 2 + RING_MARGIN.y)) ** 2 < 1) return false;
    if (villagers.some(([a, b]) => crowding(x, y, a, b) < 1)) return false;
    // Passing close behind a standing villager would look like walking through them.
    if (villagers.some(([a, b]) => a === b && Math.abs(a.x - x) < HIDDEN.x && y <= a.y && a.y - y < HIDDEN.y)) return false;
    for (let dy = -FEET.up; dy <= FEET.down; dy++) {
      for (let dx = -FEET.left; dx <= FEET.right; dx++) {
        if (blocked(Math.round(x) + dx, Math.round(y) + dy)) return false;
      }
    }
    return true;
  };

  const scratch = document.createElement('canvas');
  scratch.width = BODY.half * 2;
  scratch.height = BODY.top;

  const centre = (cell) => ({ x: x0 + (cell % cols) * CELL, y: y0 + Math.floor(cell / cols) * CELL });
  const rails = railFeet();
  const throughRail = (a, b) => rails.some(([c, d]) => crosses(a, b, c, d));
  const free = new Uint8Array(cols * rows);
  for (let n = 0; n < free.length; n++) {
    const p = centre(n);
    free[n] = clear(p.x, p.y) ? 1 : 0;
  }

  const cellAt = (x, y) => {
    const c = Math.round((x - x0) / CELL);
    const r = Math.round((y - y0) / CELL);
    return c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c;
  };

  // Eight ways; a diagonal may not cut a blocked corner.
  const neighbours = (n, open) => {
    const c = n % cols;
    const r = Math.floor(n / cols);
    const out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if ((!dr && !dc) || c + dc < 0 || c + dc >= cols || r + dr < 0 || r + dr >= rows) continue;
        const m = n + dr * cols + dc;
        if (!open[m] || (dr && dc && (!open[n + dc] || !open[n + dr * cols]))) continue;
        if (throughRail(centre(n), centre(m))) continue;
        out.push([m, dr && dc ? 1.414 : 1]);
      }
    }
    return out;
  };

  const open = new Uint8Array(cols * rows);
  const home = cellAt(start.x, start.y);
  if (home < 0 || !free[home]) throw new Error('The player does not start on open ground');
  const queue = [home];
  open[home] = 1;
  while (queue.length) {
    for (const [m] of neighbours(queue.pop(), free)) {
      if (!open[m]) { open[m] = 1; queue.push(m); }
    }
  }
  const cells = [];
  open.forEach((v, n) => { if (v) cells.push(n); });

  const walkable = (x, y) => {
    const n = cellAt(x, y);
    return n >= 0 && open[n] === 1;
  };

  // True when the straight line between two points stays on open cells.
  const straight = (a, b) => {
    if (throughRail(a, b)) return false;
    // Fine samples, so a line cannot slip past the corner of a blocked cell.
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
    for (let s = 1; s < steps; s++) {
      if (!walkable(a.x + (b.x - a.x) * s / steps, a.y + (b.y - a.y) * s / steps)) return false;
    }
    return true;
  };

  // A place worth stopping at: little of the character is hidden by nearer
  // objects, and no standing villager is right in front.
  const nearer = new Map();      // cell -> answer
  function restable(p) {
    const n = cellAt(p.x, p.y);
    if (!nearer.has(n)) {
      const x = Math.round(p.x) - BODY.half;
      const y = Math.round(p.y) - BODY.top;
      const g = scratch.getContext('2d', { willReadFrequently: true });
      g.clearRect(0, 0, scratch.width, scratch.height);
      for (const o of objects) {
        if (o.depth > p.y + 0.5 && !OVERHEAD.includes(o.id)) g.drawImage(o.image, o.x - x, o.y - y);
      }
      const data = g.getImageData(0, 0, scratch.width, scratch.height).data;
      let covered = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) covered += 1;
      const behind = villagers.some(([a, b]) => a === b && Math.abs(a.x - p.x) < BEHIND.x
        && a.y > p.y && a.y - p.y < BEHIND.y);
      nearer.set(n, !behind && covered / (data.length / 4) <= BODY.hidden);
    }
    return nearer.get(n);
  }

  // A* over the grid, then corners that can be walked straight are removed.
  function path(from, to) {
    const a = cellAt(from.x, from.y);
    const b = cellAt(to.x, to.y);
    if (a < 0 || b < 0 || !open[a] || !open[b]) return null;
    const guess = (n) => Math.hypot((n % cols) - (b % cols), Math.floor(n / cols) - Math.floor(b / cols));
    const cost = new Map([[a, 0]]);
    const came = new Map();
    const todo = new Map([[a, guess(a)]]);
    while (todo.size) {
      let n = -1;
      let best = Infinity;
      for (const [m, score] of todo) if (score < best) { best = score; n = m; }
      if (n === b) break;
      todo.delete(n);
      for (const [m, step] of neighbours(n, open)) {
        const next = cost.get(n) + step;
        if (next < (cost.has(m) ? cost.get(m) : Infinity)) {
          cost.set(m, next);
          came.set(m, n);
          todo.set(m, next + guess(m));
        }
      }
    }
    if (a !== b && !came.has(b)) return null;
    const trail = [b];
    while (trail[0] !== a) trail.unshift(came.get(trail[0]));
    const points = trail.map(centre);
    points[0] = { x: from.x, y: from.y };
    const short = [];
    let anchor = 0;
    for (let n = 2; n < points.length; n++) {
      if (!straight(points[anchor], points[n])) {
        anchor = n - 1;
        short.push(points[anchor]);
      }
    }
    if (points.length > 1) short.push(points[points.length - 1]);
    return short;
  }

  // The ground at the two ends of the bridge, for trips across it. `along` says
  // how far a point is from the low end (0) to the top end (1). Which of these
  // cells are good to rest on is checked only when a trip picks one, to keep
  // loading quick.
  const [low, top] = [0, 1].map((t) => {
    const [x, y] = bridgeGeometry().point(t, 0.5);
    return { x, y };
  });
  const along = (p) => ((p.x - low.x) * (top.x - low.x) + (p.y - low.y) * (top.y - low.y))
    / ((top.x - low.x) ** 2 + (top.y - low.y) ** 2);
  const centres = cells.map(centre);
  const bridge = {
    along,
    farSide: centres.filter((p) => along(p) <= FAR_BANK),
    nearSide: centres.filter((p) => along(p) >= PLAZA_SIDE),
  };

  return { walkable, restable, path, cells, centre, bridge, size: cells.length };
}
