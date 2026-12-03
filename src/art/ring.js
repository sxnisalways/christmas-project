// The gold ring under the user's own character, drawn in whole art pixels.
const RX = 13;
const RY = 5;
const PALETTES = {
  player: { rim: '#ffd35a', edge: '#a85f2a', glow: 'rgba(255,211,90,0.34)' },
  visitor: { rim: '#8ef2ff', edge: '#355c9e', glow: 'rgba(142,242,255,0.28)' },
};

export function paintRing(g, cx, cy, tone = 'player') {
  const colors = PALETTES[tone] || PALETTES.player;
  const inside = (x, y) => ((x + 0.5) / RX) ** 2 + (y / (RY + 0.5)) ** 2 <= 1;
  const rim = [];
  for (let y = -RY; y <= RY; y++) {
    for (let x = -RX; x < RX; x++) {
      if (!inside(x, y)) continue;
      if (inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1)) {
        g.fillStyle = colors.glow;
        g.fillRect(cx + x, cy + y, 1, 1);
      } else {
        rim.push([x, y]);
      }
    }
  }
  g.fillStyle = colors.edge;
  for (const [x, y] of rim) if (y >= 0) g.fillRect(cx + x, cy + y + 1, 1, 1);
  g.fillStyle = colors.rim;
  for (const [x, y] of rim) g.fillRect(cx + x, cy + y, 1, 1);
}
