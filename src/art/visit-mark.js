// The small sign over the character's head while it stops to look at something.
// Deliberately unlike the round activity badge: this one cannot be tapped.
import { createSurface, outline } from './painter.js';
import { PAL } from './palette.js';

export function paintVisitMark() {
  const s = createSurface(13, 14);
  s.rect(2, 1, 9, 9, PAL.white);
  s.rect(1, 2, 11, 7, PAL.white);
  s.rect(5, 10, 3, 1, PAL.white);
  s.px(6, 11, PAL.white);
  // Four-pointed sparkle
  s.rect(6, 2, 1, 7, '#e0932f');
  s.rect(3, 5, 7, 1, '#e0932f');
  s.rect(5, 4, 3, 3, PAL.gold);
  outline(s.canvas, [38, 18, 44], 255);
  return s.canvas;
}
