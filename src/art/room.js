// The player's bedroom, drawn in the same isometric pixel style as the village.
// (u, v) are floor distances from the back corner: u runs down to the right
// along the right wall, v down to the left along the left wall; z is height.
import { createSurface, outline, createRng } from './painter.js';
import { PAL, BULBS } from './palette.js';
import { makePine } from './trees.js';
import { makeGift } from './props.js';

export const ROOM = { w: 232, h: 180 };
const CX = 116;
const TOP = 62;
const SIZE = 112;     // floor edge
const WALL = 56;      // wall height
const iso = (u, v, z = 0) => [CX + u - v, TOP + (u + v) / 2 - z];

// Where things are, in room art pixels. The UI uses WARDROBE for taps.
export const WARDROBE_BOX = { x: 180, y: 38, w: 40, h: 72 };
export const PLAYER_SPOT = { x: 136, y: 143 };
const WINDOW = { v0: 58, v1: 88, z0: 32, z1: 53 };
const FIRE = { u0: 26, u1: 58 };
const TREE = { u: 14, v: 16 };

function box(s, u, v, du, dv, z, h, top, left, right) {
  const p = (a, b, c) => iso(a, b, c);
  s.poly([p(u, v + dv, z), p(u + du, v + dv, z), p(u + du, v + dv, z + h), p(u, v + dv, z + h)], left);
  s.poly([p(u + du, v, z), p(u + du, v + dv, z), p(u + du, v + dv, z + h), p(u + du, v, z + h)], right);
  s.poly([p(u, v, z + h), p(u + du, v, z + h), p(u + du, v + dv, z + h), p(u, v + dv, z + h)], top);
}

// A flat panel lying on the left (u = 0) or right (v = 0) wall.
const onLeft = (s, v0, v1, z0, z1, c) => s.poly([iso(0, v0, z0), iso(0, v1, z0), iso(0, v1, z1), iso(0, v0, z1)], c);
const onRight = (s, u0, u1, z0, z1, c) => s.poly([iso(u0, 0, z0), iso(u1, 0, z0), iso(u1, 0, z1), iso(u0, 0, z1)], c);

function paintShell(s) {
  // Walls: warm wallpaper stripes above wooden panelling
  onLeft(s, 0, SIZE, 0, WALL, '#9a5560');
  onRight(s, 0, SIZE, 0, WALL, '#b0646a');
  for (let a = 6; a < SIZE; a += 10) {
    onLeft(s, a, a + 3, 18, WALL, '#8c4b59');
    onRight(s, a, a + 3, 18, WALL, '#a25a63');
  }
  onLeft(s, 0, SIZE, 0, 18, PAL.woodDark);
  onRight(s, 0, SIZE, 0, 18, PAL.wood);
  onLeft(s, 0, SIZE, 17, 19, PAL.woodLight);
  onRight(s, 0, SIZE, 17, 19, PAL.woodLight);
  onLeft(s, 0, SIZE, WALL, WALL + 4, PAL.woodDeep);
  onRight(s, 0, SIZE, WALL, WALL + 4, PAL.woodDeep);
  s.rect(CX, TOP - WALL - 2, 1, WALL + 2, PAL.woodDeep);
  // Plank floor
  s.poly([iso(0, 0), iso(SIZE, 0), iso(SIZE, SIZE), iso(0, SIZE)], '#a8663f');
  for (let v = 0; v < SIZE; v += 10) {
    const [ax, ay] = iso(0, v);
    const [bx, by] = iso(SIZE, v);
    s.line(ax, ay, bx, by, '#8d4f38');
    for (let u = (v % 20 ? 22 : 8); u < SIZE; u += 38) {
      const [cx, cy] = iso(u, v);
      const [dx, dy] = iso(u, v + 10);
      s.line(cx, cy, dx, dy, '#8d4f38');
    }
  }
  box(s, 0, SIZE, SIZE, 3, -5, 5, PAL.woodLight, PAL.woodDeep, PAL.woodDeep);
  box(s, SIZE, 0, 3, SIZE, -5, 5, PAL.woodLight, PAL.woodDeep, PAL.woodDark);
  // Round rug
  const [rx, ry] = iso(68, 66);
  s.ellipse(rx, ry, 52, 26, '#8e2742');
  s.ellipse(rx, ry, 47, 23, PAL.snowHi);
  s.ellipse(rx, ry, 43, 21, PAL.red);
  s.ellipse(rx, ry, 30, 14, '#2f8f5c');
  s.ellipse(rx, ry, 26, 12, PAL.red);
}

// Window glass is repainted every frame (snow); this is its still frame.
function paintWindowFrame(s) {
  const { v0, v1, z0, z1 } = WINDOW;
  onLeft(s, v0 - 3, v1 + 3, z0 - 3, z1 + 3, PAL.woodDeep);
  onLeft(s, v0 - 1, v1 + 1, z0 - 1, z1 + 1, PAL.woodLight);
  onLeft(s, v0, v1, z0, z1, PAL.skyMid);
  onLeft(s, v0, v1, z0, z0 + 4, PAL.snowMid);
}

function paintRightWall(s, rng) {
  // Fireplace with stockings and a wreath above
  const { u0, u1 } = FIRE;
  box(s, u0, 0, u1 - u0, 9, 0, 28, PAL.plaster, PAL.stone, PAL.stoneDark);
  for (let z = 6; z < 26; z += 7) {
    const [ax, ay] = iso(u0, 9, z);
    const [bx, by] = iso(u1, 9, z);
    s.line(ax, ay, bx, by, PAL.stoneDark);
  }
  s.poly([iso(u0 + 7, 9, 0), iso(u1 - 7, 9, 0), iso(u1 - 7, 9, 18), iso(u0 + 7, 9, 18)], '#1c1030');
  box(s, u0 - 3, 0, u1 - u0 + 6, 12, 28, 4, PAL.woodLight, PAL.woodDark, PAL.woodDeep);
  [[u0 + 2, PAL.red], [u1 - 6, '#2f8f5c']].forEach(([u, c]) => {
    const [x, y] = iso(u, 12, 28);
    s.rect(x, y + 1, 5, 9, c);
    s.rect(x, y + 8, 8, 4, c);
    s.rect(x - 1, y, 7, 3, PAL.snowHi);
  });
  const [wx, wy] = iso((u0 + u1) / 2, 0, 45);
  s.ellipse(wx, wy, 8, 8, PAL.leaf);
  s.ellipse(wx - 1, wy - 1, 7, 7, PAL.leafMid);
  s.ellipse(wx, wy, 4, 4, '#a25a63');
  for (let n = 0; n < 7; n++) s.rect(wx + Math.cos(n) * 6, wy + Math.sin(n) * 6, 2, 2, PAL.redHi);
  s.rect(wx - 3, wy + 6, 7, 3, PAL.red);

  // Wardrobe: the way into the outfit window
  box(s, 72, 0, 32, 14, 0, 50, PAL.woodLight, PAL.wood, PAL.woodDark);
  const front = (a, b, z0, z1, c) => s.poly([iso(a, 14, z0), iso(b, 14, z0), iso(b, 14, z1), iso(a, 14, z1)], c);
  front(75, 87, 6, 46, PAL.woodLight);
  front(89, 101, 6, 46, PAL.woodLight);
  front(78, 84, 18, 42, '#bfe0ff');       // mirror
  front(79, 81, 24, 40, PAL.white);
  for (const u of [86, 90]) {
    const [x, y] = iso(u, 14, 24);
    s.rect(x - 1, y - 1, 2, 3, PAL.gold);
  }
  box(s, 70, 0, 36, 16, 50, 4, PAL.woodLight, PAL.woodDark, PAL.woodDeep);
  const [hx, hy] = iso(88, 8, 54);        // hat box on top
  s.rect(hx - 6, hy - 7, 13, 7, PAL.red);
  s.rect(hx - 7, hy - 9, 15, 3, PAL.redHi);
  s.rect(hx - 1, hy - 9, 3, 9, PAL.gold);
  s.clumps(hx - 12, hy + 12, hx - 8, hy + 12, 1.5, PAL.leafMid, rng);
}

function paintBed(s) {
  // Night stand and lamp
  box(s, 3, 34, 14, 13, 0, 14, PAL.woodLight, PAL.wood, PAL.woodDark);
  const [lx, ly] = iso(10, 40, 14);
  s.rect(lx - 1, ly - 8, 2, 8, PAL.goldDark);
  s.poly([[lx - 6, ly - 8], [lx + 6, ly - 8], [lx + 3, ly - 16], [lx - 3, ly - 16]], PAL.warmHi);
  // Bed: headboard against the left wall
  box(s, 1, 54, 5, 44, 0, 30, PAL.woodLight, PAL.wood, PAL.woodDark);
  box(s, 6, 55, 54, 42, 0, 8, PAL.wood, PAL.woodDark, PAL.woodDeep);
  box(s, 6, 56, 52, 40, 8, 6, PAL.snowHi, PAL.snowMid, PAL.snowShade);
  box(s, 9, 62, 12, 28, 14, 4, PAL.white, PAL.snow, PAL.snowMid);
  box(s, 25, 55, 34, 42, 9, 7, PAL.red, PAL.redDark, '#7a2038');
  box(s, 25, 55, 5, 42, 16, 1, PAL.snowHi, PAL.snow, PAL.snow);
  for (let u = 36; u < 56; u += 10) {
    for (let v = 62; v < 94; v += 11) {
      const [x, y] = iso(u + (v % 2) * 4, v, 16);
      s.rect(x - 2, y, 5, 1, PAL.snowHi);
      s.rect(x, y - 2, 1, 5, PAL.snowHi);
    }
  }
  box(s, 60, 54, 4, 44, 0, 16, PAL.woodLight, PAL.wood, PAL.woodDark);
}

function paintTreeAndGifts(s, rng) {
  const pine = makePine(56, rng, { snow: 0 });
  const [tx, ty] = iso(TREE.u, TREE.v);
  s.ctx.drawImage(pine.image, Math.round(tx - pine.ax), Math.round(ty - pine.ay));
  const bulbs = [[0, -44], [-5, -34], [6, -30], [-9, -22], [2, -20], [10, -17], [-12, -9], [-2, -10], [8, -7]]
    .map(([x, y], n) => ({ x: Math.round(tx + x), y: Math.round(ty + y), color: BULBS[n % BULBS.length] }));
  s.rect(tx - 1, ty - 58, 3, 7, PAL.gold);
  s.rect(tx - 3, ty - 56, 7, 3, PAL.gold);
  s.rect(tx, ty - 55, 1, 1, PAL.white);
  for (const [u, v, size, color, ribbon] of [[24, 18, 10, PAL.blue, PAL.gold], [14, 28, 8, PAL.red, PAL.snowHi],
    [100, 30, 12, '#2f8f5c', PAL.red]]) {
    const gift = makeGift(size, color, ribbon);
    const [x, y] = iso(u, v);
    s.ctx.drawImage(gift.image, Math.round(x - gift.ax), Math.round(y - gift.ay));
  }
  return bulbs;
}

function glow(g, x, y, r, strength) {
  const paint = g.createRadialGradient(x, y, 0, x, y, r);
  paint.addColorStop(0, `rgba(255,180,90,${strength})`);
  paint.addColorStop(1, 'rgba(255,180,90,0)');
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = paint;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over';
}

export function createRoom() {
  const rng = createRng(2512);
  const shell = createSurface(ROOM.w, ROOM.h);
  paintShell(shell);
  paintWindowFrame(shell);
  const furniture = createSurface(ROOM.w, ROOM.h);
  paintRightWall(furniture, rng);
  paintBed(furniture);
  const bulbs = paintTreeAndGifts(furniture, rng);
  outline(furniture.canvas);

  const still = createSurface(ROOM.w, ROOM.h);
  still.ctx.drawImage(shell.canvas, 0, 0);
  still.ctx.drawImage(furniture.canvas, 0, 0);

  const flakes = Array.from({ length: 14 }, () => ({ v: rng(), z: rng(), speed: 0.12 + rng() * 0.14 }));
  const { v0, v1, z0, z1 } = WINDOW;

  // `g` is a context of size ROOM; `player` is the real player object.
  return function drawRoom(g, player, time) {
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, ROOM.w, ROOM.h);
    g.drawImage(still.canvas, 0, 0);

    // Snow outside, then the window bars over it
    for (const f of flakes) {
      const fall = (f.z + time * f.speed) % 1;
      const v = v0 + 2 + f.v * (v1 - v0 - 3);
      const [x, y] = iso(0, v, z1 - 2 - fall * (z1 - z0 - 3));
      g.fillStyle = PAL.snowHi;
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    const quad = (pts) => {
      g.fillStyle = PAL.woodLight;
      g.beginPath();
      pts.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
    };
    const mid = (v0 + v1) / 2;
    quad([iso(0, mid - 1, z0), iso(0, mid + 1, z0), iso(0, mid + 1, z1), iso(0, mid - 1, z1)]);
    quad([iso(0, v0, 42), iso(0, v1, 42), iso(0, v1, 44), iso(0, v0, 44)]);

    // Fire
    const [fx, fy] = iso((FIRE.u0 + FIRE.u1) / 2, 9, 1);
    const beat = Math.floor(time * 7);
    [[-6, 7, PAL.warmLow], [0, 12, PAL.warmLow], [6, 8, PAL.warmLow], [-2, 8, PAL.warm], [3, 6, PAL.warm],
      [0, 4, PAL.warmHi]].forEach(([dx, tall, color], n) => {
      const high = tall + ((beat + n * 3) % 4) - 1;
      g.fillStyle = color;
      g.fillRect(Math.round(fx + dx - 2), Math.round(fy - high + dx / 2), 4, high);
    });
    glow(g, fx, fy - 4, 38, 0.22 + (beat % 3) * 0.02);
    const [lx, ly] = iso(10, 40, 26);
    glow(g, lx, ly, 30, 0.2);

    bulbs.forEach((b, n) => {
      g.fillStyle = (Math.floor(time * 2) + n) % 4 ? b.color : PAL.white;
      g.fillRect(b.x, b.y, 2, 2);
    });

    // The player, with the same contact shadow as in the village
    const { size } = player;
    const { x, y } = PLAYER_SPOT;
    g.fillStyle = 'rgba(40,16,60,0.35)';
    g.fillRect(x - 7, y - 1, 14, 3);
    g.fillRect(x - 5, y - 2, 10, 5);
    g.drawImage(player.frames[player.frame], x - size.ax, y - size.ay);
  };
}
