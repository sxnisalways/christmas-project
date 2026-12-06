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

// `hat`: false, true or 'santa', 'beanie', 'antlers', 'elf', 'crown', 'beret', 'bear', 'cat', 'earmuffs'.
export function paintChibi(look, frame = 'stand') {
  const s = createSurface(CHIBI.w, CHIBI.h);
  const { hair, coat, legs = '#3a3560', style = 'short', hat = false, back = false,
    happy = false, scarf = null, side = false, acc = null } = look;
  const cx = 14;
  const walking = frame === 'stepA' || frame === 'stepB';
  const lift = frame === 'stepA' ? [2, 0] : frame === 'stepB' ? [0, 2] : [0, 0];
  const bob = walking ? -1 : 0;
  const hy = 16 + bob;
  const hatType = hat === true ? 'santa' : hat;
  const fullHat = ['santa', 'beanie', 'elf', 'beret'].includes(hatType);

  // Angel wings behind coat & hair
  if (acc === 'wings') {
    if (side) {
      s.poly([[cx - 4, 25 + bob], [cx - 11, 22 + bob], [cx - 12, 27 + bob], [cx - 8, 31 + bob], [cx - 4, 29 + bob]], '#f5f2ff');
      s.rect(cx - 10, 24 + bob, 4, 2, PAL.white);
      s.rect(cx - 9, 28 + bob, 4, 2, '#cbd8ff');
    } else {
      for (const d of [-1, 1]) {
        s.poly([[cx + d * 4, 25 + bob], [cx + d * 11, 22 + bob], [cx + d * 12, 27 + bob],
          [cx + d * 9, 31 + bob], [cx + d * 4, 29 + bob]], '#f5f2ff');
        s.rect(cx + d * 8 - (d < 0 ? 2 : 0), 24 + bob, 3, 2, PAL.white);
        s.rect(cx + d * 7 - (d < 0 ? 1 : 0), 28 + bob, 3, 2, '#cbd8ff');
      }
    }
  }

  // Hair behind the body
  if (style === 'long') {
    s.ellipse(cx, hy + 4, 11, 11, shade(hair, 0.72));
    s.rect(cx - 10, hy + 3, 20, 11, shade(hair, 0.72));
  } else if (style === 'bob') {
    s.ellipse(cx, hy + 2, 10.5, 9, shade(hair, 0.72));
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
  if (acc === 'bell' && !back) {
    const bx = side ? cx + 3 : cx - 1;
    s.rect(bx, 25 + bob, 3, 3, PAL.gold);
    s.px(bx, 25 + bob, '#fff6c8');
    s.px(bx + 1, 27 + bob, '#9a5a18');
  }
  if (side) {                        // one arm, swinging across the body
    const x = cx - 2 + (frame === 'stepA' ? -2 : frame === 'stepB' ? 2 : 0);
    s.rect(x, 27 + bob, 3, 5, shade(coat, 1.12));
    s.rect(x, 32 + bob, 3, 2, SKIN);
  }

  // Hair bun (hidden if wearing a full cap)
  if (style === 'bun' && !fullHat) {
    if (side) s.ellipse(cx - 9, hy - 6, 3.5, 3, shade(hair, 0.9));
    else {
      s.ellipse(cx, hy - 11, 4, 3, shade(hair, 0.9));
      s.rect(cx - 2, hy - 13, 3, 1, shade(hair, 1.25));
    }
  }

  // Head
  s.ellipse(cx, hy, 10, 9.5, back ? hair : SKIN);
  if (back) {
    s.ellipse(cx - 2, hy - 2, 6, 5, shade(hair, 1.18));
    if (style === 'long') s.rect(cx - 8, hy + 3, 16, 9, hair);
    else if (style === 'bob') s.ellipse(cx, hy + 3, 9, 6, hair);
    for (let x = cx - 7; x < cx + 7; x += 4) s.rect(x, hy + 3, 1, 6, shade(hair, 0.75));
  } else if (side) {
    // Turned to the right: hair covers the back of the head, the face leads.
    s.poly([[cx - 10, hy - 1], [cx - 9, hy - 7], [cx - 4, hy - 10], [cx + 4, hy - 10], [cx + 9, hy - 7],
      [cx + 10, hy - 2], [cx + 7, hy - 3], [cx + 5, hy - 1], [cx + 2, hy - 4], [cx - 1, hy - 1]], hair);
    s.rect(cx - 10, hy - 3, 7, style === 'short' || style === 'bun' ? 8 : style === 'bob' ? 10 : 12, hair);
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
    if (acc === 'blush') s.rect(cx - 1, hy + 4, 3, 2, '#f26f8a');
    else s.rect(cx - 1, hy + 5, 2, 1, '#f59a9a');
    if (happy) s.rect(cx + 4, hy + 5, 3, 2, '#8e2742');
    else s.rect(cx + 5, hy + 6, 2, 1, '#a8485c');
  } else {
    s.rect(cx + 6, hy, 3, 6, SKIN_SHADE);
    // Fringe and side locks
    s.poly([[cx - 10, hy - 1], [cx - 9, hy - 7], [cx - 4, hy - 10], [cx + 4, hy - 10], [cx + 9, hy - 7],
      [cx + 10, hy - 1], [cx + 7, hy - 3], [cx + 4, hy - 1], [cx + 1, hy - 4], [cx - 3, hy - 1],
      [cx - 6, hy - 3]], hair);
    const lockH = style === 'short' || style === 'bun' ? 7 : style === 'bob' ? 9 : 11;
    s.rect(cx - 10, hy - 3, 3, lockH, hair);
    s.rect(cx + 7, hy - 3, 3, lockH, shade(hair, 0.82));
    if (style === 'bob') {
      s.rect(cx - 11, hy + 4, 2, 3, hair);
      s.rect(cx + 9, hy + 4, 2, 3, shade(hair, 0.82));
    }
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
    if (acc === 'blush') {
      s.rect(cx - 8, hy + 4, 3, 2, '#f26f8a');
      s.rect(cx + 5, hy + 4, 3, 2, '#f26f8a');
    } else {
      s.rect(cx - 7, hy + 5, 2, 1, '#f59a9a');
      s.rect(cx + 5, hy + 5, 2, 1, '#f59a9a');
    }
    if (happy) {
      s.rect(cx - 2, hy + 5, 4, 2, '#8e2742');
      s.rect(cx - 1, hy + 6, 2, 1, PAL.redHi);
    } else s.rect(cx - 1, hy + 6, 2, 1, '#a8485c');
  }

  // Face eyewear accessories
  if (!back && acc === 'glasses') {
    if (side) {
      s.rect(cx, hy + 1, 4, 4, '#5a3a2e');
      s.rect(cx + 1, hy + 2, 2, 2, '#c8f0ff');
      s.rect(cx + 6, hy + 1, 4, 4, '#5a3a2e');
      s.rect(cx + 7, hy + 2, 2, 2, '#c8f0ff');
      s.rect(cx - 4, hy + 2, 4, 1, '#5a3a2e');
    } else {
      for (const gx of [cx - 6, cx + 2]) {
        s.rect(gx, hy + 1, 4, 4, '#5a3a2e');
        s.rect(gx + 1, hy + 2, 2, 2, '#c8f0ff');
      }
      s.rect(cx - 2, hy + 2, 4, 1, '#5a3a2e');
    }
  } else if (!back && acc === 'shades') {
    if (side) {
      s.rect(cx, hy + 1, 4, 4, '#231a34');
      s.px(cx + 1, hy + 1, '#8ef2ff');
      s.rect(cx + 6, hy + 1, 4, 4, '#231a34');
      s.px(cx + 7, hy + 1, '#8ef2ff');
      s.rect(cx - 4, hy + 2, 4, 1, '#231a34');
    } else {
      for (const gx of [cx - 7, cx + 2]) {
        s.rect(gx, hy + 1, 5, 4, '#231a34');
        s.px(gx + 1, hy + 2, '#8ef2ff');
        s.px(gx + 2, hy + 1, '#8ef2ff');
      }
      s.rect(cx - 2, hy + 2, 4, 1, '#231a34');
    }
  }

  // Sparkle aura pixels (kept inside safe margin so outline fits 28x42)
  if (acc === 'sparkle') {
    s.rect(cx - 11, hy - 3, 3, 1, PAL.gold);
    s.rect(cx - 10, hy - 4, 1, 3, '#fff6c8');
    s.rect(cx + 9, hy + 6, 3, 1, '#8ef2ff');
    s.rect(cx + 10, hy + 5, 1, 3, PAL.white);
  }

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
  if (hatType === 'elf') {
    s.poly([[cx - 9, hy - 6], [cx - 3, hy - 14], [cx + 5, hy - 14], [cx + 10, hy - 6]], '#2f8f5c');
    s.poly([[cx + 2, hy - 14], [cx + 11, hy - 11], [cx + 9, hy - 6], [cx + 4, hy - 9]], '#1e6642');
    s.rect(cx - 6, hy - 11, 5, 2, '#62c48a');
    s.rect(cx - 10, hy - 7, 20, 3, PAL.red);
    for (let x = cx - 8; x <= cx + 6; x += 4) s.rect(x, hy - 5, 2, 1, PAL.snowHi);
    s.ellipse(cx + 11, hy - 10, 2, 2, PAL.gold);
  }
  if (hatType === 'crown') {
    s.rect(cx - 6, hy - 9, 12, 3, PAL.gold);
    s.rect(cx - 6, hy - 12, 2, 3, '#fff2b8');
    s.rect(cx - 1, hy - 13, 2, 4, '#fff2b8');
    s.rect(cx + 4, hy - 12, 2, 3, '#fff2b8');
    s.rect(cx - 6, hy - 7, 12, 1, '#b8761c');
    s.px(cx, hy - 9, PAL.red);
    s.px(cx - 4, hy - 8, '#8ef2ff');
    s.px(cx + 4, hy - 8, '#8ef2ff');
  }
  if (hatType === 'beret') {
    s.ellipse(cx - 1, hy - 9, 10, 4, '#8f6ad0');
    s.rect(cx - 7, hy - 11, 7, 2, '#b9a4f0');
    s.rect(cx - 8, hy - 7, 16, 2, '#5a468a');
    s.rect(cx - 1, hy - 14, 2, 2, '#5a468a');
  }
  if (hatType === 'bear') {
    for (const d of [-1, 1]) {
      s.ellipse(cx + d * 7, hy - 9, 3, 3, '#8a5a3c');
      s.ellipse(cx + d * 7, hy - 9, 1.5, 1.5, '#f7d0b0');
    }
    s.rect(cx - 8, hy - 9, 16, 2, '#6b3a2e');
  }
  if (hatType === 'cat') {
    for (const d of [-1, 1]) {
      s.poly([[cx + d * 4, hy - 8], [cx + d * 8, hy - 14], [cx + d * 9, hy - 7]], '#3b2a4a');
      s.poly([[cx + d * 5, hy - 8], [cx + d * 7, hy - 12], [cx + d * 8, hy - 8]], '#f28ca8');
    }
    s.rect(cx - 9, hy - 8, 18, 2, '#6a5cae');
  }
  if (hatType === 'earmuffs') {
    s.rect(cx - 9, hy - 10, 18, 2, '#fff2e8');
    if (side) {
      s.ellipse(cx - 3, hy, 3, 3.5, '#e87a96');
      s.ellipse(cx - 3, hy, 1.5, 2, '#ffd4e2');
    } else {
      for (const d of [-1, 1]) {
        s.ellipse(cx + d * 10, hy - 1, 2.5, 3.5, '#e87a96');
        s.ellipse(cx + d * 10, hy - 1, 1.2, 2, '#ffd4e2');
      }
    }
  }
  outline(s.canvas, [38, 18, 44], 255);
  return s.canvas;
}

export function makeChibi(look) {
  const frames = {};
  for (const name of ['stand', 'blink', 'stepA', 'stepB']) frames[name] = paintChibi(look, name);
  return frames;
}
