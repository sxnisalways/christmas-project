// Pixel-art Santa's sleigh with two flying reindeer (Phase 3 Step 4).
// Pre-rendered once at startup (2 animation frames) so runtime cost is one drawImage.
import { createSurface, outline } from './painter.js';
import { PAL } from './palette.js';

function paintReindeer(s, x, y, stride, rudolph) {
  // Body
  s.rect(x, y + 6, 13, 6, '#8a5a3c');
  s.rect(x + 2, y + 6, 9, 2, '#a8704a');
  // Neck & head
  s.rect(x + 10, y + 2, 4, 6, '#8a5a3c');
  s.rect(x + 12, y + 1, 6, 4, '#9a6644');
  // Red harness + gold bell
  s.rect(x + 9, y + 6, 2, 6, PAL.red);
  s.px(x + 11, y + 8, PAL.gold);
  // Antlers
  s.line(x + 13, y + 1, x + 11, y - 3, '#5c3a2e', 1);
  s.line(x + 15, y + 1, x + 17, y - 3, '#5c3a2e', 1);
  s.px(x + 10, y - 2, '#5c3a2e');
  s.px(x + 18, y - 2, '#5c3a2e');
  // Eye & nose
  s.px(x + 15, y + 2, PAL.outline);
  s.rect(x + 17, y + 3, 2, 2, rudolph ? PAL.redHi : PAL.woodDeep);
  // Tail
  s.rect(x - 2, y + 6, 2, 2, '#f7ece8');
  // Galloping legs (2-frame stride)
  if (stride === 0) {
    s.line(x + 2, y + 12, x - 2, y + 16, '#5c3a2e', 2);
    s.line(x + 5, y + 12, x + 3, y + 16, '#5c3a2e', 1);
    s.line(x + 10, y + 12, x + 14, y + 15, '#5c3a2e', 2);
    s.line(x + 12, y + 11, x + 17, y + 13, '#5c3a2e', 1);
  } else {
    s.line(x + 2, y + 12, x + 1, y + 17, '#5c3a2e', 2);
    s.line(x + 5, y + 12, x + 7, y + 16, '#5c3a2e', 1);
    s.line(x + 10, y + 12, x + 12, y + 17, '#5c3a2e', 2);
    s.line(x + 12, y + 12, x + 15, y + 16, '#5c3a2e', 1);
  }
}

function paintFrame(stride) {
  const s = createSurface(112, 34);
  const sy = 10;

  // Gold runners under sleigh
  s.rect(6, sy + 18, 36, 2, PAL.gold);
  s.rect(40, sy + 15, 3, 4, PAL.gold);
  s.rect(42, sy + 13, 2, 3, PAL.warmHi);
  s.rect(12, sy + 15, 2, 3, PAL.goldDark);
  s.rect(32, sy + 15, 2, 3, PAL.goldDark);

  // Gift sack at back of sleigh
  s.ellipse(14, sy + 7, 7, 6, '#9c623a');
  s.rect(9, sy + 3, 4, 4, PAL.blue);
  s.rect(11, sy + 3, 1, 4, PAL.gold);
  s.rect(14, sy + 2, 5, 5, PAL.leafHi);
  s.rect(16, sy + 2, 1, 5, PAL.redHi);

  // Santa sitting in sleigh
  s.rect(23, sy + 6, 10, 8, PAL.red);
  s.rect(25, sy + 6, 2, 8, PAL.white);
  s.rect(25, sy + 1, 6, 5, '#ffd9bd');       // face
  s.rect(25, sy + 4, 7, 4, PAL.white);       // beard
  s.px(29, sy + 2, PAL.outline);             // eye
  // Santa hat
  s.rect(24, sy, 8, 2, PAL.white);
  s.poly([[24, sy], [28, sy - 5], [31, sy]], PAL.red);
  s.rect(22, sy - 3, 2, 2, PAL.white);       // pom-pom
  // Waving arm
  s.line(30, sy + 7, 34, stride ? sy + 2 : sy + 4, PAL.red, 2);
  s.rect(34, stride ? sy + 1 : sy + 3, 2, 2, PAL.white);

  // Sleigh body (red with gold trim)
  s.poly([[6, sy + 7], [16, sy + 10], [34, sy + 10], [42, sy + 7], [38, sy + 16], [10, sy + 16]], PAL.red);
  s.rect(10, sy + 14, 28, 2, PAL.redDark);
  s.line(7, sy + 7, 16, sy + 10, PAL.gold, 1);
  s.line(16, sy + 10, 34, sy + 10, PAL.gold, 1);
  s.line(34, sy + 10, 42, sy + 7, PAL.gold, 1);

  // Reins connecting sleigh to both reindeer
  s.line(38, sy + 9, 60, sy + 8, PAL.gold, 1);
  s.line(60, sy + 8, 86, sy + 8, PAL.gold, 1);

  // Two reindeer (front one has glowing red nose)
  paintReindeer(s, 52, sy + (stride ? 1 : 0), stride, false);
  paintReindeer(s, 78, sy + (stride ? 0 : 1), 1 - stride, true);

  outline(s.canvas, [36, 22, 57], 255);
  return s.canvas;
}

export function makeSleighFrames() {
  return [paintFrame(0), paintFrame(1)];
}
