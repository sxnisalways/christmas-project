// Pip, the guide: a tiny elf, noticeably smaller than the chibi people. Drawn on
// the same canvas size as them, feet on the same line, so the renderer can treat
// every character alike. The speech bubble on top marks Pip as someone who talks.
// Everything that must survive mirroring is drawn symmetrically around x = 14.
import { createSurface, outline } from './painter.js';
import { PAL } from './palette.js';
import { CHIBI } from './characters.js';

const SKIN = '#ffd9bd';
const SKIN_SHADE = '#eeb49c';
const HAIR = '#d97a35';
const TUNIC = '#3fae5a';
const TUNIC_DARK = '#2a7d45';

// `turn` moves the face 2 pixels to the right: Pip is looking that way.
// `mood` is 'normal' | 'happy' | 'lookUp'.
function paintElf({ turn = 0, blink = false, bubble = true, mood = 'normal' } = {}) {
  const s = createSurface(CHIBI.w, CHIBI.h);
  const cx = 14;
  const hy = 24;

  // Compact "?" bubble above Pip (omitted in photo mode)
  if (bubble) {
    s.rect(10, 1, 8, 8, PAL.white);
    s.rect(9, 2, 10, 6, PAL.white);
    s.rect(13, 9, 2, 2, PAL.white);
    // Crisp dark "?" glyph
    s.rect(12, 2, 4, 1, '#4a3a8a');
    s.px(15, 3, '#4a3a8a');
    s.rect(13, 4, 2, 1, '#4a3a8a');
    s.px(13, 5, '#4a3a8a');
    s.px(13, 7, '#4a3a8a');
  }

  // Striped stockings and curled shoes
  for (const d of [-1, 1]) {
    const x = d < 0 ? cx - 4 : cx + 1;
    for (let y = 35; y < 38; y++) s.rect(x, y, 3, 1, y % 2 ? PAL.red : PAL.snowHi);
    s.rect(d < 0 ? cx - 5 : cx + 1, 38, 4, 2, PAL.redDark);
    s.px(d < 0 ? cx - 6 : cx + 5, 37, PAL.redDark);
  }
  // Tunic, belt and collar
  s.poly([[cx - 4, 30], [cx + 4, 30], [cx + 6, 36], [cx - 6, 36]], TUNIC);
  s.rect(cx + 2, 31, 3, 5, TUNIC_DARK);
  s.rect(cx - 5, 33, 10, 1, '#4a2530');
  s.rect(cx - 1, 33, 2, 1, PAL.gold);
  for (const d of [-1, 1]) {
    if (mood === 'happy') {
      // Raised cheering arms
      s.rect(d < 0 ? cx - 8 : cx + 6, 29, 2, 3, TUNIC_DARK);
      s.rect(d < 0 ? cx - 9 : cx + 7, 27, 2, 2, SKIN);
    } else {
      s.rect(d < 0 ? cx - 7 : cx + 5, 31, 2, 3, TUNIC_DARK);
      s.rect(d < 0 ? cx - 7 : cx + 5, 34, 2, 2, SKIN);
    }
  }
  for (let x = cx - 5; x < cx + 5; x += 2) {
    s.rect(x, 30, 2, 1, PAL.red);
    s.px(x, 31, PAL.red);
  }

  // Pointed ears, then the head
  for (const d of [-1, 1]) {
    const ear = [[cx + d * 6, hy - 1], [cx + d * 12, hy - 4], [cx + d * 7, hy + 3]];
    s.poly(d < 0 ? ear.reverse() : ear, SKIN);
    s.rect(d < 0 ? cx - 9 : cx + 7, hy - 1, 2, 1, SKIN_SHADE);
  }
  s.ellipse(cx, hy, 8, 6.5, SKIN);
  s.rect(cx - 8, hy - 4, 16, 2, HAIR);
  for (const x of [cx - 6, cx - 2, cx + 3]) s.rect(x + turn, hy - 2, 2, 1, HAIR);
  s.rect(cx - 8, hy - 3, 2, 5, HAIR);
  s.rect(cx + 6, hy - 3, 2, 5, HAIR);

  // Face
  const eyeDy = mood === 'lookUp' ? -1 : 0;
  for (const x of [cx - 4, cx + 2]) {
    if (mood === 'happy') {
      // Cheerful curved eyes
      s.rect(x + turn, hy, 2, 1, '#3b1d33');
      s.px(x + turn - 1, hy + 1, '#3b1d33');
      s.px(x + turn + 2, hy + 1, '#3b1d33');
    } else if (blink) {
      s.rect(x + turn, hy + 1, 2, 1, PAL.outline);
    } else {
      s.rect(x + turn, hy - 1 + eyeDy, 2, 3, '#3b1d33');
      s.px(x + turn, hy - 1 + eyeDy, PAL.white);
    }
  }
  s.rect(cx - 6 + turn, hy + 3, 2, 1, '#f59a9a');
  s.rect(cx + 4 + turn, hy + 3, 2, 1, '#f59a9a');
  if (mood === 'happy') {
    s.rect(cx - 2 + turn, hy + 3, 4, 1, '#8e2742');
    s.rect(cx - 1 + turn, hy + 4, 2, 1, '#c84b62');
  } else {
    s.rect(cx - 1 + turn, hy + 3, 2, 1, '#8e2742');
  }

  // Hat: green cone with a bent tip and a gold bell, red brim
  s.poly([[cx - 8, hy - 5], [cx - 1, hy - 12], [cx + 3, hy - 12], [cx + 8, hy - 5]], TUNIC);
  s.poly([[cx + 2, hy - 12], [cx + 8, hy - 12], [cx + 12, hy - 8], [cx + 10, hy - 7], [cx + 6, hy - 10]],
    TUNIC_DARK);
  s.rect(cx - 2, hy - 9, 3, 1, '#6fd084');
  s.rect(cx + 9, hy - 8, 4, 4, PAL.gold);
  s.px(cx + 10, hy - 7, PAL.warmHi);
  s.rect(cx - 8, hy - 6, 16, 2, PAL.red);

  outline(s.canvas, [38, 18, 44], 255);
  return s.canvas;
}

export function makePipFrames({ bubble = true } = {}) {
  return {
    stand: paintElf({ bubble }),
    blink: paintElf({ blink: true, bubble }),
    look: paintElf({ turn: 2, bubble }),
    lookBlink: paintElf({ turn: 2, blink: true, bubble }),
    happy: paintElf({ mood: 'happy', bubble }),
    lookUp: paintElf({ mood: 'lookUp', bubble }),
  };
}
