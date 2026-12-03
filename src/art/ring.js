// The gold ring under the user's own character, drawn in whole art pixels.
const RX = 13;
const RY = 5;
const GOLD = '#ffd35a';
const EDGE = '#a85f2a';                 // keeps the ring readable on pale snow
const GLOW = 'rgba(255,211,90,0.34)';

export function paintRing(g, cx, cy) {
  const inside = (x, y) => ((x + 0.5) / RX) ** 2 + (y / (RY + 0.5)) ** 2 <= 1;
  const rim = [];
  for (let y = -RY; y <= RY; y++) {
    for (let x = -RX; x < RX; x++) {
      if (!inside(x, y)) continue;
      if (inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1)) {
        g.fillStyle = GLOW;
        g.fillRect(cx + x, cy + y, 1, 1);
      } else {
        rim.push([x, y]);
      }
    }
  }
  g.fillStyle = EDGE;
  for (const [x, y] of rim) if (y >= 0) g.fillRect(cx + x, cy + y + 1, 1, 1);
  g.fillStyle = GOLD;
  for (const [x, y] of rim) g.fillRect(cx + x, cy + y, 1, 1);
}
