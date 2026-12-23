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

const MASCOT_IDS = ['chicken', 'cat', 'penguin', 'dino', 'frog', 'polar', 'tree', 'ginger'];

// Draw a mascot hood wrapping the head while keeping face (hy-2..hy+7) and eyewear clear.
function drawHoodShell(s, cx, hy, { main, dark, hi, trim = null, back = false, side = false, cheekH = 9 }) {
  if (back) {
    s.ellipse(cx, hy, 10.5, 10, main);
    s.ellipse(cx - 2, hy - 3, 6, 4.5, hi);
    s.rect(cx + 4, hy - 4, 4, 9, dark);
    s.rect(cx - 8, hy + 6, 16, 3, dark);
    return;
  }
  if (side) {
    // Hood covers the crown and back of the head, leaving the forward face open.
    s.poly([
      [cx - 10, hy + 1], [cx - 10, hy - 6], [cx - 5, hy - 10],
      [cx + 4, hy - 10], [cx + 9, hy - 7], [cx + 10, hy - 2],
      [cx + 4, hy - 3], [cx - 2, hy - 2], [cx - 3, hy + 6],
      [cx - 1, hy + 8], [cx - 7, hy + 8], [cx - 10, hy + 5],
    ], main);
    s.rect(cx - 6, hy - 8, 7, 2, hi);
    s.rect(cx - 10, hy - 1, 3, 7, dark);
    if (trim) {
      s.rect(cx - 2, hy - 3, 11, 1, trim);
      s.rect(cx - 3, hy - 2, 1, 8, trim);
    }
    return;
  }
  // Front view: dome crown + side cheeks + snug chin rim
  s.poly([
    [cx - 11, hy], [cx - 10, hy - 7], [cx - 5, hy - 10],
    [cx + 5, hy - 10], [cx + 10, hy - 7], [cx + 11, hy],
    [cx + 10, hy + cheekH], [cx + 7, hy + cheekH],
    [cx + 8, hy + 1], [cx + 7, hy - 2], [cx - 7, hy - 2],
    [cx - 8, hy + 1], [cx - 7, hy + cheekH], [cx - 10, hy + cheekH],
  ], main);
  s.rect(cx - 6, hy - 8, 6, 2, hi);
  s.rect(cx + 8, hy - 1, 2, cheekH, dark);
  // Subtle rounded chin band just under mouth (mouth sits at hy+5..hy+6)
  s.rect(cx - 7, hy + 8, 14, 2, main);
  s.rect(cx - 5, hy + 9, 10, 1, dark);
  if (trim) {
    s.rect(cx - 7, hy - 3, 14, 1, trim);
    s.rect(cx - 8, hy - 2, 1, 9, trim);
    s.rect(cx + 7, hy - 2, 1, 9, trim);
  }
}

function drawMascotHood(s, hatType, cx, hy, { back, side }) {
  if (hatType === 'chicken') {
    drawHoodShell(s, cx, hy, { main: '#fff8f0', dark: '#dfd2de', hi: '#ffffff', back, side });
    if (back) {
      s.rect(cx - 1, hy - 13, 3, 4, '#d23f4c');
      s.rect(cx - 4, hy - 12, 2, 3, '#d23f4c');
      s.rect(cx + 2, hy - 11, 2, 2, '#b82c3a');
      return;
    }
    // Red comb on top
    const combX = side ? cx + 1 : cx;
    s.rect(combX - 4, hy - 12, 2, 3, '#d23f4c');
    s.rect(combX - 1, hy - 14, 3, 5, '#e84552');
    s.rect(combX, hy - 13, 1, 2, '#ff8585');
    s.rect(combX + 2, hy - 12, 2, 3, '#d23f4c');
    // Golden beak perched cleanly on the forehead brow
    if (side) {
      s.poly([[cx + 8, hy - 5], [cx + 12, hy - 3], [cx + 8, hy - 1]], '#ffc83d');
      s.px(cx + 9, hy - 4, '#ffe88a');
      s.px(cx + 9, hy - 2, '#e08e1b');
    } else {
      s.poly([[cx - 2, hy - 5], [cx + 2, hy - 5], [cx, hy - 1]], '#ffc83d');
      s.rect(cx - 1, hy - 5, 2, 1, '#ffe88a');
      s.px(cx, hy - 2, '#e08e1b');
    }
  } else if (hatType === 'cat') {
    drawHoodShell(s, cx, hy, { main: '#f2933a', dark: '#c96c1f', hi: '#ffbe73', trim: back ? null : '#fff0dc', back, side });
    // Perky orange ears with pink inner triangles
    if (side) {
      s.poly([[cx - 5, hy - 9], [cx - 2, hy - 14], [cx + 2, hy - 9]], '#f2933a');
      s.poly([[cx - 3, hy - 9], [cx - 1, hy - 12], [cx + 1, hy - 9]], '#f28ca8');
      s.rect(cx - 7, hy - 5, 3, 1, '#9e4816');
      s.rect(cx - 8, hy - 2, 3, 1, '#9e4816');
      s.rect(cx - 7, hy + 2, 3, 1, '#9e4816');
      s.rect(cx - 7, hy + 4, 2, 1, '#9e4816');
    } else {
      for (const d of [-1, 1]) {
        s.poly([[cx + d * 4, hy - 9], [cx + d * 8, hy - 14], [cx + d * 9, hy - 7]], '#f2933a');
        if (!back) {
          s.poly([[cx + d * 5, hy - 8], [cx + d * 7, hy - 12], [cx + d * 8, hy - 8]], '#f28ca8');
        } else {
          s.rect(cx + d * 6 - (d < 0 ? 1 : 0), hy - 11, 2, 2, '#9e4816');
        }
      }
      // Dark tabby stripes
      if (back) {
        s.rect(cx - 1, hy - 9, 2, 5, '#9e4816');
        s.rect(cx - 5, hy - 7, 2, 3, '#9e4816');
        s.rect(cx + 3, hy - 7, 2, 3, '#9e4816');
        s.rect(cx - 7, hy - 1, 3, 1, '#9e4816');
        s.rect(cx + 4, hy - 1, 3, 1, '#9e4816');
        s.rect(cx - 6, hy + 3, 3, 1, '#9e4816');
        s.rect(cx + 3, hy + 3, 3, 1, '#9e4816');
      } else {
        s.rect(cx - 1, hy - 9, 2, 4, '#9e4816');
        s.rect(cx - 4, hy - 8, 1, 3, '#9e4816');
        s.rect(cx + 3, hy - 8, 1, 3, '#9e4816');
        s.rect(cx - 10, hy + 2, 2, 1, '#9e4816');
        s.rect(cx - 10, hy + 4, 2, 1, '#9e4816');
        s.rect(cx + 8, hy + 2, 2, 1, '#9e4816');
        s.rect(cx + 8, hy + 4, 2, 1, '#9e4816');
      }
    }
  } else if (hatType === 'penguin') {
    drawHoodShell(s, cx, hy, { main: '#2d344c', dark: '#1a1f30', hi: '#4e597a', trim: back ? null : '#f8faff', back, side });
    if (back) {
      s.rect(cx - 4, hy - 6, 3, 1, '#6f7ca6');
      return;
    }
    if (side) {
      // Cute white cheek arc on side hood
      s.rect(cx - 1, hy - 3, 1, 8, '#f8faff');
      s.poly([[cx + 8, hy - 5], [cx + 12, hy - 3], [cx + 8, hy - 1]], '#ff8e2b');
      s.px(cx + 9, hy - 4, '#ffc266');
    } else {
      // White rounded brow patches flanking the penguin beak
      s.rect(cx - 6, hy - 6, 4, 3, '#f8faff');
      s.rect(cx + 2, hy - 6, 4, 3, '#f8faff');
      s.poly([[cx - 2, hy - 5], [cx + 2, hy - 5], [cx, hy - 1]], '#ff8e2b');
      s.rect(cx - 1, hy - 5, 2, 1, '#ffc266');
      s.px(cx, hy - 2, '#d45a12');
      // Tiny white sheen on hood dome
      s.rect(cx - 5, hy - 8, 3, 1, '#7f8cb5');
    }
  } else if (hatType === 'dino') {
    drawHoodShell(s, cx, hy, { main: '#46bf68', dark: '#278747', hi: '#7de08e', back, side });
    if (side) {
      // Yellow dorsal spike crest curving down back of hood
      s.poly([[cx + 1, hy - 10], [cx + 3, hy - 14], [cx + 5, hy - 9]], '#ffd34d');
      s.poly([[cx - 5, hy - 10], [cx - 4, hy - 14], [cx - 1, hy - 10]], '#ffd34d');
      s.poly([[cx - 10, hy - 6], [cx - 13, hy - 5], [cx - 9, hy - 2]], '#ffd34d');
      s.poly([[cx - 10, hy - 1], [cx - 13, hy + 1], [cx - 9, hy + 3]], '#f2b029');
      s.px(cx - 6, hy - 5, '#fff0a8');
      s.px(cx - 7, hy + 4, '#278747');
    } else {
      // Yellow dorsal crest on top
      s.rect(cx - 2, hy - 13, 4, 4, '#ffd34d');
      s.rect(cx - 1, hy - 14, 2, 2, '#fff0a8');
      if (back) {
        s.rect(cx - 2, hy - 9, 4, 3, '#ffd34d');
        s.rect(cx - 1, hy - 5, 2, 3, '#f2b029');
        s.rect(cx - 1, hy - 1, 2, 3, '#ffd34d');
        s.rect(cx - 1, hy + 3, 2, 3, '#f2b029');
        s.rect(cx - 6, hy - 2, 2, 2, '#278747');
        s.rect(cx + 4, hy + 1, 2, 2, '#278747');
      } else {
        s.rect(cx - 5, hy - 11, 2, 2, '#f2b029');
        s.rect(cx + 3, hy - 11, 2, 2, '#f2b029');
        // Cute pale-yellow spots on the cheeks of the dino hood
        s.px(cx - 9, hy - 2, '#fff0a8');
        s.px(cx + 8, hy - 4, '#fff0a8');
      }
    }
  } else if (hatType === 'frog') {
    drawHoodShell(s, cx, hy, { main: '#52c75a', dark: '#2d943c', hi: '#8be87d', back, side });
    if (side) {
      // Two bulging eyes stacked slightly in profile
      s.ellipse(cx - 2, hy - 10, 3.5, 3.5, '#52c75a');
      s.ellipse(cx + 4, hy - 10, 3.5, 3.5, '#52c75a');
      s.ellipse(cx + 4, hy - 10, 2.2, 2.2, '#ffffff');
      s.rect(cx + 5, hy - 11, 2, 2, '#261830');
      s.px(cx + 5, hy - 11, '#ffffff');
    } else {
      for (const d of [-1, 1]) {
        const ex = cx + d * 6;
        s.ellipse(ex, hy - 10, 3.5, 3.5, '#52c75a');
        s.px(ex - 1, hy - 13, '#8be87d');
        if (!back) {
          s.ellipse(ex, hy - 10, 2.3, 2.3, '#ffffff');
          s.rect(ex - 1, hy - 11, 2, 2, '#261830');
          s.px(ex - 1, hy - 11, '#ffffff');
        }
      }
      if (!back) {
        // Tiny pink cheek dots on hood edge
        s.rect(cx - 9, hy + 2, 2, 1, '#ff99b8');
        s.rect(cx + 7, hy + 2, 2, 1, '#ff99b8');
      }
    }
  } else if (hatType === 'polar') {
    drawHoodShell(s, cx, hy, { main: '#f8f6f2', dark: '#d1d7e8', hi: '#ffffff', back, side });
    if (side) {
      s.ellipse(cx - 2, hy - 10, 3.5, 3.5, '#f8f6f2');
      s.ellipse(cx - 1, hy - 10, 1.8, 1.8, '#f0c4cf');
      s.px(cx - 4, hy - 12, '#ffffff');
    } else {
      for (const d of [-1, 1]) {
        s.ellipse(cx + d * 7, hy - 10, 3.5, 3.5, '#f8f6f2');
        if (!back) {
          s.ellipse(cx + d * 7, hy - 10, 1.8, 1.8, '#f0c4cf');
        } else {
          s.ellipse(cx + d * 7, hy - 10, 1.5, 1.5, '#d1d7e8');
        }
      }
      if (!back) {
        s.px(cx - 4, hy - 8, '#ffffff');
        s.px(cx + 5, hy - 7, '#e2e6f2');
      }
    }
  } else if (hatType === 'tree') {
    drawHoodShell(s, cx, hy, { main: '#2b8a53', dark: '#1a5c38', hi: '#54c278', back, side });
    // Conical evergreen peak rising to a bright golden star
    s.poly([[cx - 8, hy - 7], [cx, hy - 13], [cx + 8, hy - 7]], '#2b8a53');
    s.poly([[cx, hy - 13], [cx + 8, hy - 7], [cx + 3, hy - 7]], '#1a5c38');
    s.rect(cx - 4, hy - 9, 3, 2, '#54c278');
    // Golden star topper
    s.rect(cx - 1, hy - 14, 2, 4, '#ffd35a');
    s.rect(cx - 2, hy - 13, 4, 2, '#ffd35a');
    s.px(cx - 1, hy - 13, '#fff6c8');
    s.px(cx + 1, hy - 11, '#d48a1c');
    // Mini baubles
    if (back) {
      s.px(cx - 4, hy - 4, '#e84552');
      s.px(cx + 4, hy - 2, '#6bd5ff');
      s.px(cx - 2, hy + 2, '#ffd35a');
      s.px(cx + 3, hy + 5, '#e84552');
      s.px(cx - 5, hy + 4, '#6bd5ff');
    } else if (side) {
      s.px(cx - 6, hy - 3, '#e84552');
      s.px(cx - 1, hy - 6, '#ffd35a');
      s.px(cx - 5, hy + 3, '#6bd5ff');
    } else {
      s.px(cx - 5, hy - 6, '#e84552');
      s.px(cx + 4, hy - 6, '#6bd5ff');
      s.px(cx - 9, hy + 1, '#ffd35a');
      s.px(cx + 8, hy + 2, '#e84552');
      s.px(cx - 9, hy + 5, '#6bd5ff');
      s.px(cx + 8, hy + 5, '#ffd35a');
    }
  } else if (hatType === 'ginger') {
    drawHoodShell(s, cx, hy, { main: '#b86e3b', dark: '#824722', hi: '#d9945e', back, side });
    if (back) {
      // Cute white icing zigzag wave across back of cookie hood
      for (let x = cx - 8; x <= cx + 6; x += 4) {
        s.rect(x, hy - 1, 2, 1, '#fff9f2');
        s.rect(x + 2, hy + 1, 2, 1, '#fff9f2');
      }
      s.rect(cx - 5, hy - 7, 10, 1, '#fff9f2');
      s.px(cx - 2, hy - 5, '#e84552');
      s.px(cx + 2, hy - 5, '#3ec96b');
    } else if (side) {
      // Wavy white icing trim along face edge
      for (let y = hy - 2; y <= hy + 6; y += 2) {
        s.px(cx - 2 + (y % 4 === 0 ? 1 : 0), y, '#fff9f2');
      }
      for (let x = cx - 1; x <= cx + 8; x += 3) {
        s.rect(x, hy - 3, 2, 1, '#fff9f2');
      }
      s.px(cx - 6, hy - 3, '#fff9f2');
      s.px(cx - 5, hy + 2, '#ff9eb2');
    } else {
      // White scalloped icing curve all around the face opening
      for (let x = cx - 7; x <= cx + 5; x += 3) {
        s.rect(x, hy - 3, 2, 1, '#fff9f2');
        if (x + 2 <= cx + 6) s.px(x + 2, hy - 2, '#fff9f2');
      }
      for (let y = hy - 1; y <= hy + 6; y += 2) {
        s.px(cx - 8, y, '#fff9f2');
        s.px(cx + 7, y, '#fff9f2');
      }
      s.rect(cx - 6, hy + 8, 12, 1, '#fff9f2');
      s.px(cx - 9, hy + 3, '#ff9eb2');
      s.px(cx + 8, hy + 3, '#ff9eb2');
    }
  }
}

function drawMascotOutfit(s, outfit, cx, bob, frame, { back, side, lift, swing }) {
  const walking = frame === 'stepA' || frame === 'stepB';
  // Helper for standard chibi feet/legs in mascot colors
  const drawFeet = (legCol, footCol, footDark = shade(footCol, 0.78), wide = 0) => {
    if (side) {
      const reach = frame === 'stepA' ? 3 : frame === 'stepB' ? -3 : 0;
      [[-reach, shade(legCol, 0.75), 1], [reach, legCol, 0]].forEach(([dx, tone, far]) => {
        const x = cx - 1 + dx + (walking ? 0 : far * -2);
        s.rect(x, 32, 3, 6 - (dx < 0 ? 1 : 0), tone);
        s.rect(x, 37 - (dx < 0 ? 1 : 0), 5 + wide, 3, far ? footDark : footCol);
      });
    } else {
      [-4, 1].forEach((dx, n) => {
        s.rect(cx + dx, 32, 3, 6 - lift[n], legCol);
        s.rect(cx + dx - (n ? 0 : 1 + wide), 37 - lift[n], 4 + wide, 3, footCol);
        s.rect(cx + dx - (n ? 0 : 1 + wide), 39 - lift[n], 4 + wide, 1, footDark);
      });
    }
  };
  const drawArms = (armCol, pawCol = null, armDark = shade(armCol, 0.8)) => {
    if (side) {
      const x = cx - 2 + (frame === 'stepA' ? -2 : frame === 'stepB' ? 2 : 0);
      s.rect(x, 27 + bob, 3, 5, shade(armCol, 1.06));
      if (pawCol) s.rect(x, 31 + bob, 3, 2, pawCol);
    } else {
      for (const d of [-1, 1]) {
        const x = cx + d * 7 - 1;
        s.rect(x, 26 + bob + d * swing, 3, 6, d < 0 ? armCol : armDark);
        if (pawCol) s.rect(x, 31 + bob + d * swing, 3, 2, pawCol);
      }
    }
  };

  if (outfit === 'chicken') {
    // Little tail puff behind
    if (side) s.ellipse(cx - 7, 30 + bob, 2.5, 2, '#fff8f0');
    drawFeet('#f5a623', '#ffd35a', '#c97b12', 1);
    // Fluffy white feather body
    s.poly([[cx - 6, 25 + bob], [cx + 6, 25 + bob], [cx + 8, 33 + bob], [cx - 8, 33 + bob]], '#fff8f0');
    s.rect(cx + 2, 26 + bob, 5, 7, '#dfd2de');
    s.rect(cx - 7, 33 + bob, 14, 1, '#d2c2d4');
    // Scalloped feather hem
    for (let x = cx - 6; x <= cx + 4; x += 4) s.rect(x, 32 + bob, 2, 1, '#ffffff');
    // Tiny cute wings on sides
    if (side) {
      const x = cx - 3 + (frame === 'stepA' ? -1 : frame === 'stepB' ? 1 : 0);
      s.poly([[x, 26 + bob], [x + 4, 27 + bob], [x + 3, 31 + bob], [x - 1, 30 + bob]], '#fff8f0');
      s.rect(x, 30 + bob, 3, 1, '#d2c2d4');
    } else {
      for (const d of [-1, 1]) {
        const wx = cx + d * 8 - (d < 0 ? 1 : 1);
        s.poly([[wx, 26 + bob + d * swing], [wx + d * 2, 28 + bob + d * swing],
          [wx + d * 1, 31 + bob + d * swing], [wx - d * 1, 30 + bob + d * swing]],
        d < 0 ? '#fff8f0' : '#dfd2de');
      }
      if (!back) s.rect(cx - 3, 28 + bob, 6, 4, '#ffffff');
    }
    if (back) s.ellipse(cx, 31 + bob, 2.5, 2, '#dfd2de');
  } else if (outfit === 'cat') {
    // Curled orange tail with dark tabby stripe
    if (side) {
      s.rect(cx - 10, 29 + bob, 4, 2, '#f2933a');
      s.rect(cx - 11, 26 + bob, 2, 4, '#f2933a');
      s.px(cx - 11, 28 + bob, '#9e4816');
      s.px(cx - 8, 29 + bob, '#9e4816');
    } else {
      s.rect(cx + 6, 30 + bob, 4, 2, '#f2933a');
      s.rect(cx + 9, 27 + bob, 2, 4, '#f2933a');
      s.px(cx + 9, 29 + bob, '#9e4816');
      s.px(cx + 7, 30 + bob, '#9e4816');
    }
    drawFeet('#f2933a', '#fff0dc', '#d4b59c');
    // Orange body
    s.poly([[cx - 5, 25 + bob], [cx + 5, 25 + bob], [cx + 7, 34 + bob], [cx - 7, 34 + bob]], '#f2933a');
    s.rect(cx + 2, 26 + bob, 4, 8, '#c96c1f');
    s.rect(cx - 7, 33 + bob, 14, 1, '#a85414');
    // Tabby side stripes
    if (back) {
      s.rect(cx - 4, 27 + bob, 3, 1, '#9e4816');
      s.rect(cx + 1, 29 + bob, 3, 1, '#9e4816');
      s.rect(cx - 4, 31 + bob, 3, 1, '#9e4816');
    } else if (side) {
      s.rect(cx + 2, 27 + bob, 4, 6, '#fff0dc');
      s.rect(cx - 4, 28 + bob, 3, 1, '#9e4816');
      s.rect(cx - 4, 31 + bob, 3, 1, '#9e4816');
    } else {
      // Soft cream belly oval
      s.ellipse(cx, 30 + bob, 4, 3.5, '#fff0dc');
      s.rect(cx - 6, 28 + bob, 2, 1, '#9e4816');
      s.rect(cx + 4, 28 + bob, 2, 1, '#9e4816');
      s.rect(cx - 6, 31 + bob, 2, 1, '#9e4816');
      s.rect(cx + 4, 31 + bob, 2, 1, '#9e4816');
    }
    drawArms('#f2933a', '#fff0dc', '#c96c1f');
  } else if (outfit === 'penguin') {
    drawFeet('#2d344c', '#ff8e2b', '#cc5a14', 1);
    // Chubby black body
    s.ellipse(cx, 29.5 + bob, 7.5, 5.5, '#2d344c');
    s.rect(cx + 3, 27 + bob, 3, 6, '#1a1f30');
    if (!back) {
      if (side) {
        s.ellipse(cx + 3, 30 + bob, 4, 4.2, '#f8faff');
      } else {
        s.ellipse(cx, 30 + bob, 5, 4.2, '#f8faff');
        s.rect(cx - 3, 33 + bob, 6, 1, '#d2def2');
      }
    } else {
      s.rect(cx - 4, 27 + bob, 2, 5, '#4e597a');
    }
    // Cute black flipper wings
    if (side) {
      const x = cx - 3 + (frame === 'stepA' ? -1 : frame === 'stepB' ? 1 : 0);
      s.poly([[x, 26 + bob], [x + 3, 27 + bob], [x + 2, 32 + bob], [x - 1, 31 + bob]], '#1a1f30');
    } else {
      for (const d of [-1, 1]) {
        const wx = cx + d * 7 - (d < 0 ? 1 : 0);
        s.poly([[wx, 26 + bob + d * swing], [wx + d * 3, 29 + bob + d * swing],
          [wx + d * 2, 32 + bob + d * swing], [wx - d * 1, 31 + bob + d * swing]],
        d < 0 ? '#2d344c' : '#1a1f30');
      }
    }
  } else if (outfit === 'dino') {
    // Dino tail peeking behind
    if (side) {
      s.poly([[cx - 4, 29 + bob], [cx - 12, 32 + bob], [cx - 11, 35 + bob], [cx - 4, 34 + bob]], '#46bf68');
      s.px(cx - 9, 30 + bob, '#ffd34d');
      s.px(cx - 6, 29 + bob, '#ffd34d');
    } else {
      s.poly([[cx + 5, 30 + bob], [cx + 11, 32 + bob], [cx + 10, 35 + bob], [cx + 5, 34 + bob]], '#46bf68');
      s.px(cx + 8, 31 + bob, '#ffd34d');
    }
    drawFeet('#46bf68', '#2f964e', '#1f6b36');
    if (!side) {
      [-4, 1].forEach((dx, n) => {
        s.px(cx + dx - (n ? -2 : 0), 39 - lift[n], '#fff5cc');
      });
    }
    // Bright green dino body
    s.poly([[cx - 5, 25 + bob], [cx + 5, 25 + bob], [cx + 7, 34 + bob], [cx - 7, 34 + bob]], '#46bf68');
    s.rect(cx + 2, 26 + bob, 4, 8, '#278747');
    s.rect(cx - 7, 33 + bob, 14, 1, '#1f6b36');
    if (back) {
      s.rect(cx - 1, 25 + bob, 2, 2, '#ffd34d');
      s.rect(cx - 1, 28 + bob, 2, 2, '#f2b029');
      s.rect(cx - 1, 31 + bob, 2, 2, '#ffd34d');
    } else if (side) {
      s.rect(cx + 2, 27 + bob, 4, 6, '#fff0a8');
      s.rect(cx + 2, 29 + bob, 3, 1, '#e8ca6f');
      s.rect(cx + 2, 31 + bob, 3, 1, '#e8ca6f');
    } else {
      s.ellipse(cx, 30 + bob, 4, 3.8, '#fff0a8');
      s.rect(cx - 3, 29 + bob, 6, 1, '#e8ca6f');
      s.rect(cx - 3, 31 + bob, 6, 1, '#e8ca6f');
    }
    drawArms('#46bf68', '#fff5cc', '#278747');
  } else if (outfit === 'frog') {
    drawFeet('#52c75a', '#2d943c', '#1e6e2b', 1);
    s.poly([[cx - 5, 25 + bob], [cx + 5, 25 + bob], [cx + 7, 34 + bob], [cx - 7, 34 + bob]], '#52c75a');
    s.rect(cx + 2, 26 + bob, 4, 8, '#2d943c');
    s.rect(cx - 7, 33 + bob, 14, 1, '#1e6e2b');
    if (side && !back) {
      s.ellipse(cx + 3, 30 + bob, 3.5, 3.5, '#fff6d6');
    } else if (!back) {
      s.ellipse(cx, 30 + bob, 4.5, 3.8, '#fff6d6');
    } else {
      s.rect(cx - 4, 27 + bob, 2, 2, '#8be87d');
      s.rect(cx + 2, 30 + bob, 2, 2, '#2d943c');
    }
    drawArms('#52c75a', '#8be87d', '#2d943c');
  } else if (outfit === 'polar') {
    drawFeet('#f8f6f2', '#e4e7f2', '#b8bfd4');
    s.poly([[cx - 5, 25 + bob], [cx + 5, 25 + bob], [cx + 7, 34 + bob], [cx - 7, 34 + bob]], '#f8f6f2');
    s.rect(cx + 2, 26 + bob, 4, 8, '#d1d7e8');
    s.rect(cx - 7, 33 + bob, 14, 1, '#b8bfd4');
    if (!back && !side) s.ellipse(cx, 30 + bob, 4, 3.2, '#ffffff');
    drawArms('#f8f6f2', '#d1d7e8', '#d1d7e8');
    // Built-in festive red scarf
    s.rect(cx - 5, 24 + bob, 10, 3, '#d23f4c');
    s.rect(cx - 4, 24 + bob, 5, 1, '#ff6b6b');
    s.rect(cx + (side ? -6 : 1), 26 + bob, 3, 5, '#9e2433');
    s.rect(cx + (side ? -6 : 1), 30 + bob, 3, 1, '#ffd35a');
  } else if (outfit === 'tree') {
    // Tree trunk legs & dark boots
    drawFeet('#7a4a2e', '#4a2530', '#2e161d');
    // Layered flared Christmas tree skirt
    s.poly([[cx - 5, 25 + bob], [cx + 5, 25 + bob], [cx + 8, 30 + bob], [cx - 8, 30 + bob]], '#2b8a53');
    s.poly([[cx - 7, 29 + bob], [cx + 7, 29 + bob], [cx + 10, 34 + bob], [cx - 10, 34 + bob]], '#2b8a53');
    s.rect(cx + 2, 26 + bob, 5, 8, '#1a5c38');
    s.rect(cx - 10, 33 + bob, 20, 1, '#14452b');
    // Soft snow-green tier highlights
    s.rect(cx - 6, 29 + bob, 4, 1, '#54c278');
    s.rect(cx - 8, 33 + bob, 5, 1, '#54c278');
    // Festive baubles: red, gold, blue
    if (back) {
      s.rect(cx - 5, 27 + bob, 2, 2, '#e84552');
      s.rect(cx + 3, 28 + bob, 2, 2, '#ffd35a');
      s.rect(cx - 7, 31 + bob, 2, 2, '#6bd5ff');
      s.rect(cx - 1, 31 + bob, 2, 2, '#e84552');
      s.rect(cx + 5, 31 + bob, 2, 2, '#ffd35a');
    } else if (side) {
      s.rect(cx - 2, 27 + bob, 2, 2, '#e84552');
      s.rect(cx + 3, 28 + bob, 2, 2, '#ffd35a');
      s.rect(cx - 5, 31 + bob, 2, 2, '#6bd5ff');
      s.rect(cx + 1, 31 + bob, 2, 2, '#e84552');
      s.rect(cx + 6, 31 + bob, 2, 2, '#6bd5ff');
    } else {
      s.rect(cx - 4, 27 + bob, 2, 2, '#e84552');
      s.px(cx - 4, 27 + bob, '#ff9aa2');
      s.rect(cx + 2, 27 + bob, 2, 2, '#6bd5ff');
      s.px(cx + 2, 27 + bob, '#d4f6ff');
      s.rect(cx - 7, 31 + bob, 2, 2, '#ffd35a');
      s.px(cx - 7, 31 + bob, '#fff6c8');
      s.rect(cx - 1, 30 + bob, 2, 2, '#e84552');
      s.px(cx - 1, 30 + bob, '#ff9aa2');
      s.rect(cx + 5, 31 + bob, 2, 2, '#6bd5ff');
      s.px(cx + 5, 31 + bob, '#d4f6ff');
    }
    // Tiny pine arms
    drawArms('#2b8a53', '#54c278', '#1a5c38');
  } else if (outfit === 'ginger') {
    drawFeet('#b86e3b', '#824722', '#593017');
    if (!side) {
      [-4, 1].forEach((dx, n) => s.rect(cx + dx - (n ? 0 : 1), 37 - lift[n], 4, 1, '#fff9f2'));
    }
    // Gingerbread cookie body
    s.poly([[cx - 5, 25 + bob], [cx + 5, 25 + bob], [cx + 7, 34 + bob], [cx - 7, 34 + bob]], '#b86e3b');
    s.rect(cx + 2, 26 + bob, 4, 8, '#824722');
    s.rect(cx - 7, 33 + bob, 14, 1, '#5e3116');
    // Icing hem wave
    for (let x = cx - 6; x <= cx + 4; x += 4) s.rect(x, 32 + bob, 2, 1, '#fff9f2');
    if (!back) {
      const bx = side ? cx + 3 : cx - 1;
      // Cute red & green candy buttons
      s.rect(bx, 27 + bob, 2, 2, '#e84552');
      s.px(bx, 27 + bob, '#ff9ea6');
      s.rect(bx, 30 + bob, 2, 2, '#3ec96b');
      s.px(bx, 30 + bob, '#b8ffd0');
      // Little red bow tie at collar
      if (!side) {
        s.rect(cx - 3, 25 + bob, 2, 2, '#e84552');
        s.rect(cx + 1, 25 + bob, 2, 2, '#e84552');
        s.rect(cx - 1, 25 + bob, 2, 2, '#ffd35a');
      }
    }
    drawArms('#b86e3b', '#fff9f2', '#824722');
  }
}

// `hat`: false, true or 'santa', 'beanie', 'antlers', 'elf', 'crown', 'beret', 'bear', 'cat', 'earmuffs',
// plus mascot hoods: 'chicken', 'cat', 'penguin', 'dino', 'frog', 'polar', 'tree', 'ginger'.
// `outfit`: null or one of MASCOT_IDS.
export function paintChibi(look, frame = 'stand') {
  const s = createSurface(CHIBI.w, CHIBI.h);
  const { hair, coat, legs = '#3a3560', style = 'short', hat = false, back = false,
    happy = false, scarf = null, side = false, acc = null, outfit = null } = look;
  const cx = 14;
  const walking = frame === 'stepA' || frame === 'stepB';
  const lift = frame === 'stepA' ? [2, 0] : frame === 'stepB' ? [0, 2] : [0, 0];
  const bob = walking ? -1 : 0;
  const hy = 16 + bob;
  const hatType = hat === true ? 'santa' : hat;
  const isMascotHood = MASCOT_IDS.includes(hatType);
  const isMascotOutfit = MASCOT_IDS.includes(outfit);
  const fullHat = isMascotHood || ['santa', 'beanie', 'elf', 'beret'].includes(hatType);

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

  // Hair behind the body (tucked inside mascot hoods)
  if (!isMascotHood) {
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
  }

  const swing = frame === 'stepA' ? 1 : frame === 'stepB' ? -1 : 0;
  if (isMascotOutfit) {
    drawMascotOutfit(s, outfit, cx, bob, frame, { back, side, lift, swing });
  } else {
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
  }
  if (acc === 'bell' && !back) {
    const bx = side ? cx + 3 : cx - 1;
    s.rect(bx, 25 + bob, 3, 3, PAL.gold);
    s.px(bx, 25 + bob, '#fff6c8');
    s.px(bx + 1, 27 + bob, '#9a5a18');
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
  if (back && isMascotHood) {
    drawMascotHood(s, hatType, cx, hy, { back: true, side: false });
  } else {
    s.ellipse(cx, hy, 10, 9.5, back ? hair : SKIN);
    if (back) {
      s.ellipse(cx - 2, hy - 2, 6, 5, shade(hair, 1.18));
      if (style === 'long') s.rect(cx - 8, hy + 3, 16, 9, hair);
      else if (style === 'bob') s.ellipse(cx, hy + 3, 9, 6, hair);
      for (let x = cx - 7; x < cx + 7; x += 4) s.rect(x, hy + 3, 1, 6, shade(hair, 0.75));
    } else if (side) {
      // Turned to the right: hair covers the back of the head, the face leads.
      if (!isMascotHood) {
        s.poly([[cx - 10, hy - 1], [cx - 9, hy - 7], [cx - 4, hy - 10], [cx + 4, hy - 10], [cx + 9, hy - 7],
          [cx + 10, hy - 2], [cx + 7, hy - 3], [cx + 5, hy - 1], [cx + 2, hy - 4], [cx - 1, hy - 1]], hair);
        s.rect(cx - 10, hy - 3, 7, style === 'short' || style === 'bun' ? 8 : style === 'bob' ? 10 : 12, hair);
        s.rect(cx - 4, hy - 3, 2, 5, shade(hair, 0.82));
        s.rect(cx - 6, hy - 8, 6, 2, shade(hair, 1.25));
        s.rect(cx - 4, hy + 2, 2, 3, SKIN_SHADE);     // ear
      } else {
        // Tiny peek of bangs just above the brow inside the hood
        s.rect(cx - 2, hy - 2, 10, 2, hair);
        s.rect(cx - 2, hy, 2, 2, shade(hair, 0.85));
      }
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
      if (!isMascotHood) {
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
      } else {
        // Soft fringe peek under the hood trim so hair color still shines
        s.rect(cx - 7, hy - 2, 14, 2, hair);
        s.rect(cx - 4, hy, 2, 1, shade(hair, 0.9));
        s.rect(cx + 2, hy, 2, 1, shade(hair, 0.9));
      }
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

    if (isMascotHood) {
      drawMascotHood(s, hatType, cx, hy, { back: false, side });
    }
  }

  // Face eyewear accessories (drawn after mascot hoods so frames stay crisp & visible)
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
