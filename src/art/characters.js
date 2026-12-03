// Chibi villagers: big head, small body, about 36 art pixels tall.
// Frames are pre-rendered once: stand, blink, stepA, stepB.
import { createSurface, outline } from './painter.js';
import { PAL } from './palette.js';

export const CHIBI = { w: 28, h: 42, ax: 14, ay: 39 };

const SKIN = '#ffd9bd';
const SKIN_SHADE = '#eeb49c';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

// `hat`: false, true or 'santa', 'beanie', 'antlers'.
export function paintChibi(look, frame = 'stand') {
  const s = createSurface(CHIBI.w, CHIBI.h);
  const { hair, coat, legs = '#3a3560', style = 'short', hat = false, back = false,
    happy = false, scarf = null, side = false } = look;
  const cx = 14;
  const walking = frame === 'stepA' || frame === 'stepB';
  const lift = frame === 'stepA' ? [2, 0] : frame === 'stepB' ? [0, 2] : [0, 0];
  const bob = walking ? -1 : 0;
  const hy = 16 + bob;

  // Hair behind the body
  if (style === 'long') {
    s.ellipse(cx, hy + 4, 11, 11, shade(hair, 0.72));
    s.rect(cx - 10, hy + 3, 20, 11, shade(hair, 0.72));
  }
  if (style === 'twin') {
    for (const d of side ? [-1] : [-1, 1]) {
      s.ellipse(cx + d * 10.5, hy + 2, 3.5, 6, hair);
      s.ellipse(cx + d * 11, hy + 8, 2.5, 3.5, shade(hair, 0.8));
      s.rect(cx + d * 9 - 1, hy - 4, 3, 3, PAL.red);
    }
  }

  // Legs and boots
  if (side) {
    // Seen from the side the feet swing fore and aft; the far leg is darker.
    const reach = frame === 'stepA' ? 3 : frame === 'stepB' ? -3 : 0;
    [[-reach, shade(legs, 0.7), 1], [reach, legs, 0]].forEach(([dx, tone, far]) => {
      const x = cx - 1 + dx + (walking ? 0 : far * -2);
      s.rect(x, 32, 3, 6 - (dx < 0 ? 1 : 0), tone);
      s.rect(x, 37 - (dx < 0 ? 1 : 0), 5, 3, '#4a2530');
    });
  } else {
    [-4, 1].forEach((dx, n) => {
      s.rect(cx + dx, 32, 3, 6 - lift[n], legs);
      s.rect(cx + dx - (n ? 0 : 1), 37 - lift[n], 4, 3, '#4a2530');
    });
  }
  // Coat
  s.poly([[cx - 5, 25 + bob], [cx + 5, 25 + bob], [cx + 7, 34 + bob], [cx - 7, 34 + bob]], coat);
  s.rect(cx + 2, 26 + bob, 4, 8, shade(coat, 0.76));
  s.rect(cx - 7, 33 + bob, 14, 1, shade(coat, 0.6));
  // Arms
  const swing = frame === 'stepA' ? 1 : frame === 'stepB' ? -1 : 0;
  (side ? [] : [-1, 1]).forEach((d) => {
    const x = cx + d * 7 - 1;
    s.rect(x, 26 + bob + d * swing, 3, 6, shade(coat, d < 0 ? 1.08 : 0.82));
    s.rect(x, 32 + bob + d * swing, 3, 2, SKIN);
  });
  if (!back) {
    const front = side ? 4 : -1;     // the button strip turns with the body
    s.rect(cx + front, 27 + bob, 2, 7, '#fff2e8');
    s.px(cx + front + 1, 29 + bob, PAL.gold);
    s.px(cx + front + 1, 32 + bob, PAL.gold);
  }
  if (scarf) {
    s.rect(cx - 5, 24 + bob, 10, 3, scarf);
    s.rect(cx + (side ? -6 : 1), 26 + bob, 3, 5, shade(scarf, 0.82));
  }
  if (side) {                        // one arm, swinging across the body
    const x = cx - 2 + (frame === 'stepA' ? -2 : frame === 'stepB' ? 2 : 0);
    s.rect(x, 27 + bob, 3, 5, shade(coat, 1.12));
    s.rect(x, 32 + bob, 3, 2, SKIN);
  }

  // Head
  s.ellipse(cx, hy, 10, 9.5, back ? hair : SKIN);
  if (back) {
    s.ellipse(cx - 2, hy - 2, 6, 5, shade(hair, 1.18));
    if (style === 'long') s.rect(cx - 8, hy + 3, 16, 9, hair);
    for (let x = cx - 7; x < cx + 7; x += 4) s.rect(x, hy + 3, 1, 6, shade(hair, 0.75));
  } else if (side) {
    // Turned to the right: hair covers the back of the head, the face leads.
    s.poly([[cx - 10, hy - 1], [cx - 9, hy - 7], [cx - 4, hy - 10], [cx + 4, hy - 10], [cx + 9, hy - 7],
      [cx + 10, hy - 2], [cx + 7, hy - 3], [cx + 5, hy - 1], [cx + 2, hy - 4], [cx - 1, hy - 1]], hair);
    s.rect(cx - 10, hy - 3, 7, style === 'short' ? 8 : 12, hair);
    s.rect(cx - 4, hy - 3, 2, 5, shade(hair, 0.82));
    s.rect(cx - 6, hy - 8, 6, 2, shade(hair, 1.25));
    s.rect(cx - 4, hy + 2, 2, 3, SKIN_SHADE);     // ear
    for (const [x, wide] of [[cx + 1, 2], [cx + 7, 2]]) {
      if (frame === 'blink') s.rect(x, hy + 3, wide + 1, 1, PAL.outline);
      else {
        s.rect(x, hy + 1, wide, 4, '#3b1d33');
        s.px(x + 1, hy + 1, PAL.white);
        s.px(x + 1, hy + 4, '#a8485c');
      }
    }
    s.rect(cx - 1, hy + 5, 2, 1, '#f59a9a');
    if (happy) s.rect(cx + 4, hy + 5, 3, 2, '#8e2742');
    else s.rect(cx + 5, hy + 6, 2, 1, '#a8485c');
  } else {
    s.rect(cx + 6, hy, 3, 6, SKIN_SHADE);
    // Fringe and side locks
    s.poly([[cx - 10, hy - 1], [cx - 9, hy - 7], [cx - 4, hy - 10], [cx + 4, hy - 10], [cx + 9, hy - 7],
      [cx + 10, hy - 1], [cx + 7, hy - 3], [cx + 4, hy - 1], [cx + 1, hy - 4], [cx - 3, hy - 1],
      [cx - 6, hy - 3]], hair);
    s.rect(cx - 10, hy - 3, 3, style === 'short' ? 7 : 11, hair);
    s.rect(cx + 7, hy - 3, 3, style === 'short' ? 7 : 11, shade(hair, 0.82));
    s.rect(cx - 6, hy - 8, 6, 2, shade(hair, 1.25));
    // Face
    for (const x of [cx - 5, cx + 3]) {
      if (frame === 'blink') s.rect(x, hy + 3, 3, 1, PAL.outline);
      else {
        s.rect(x, hy + 1, 2, 4, '#3b1d33');
        s.px(x, hy + 1, PAL.white);
        s.px(x + 1, hy + 4, '#a8485c');
      }
    }
    s.rect(cx - 7, hy + 5, 2, 1, '#f59a9a');
    s.rect(cx + 5, hy + 5, 2, 1, '#f59a9a');
    if (happy) {
      s.rect(cx - 2, hy + 5, 4, 2, '#8e2742');
      s.rect(cx - 1, hy + 6, 2, 1, PAL.redHi);
    } else s.rect(cx - 1, hy + 6, 2, 1, '#a8485c');
  }

  const hatType = hat === true ? 'santa' : hat;
  if (hatType === 'beanie') {
    s.poly([[cx - 10, hy - 6], [cx - 8, hy - 11], [cx - 3, hy - 13], [cx + 3, hy - 13], [cx + 8, hy - 11],
      [cx + 10, hy - 6]], '#5a6fd0');
    s.rect(cx - 6, hy - 11, 5, 2, '#8296ea');
    s.rect(cx - 10, hy - 7, 20, 3, '#3f4fa0');
    for (let x = cx - 8; x < cx + 9; x += 4) s.rect(x, hy - 7, 1, 3, '#8296ea');
    s.ellipse(cx, hy - 13, 3, 2, PAL.white);
  }
  if (hatType === 'antlers') {
    for (const d of [-1, 1]) {
      s.rect(cx + d * 6 - 1, hy - 13, 2, 5, '#c08a50');
      s.rect(cx + d * 8 - 1, hy - 12, 3, 2, '#c08a50');
      s.rect(cx + d * 9 - 1, hy - 14, 2, 3, '#e0b074');
      s.rect(cx + d * 4 - 1, hy - 14, 2, 3, '#e0b074');
    }
    s.rect(cx - 8, hy - 9, 16, 2, PAL.red);
  }
  if (hatType === 'santa') {
    s.poly([[cx - 9, hy - 6], [cx - 4, hy - 13], [cx + 4, hy - 14], [cx + 11, hy - 8], [cx + 9, hy - 6]], PAL.red);
    s.poly([[cx + 4, hy - 14], [cx + 12, hy - 9], [cx + 12, hy - 5], [cx + 9, hy - 7]], PAL.redDark);
    s.rect(cx - 7, hy - 10, 6, 2, PAL.redHi);
    s.rect(cx - 10, hy - 7, 20, 3, PAL.snowHi);
    s.ellipse(cx + 12, hy - 3, 3, 3, PAL.white);
  }
  outline(s.canvas, [38, 18, 44], 255);
  return s.canvas;
}

export function makeChibi(look) {
  const frames = {};
  for (const name of ['stand', 'blink', 'stepA', 'stepB']) frames[name] = paintChibi(look, name);
  return frames;
}
