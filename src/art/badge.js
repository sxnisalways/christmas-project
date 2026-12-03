// The ✦ badge that marks an activity point: a gold sparkle on a night-blue disc.
import { createSurface } from './painter.js';
import { PAL } from './palette.js';

export const BADGE = { size: 15, half: 7 };

function paint(bright) {
  const s = createSurface(BADGE.size, BADGE.size);
  const c = BADGE.half;
  // Disc: dark outline, gold rim, blue middle
  for (let y = -c; y <= c; y++) {
    for (let x = -c; x <= c; x++) {
      const d = Math.hypot(x, y);
      if (d > 7.4) continue;
      s.px(c + x, c + y, d > 6.3 ? PAL.outline : d > 5.2 ? PAL.gold : '#2b2f86');
    }
  }
  // Four-pointed sparkle
  const star = bright ? PAL.white : PAL.warmHi;
  s.rect(c, c - 4, 1, 9, star);
  s.rect(c - 4, c, 9, 1, star);
  s.rect(c - 1, c - 1, 3, 3, star);
  if (bright) {
    for (const [x, y] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) s.px(c + x, c + y, PAL.gold);
  }
  return s.canvas;
}

const HALO = 5;   // how far the halo reaches past the badge, art px

function paintHalo() {
  const size = BADGE.size + HALO * 2;
  const s = createSurface(size, size);
  const c = BADGE.half + HALO;
  for (let y = -c; y <= c; y++) {
    for (let x = -c; x <= c; x++) {
      const d = Math.hypot(x, y);
      if (d > c + 0.4) continue;
      if (d > c - 2.4) s.px(c + x, c + y, PAL.gold);
      else if (d > 7.4) s.px(c + x, c + y, 'rgba(255,240,180,0.55)');
    }
  }
  return s.canvas;
}

export function createBadges(spots, still) {
  const halo = paintHalo();
  const frames = [paint(false), paint(true)];
  return {
    spots,
    // Badges that Pip is talking about: they blink with a gold halo.
    marked: [],
    // Drawn before the characters, so a badge never covers anyone.
    draw(g, left, top, time) {
      spots.forEach((spot, n) => {
        const marked = this.marked.includes(spot.id);
        // Marked badges blink together; with reduced motion the halo stays lit.
        const lit = marked && (still || time % 0.7 < 0.45);
        const phase = (time * 0.9 + n * 0.27) % 1;
        const lift = !still && !marked && phase < 0.5 ? 1 : 0;
        const image = frames[lit || (!still && !marked && phase < 0.18) ? 1 : 0];
        const x = spot.x - BADGE.half - left;
        const y = spot.y - BADGE.half - lift - top;
        if (lit) g.drawImage(halo, x - HALO, y - HALO);
        g.drawImage(image, x, y);
      });
    },
  };
}
