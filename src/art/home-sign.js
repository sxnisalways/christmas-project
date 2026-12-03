// Name board that marks the player's house. It is a separate sprite so the
// cottage art stays as it was. Anchor = the cottage's anchor.
import { createSurface, outline, makeArt } from './painter.js';
import { drawText, textWidth } from './font.js';
import { PAL } from './palette.js';

const TEXT = 'My Home';

// Icon for the button that goes home.
export function paintHomeIcon(canvas) {
  const s = createSurface(canvas.width, canvas.height);
  s.poly([[0, 6], [6.5, 0], [13, 6]], PAL.redHi);
  s.rect(2, 6, 9, 6, '#ffe7ae');
  s.rect(5, 8, 3, 4, PAL.woodDark);
  s.rect(9, 1, 2, 3, PAL.snowHi);
  canvas.getContext('2d').drawImage(s.canvas, 0, 0);
}

export function makeHomeSign() {
  const w = textWidth(TEXT) + 8;
  const s = createSurface(w + 4, 18);
  s.rect(2, 3, w, 13, PAL.gold);
  s.rect(3, 4, w - 2, 11, PAL.woodDeep);
  drawText(s, TEXT, 6, 6, PAL.warmHi);
  for (let x = 3; x < w; x += 5) s.ellipse(x + 1, 3, 3, 1.5, PAL.snowHi);
  outline(s.canvas);
  return makeArt(s, Math.round((w + 4) / 2), 44);
}
