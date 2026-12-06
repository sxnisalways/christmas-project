// Procedural pixel-art snowman builder (Phase 3 Step 2).
// Always renders into the exact 66x90 sprite box (anchor 31, 83) with base
// width <= 22 so customized snowmen never expand into surrounding walkways.
import { createSurface, createRng, outline, makeArt } from './painter.js';
import { PAL } from './palette.js';

const BODY_SHAPES = {
  classic: {
    balls: [[67, 21, 17], [47, 16, 13], [28, 13, 12]],
    headY: 28, neckY: 39, chestY: 49, armY: 50, hatY: 17, armX: 15,
  },
  chubby: {
    balls: [[64, 22, 19], [36, 15, 14]],
    headY: 36, neckY: 48, chestY: 59, armY: 56, hatY: 23, armX: 19,
  },
  tall: {
    balls: [[69, 19, 15], [50, 14, 12], [33, 12, 11]],
    headY: 33, neckY: 43, chestY: 53, armY: 52, hatY: 22, armX: 13,
  },
  frost: {
    balls: [[67, 21, 17], [47, 16, 13], [28, 13, 12]],
    headY: 28, neckY: 39, chestY: 49, armY: 50, hatY: 17, armX: 15, crystal: true,
  },
};

function drawArms(s, cx, armX, armY, style) {
  if (style === 'wave') {
    s.line(cx - armX, armY, 7, armY - 14, PAL.woodDeep, 2);
    s.line(10, armY - 10, 5, armY - 19, PAL.woodDeep, 2);
    s.line(cx + armX, armY, 58, armY - 14, PAL.woodDeep, 2);
    s.line(55, armY - 10, 60, armY - 19, PAL.woodDeep, 2);
    return;
  }
  if (style === 'broom') {
    s.line(cx - armX, armY, 8, armY - 6, PAL.woodDeep, 2);
    s.line(cx + armX, armY, 54, armY - 4, PAL.woodDeep, 2);
    // Tiny broom in right hand (kept within x <= 62)
    s.line(53, armY - 22, 57, 80, PAL.wood, 2);
    s.poly([[51, 70], [62, 70], [64, 82], [49, 82]], PAL.goldDark);
    s.rect(51, 71, 11, 2, PAL.red);
    return;
  }
  if (style === 'lantern') {
    s.line(cx - armX, armY, 8, armY - 8, PAL.woodDeep, 2);
    s.line(cx + armX, armY, 54, armY - 6, PAL.woodDeep, 2);
    // Warm mini lantern hanging from right branch
    s.rect(52, armY - 6, 2, 4, PAL.iron);
    s.rect(49, armY - 2, 8, 2, PAL.iron);
    s.rect(50, armY, 6, 8, PAL.warm);
    s.rect(51, armY + 1, 3, 5, PAL.warmHi);
    s.rect(49, armY + 8, 8, 2, PAL.iron);
    return;
  }
  if (style === 'gift') {
    s.line(cx - armX, armY, 7, armY - 10, PAL.woodDeep, 2);
    s.line(cx + armX, armY, 52, armY - 4, PAL.woodDeep, 2);
    s.rect(49, armY - 4, 10, 9, PAL.red);
    s.rect(53, armY - 4, 2, 9, PAL.gold);
    s.rect(49, armY - 1, 10, 2, PAL.gold);
    s.rect(51, armY - 6, 6, 2, PAL.gold);
    return;
  }
  if (style === 'candy') {
    s.line(cx - armX, armY, 7, armY - 10, PAL.woodDeep, 2);
    s.line(cx + armX, armY, 55, armY - 4, PAL.woodDeep, 2);
    s.rect(51, armY - 16, 6, 2, PAL.white);
    s.rect(50, armY - 15, 2, 3, PAL.red);
    s.rect(55, armY - 14, 2, 22, PAL.white);
    for (let dy = -11; dy <= 5; dy += 6) s.rect(55, armY + dy, 2, 3, PAL.red);
    return;
  }
  // Classic stick arms
  s.line(cx - armX, armY, 6, armY - 10, PAL.woodDeep, 2);
  s.line(9, armY - 8, 8, armY - 15, PAL.woodDeep, 2);
  s.line(cx + armX, armY, 58, armY - 9, PAL.woodDeep, 2);
  s.line(54, armY - 7, 57, armY - 14, PAL.woodDeep, 2);
}

function drawScarf(s, cx, neckY, style) {
  if (style === 'none') return;
  if (style === 'bowtie') {
    s.poly([[cx - 9, neckY - 3], [cx, neckY + 1], [cx - 9, neckY + 5]], PAL.red);
    s.poly([[cx + 9, neckY - 3], [cx, neckY + 1], [cx + 9, neckY + 5]], PAL.redDark);
    s.rect(cx - 2, neckY - 1, 4, 4, PAL.gold);
    return;
  }
  const palettes = {
    red: [PAL.red, PAL.redHi, PAL.redDark],
    striped: [PAL.red, PAL.leafHi, PAL.leafDark],
    ice: ['#4f8be8', '#9ff5ff', '#2d5aa8'],
    gold: [PAL.gold, PAL.warmHi, PAL.goldDark],
    pink: ['#e87a96', '#ffd4e2', '#b84b6e'],
  };
  const [main, hi, dark] = palettes[style] || palettes.red;
  s.ellipse(cx, neckY, 13, 4, main);
  s.rect(cx - 11, neckY - 3, 22, 2, hi);
  s.poly([[cx + 4, neckY + 1], [cx + 12, neckY + 1], [cx + 14, neckY + 18], [cx + 6, neckY + 19]], main);
  if (style === 'striped') {
    s.rect(cx + 5, neckY + 5, 8, 3, hi);
    s.rect(cx + 6, neckY + 12, 8, 3, hi);
  } else {
    s.rect(cx + 6, neckY + 12, 8, 2, dark);
  }
}

function drawFace(s, cx, headY, face, nose) {
  if (face === 'happy') {
    // Cheerful curved eyes (^ ^) + rosy cheeks
    for (const dx of [-7, 3]) {
      s.rect(cx + dx, headY - 3, 4, 1, PAL.outline);
      s.px(cx + dx - 1, headY - 2, PAL.outline);
      s.px(cx + dx + 4, headY - 2, PAL.outline);
    }
    s.rect(cx - 9, headY + 1, 3, 2, '#f59a9a');
    s.rect(cx + 6, headY + 1, 3, 2, '#f59a9a');
  } else if (face === 'cute') {
    for (const dx of [-7, 3]) {
      s.rect(cx + dx, headY - 5, 4, 5, PAL.outline);
      s.rect(cx + dx, headY - 5, 2, 2, PAL.white);
    }
    s.rect(cx - 9, headY + 1, 3, 2, '#f59a9a');
    s.rect(cx + 6, headY + 1, 3, 2, '#f59a9a');
  } else if (face === 'wink') {
    s.rect(cx - 7, headY - 3, 4, 1, PAL.outline);
    s.px(cx - 8, headY - 2, PAL.outline);
    s.px(cx - 3, headY - 2, PAL.outline);
    s.rect(cx + 3, headY - 5, 3, 4, PAL.outline);
    s.px(cx + 3, headY - 5, PAL.white);
    s.rect(cx - 9, headY + 1, 3, 2, '#f59a9a');
    s.rect(cx + 6, headY + 1, 3, 2, '#f59a9a');
  } else if (face === 'cool') {
    s.rect(cx - 10, headY - 6, 8, 5, '#231a34');
    s.rect(cx + 2, headY - 6, 8, 5, '#231a34');
    s.rect(cx - 2, headY - 5, 4, 2, '#231a34');
    s.px(cx - 8, headY - 5, '#8ef2ff');
    s.px(cx - 7, headY - 4, '#8ef2ff');
    s.px(cx + 4, headY - 5, '#8ef2ff');
    s.px(cx + 5, headY - 4, '#8ef2ff');
  } else {
    for (const x of [cx - 7, cx + 3]) {
      s.rect(x, headY - 5, 3, 4, PAL.outline);
      s.px(x, headY - 5, PAL.white);
    }
  }

  // Nose
  if (nose === 'berry') {
    s.ellipse(cx, headY + 1, 3, 3, PAL.red);
    s.px(cx - 1, headY, PAL.white);
  } else if (nose === 'button') {
    s.rect(cx - 2, headY, 3, 3, PAL.outline);
  } else if (nose === 'ice') {
    s.poly([[cx - 2, headY], [cx - 13, headY + 3], [cx - 2, headY + 5]], '#70b8ff');
    s.line(cx - 3, headY + 1, cx - 10, headY + 2, '#e4fbff');
  } else {
    s.poly([[cx - 2, headY], [cx - 14, headY + 3], [cx - 2, headY + 5]], PAL.warmLow);
  }

  // Mouth
  if (face === 'cute') {
    s.rect(cx - 2, headY + 6, 4, 2, '#8e2742');
  } else {
    for (const [dx, dy] of [[-6, 6], [-3, 7], [0, 8], [3, 7], [6, 6]]) {
      s.rect(cx + dx, headY + dy, 2, 1, PAL.outline);
    }
  }
}

function drawProp(s, cx, chestY, prop) {
  if (prop === 'heart') {
    s.rect(cx - 4, chestY, 3, 3, PAL.red);
    s.rect(cx + 1, chestY, 3, 3, PAL.red);
    s.rect(cx - 3, chestY + 2, 6, 3, PAL.red);
    s.rect(cx - 1, chestY + 5, 2, 2, PAL.redDark);
    s.px(cx - 3, chestY + 1, PAL.white);
    return;
  }
  if (prop === 'star') {
    s.rect(cx - 1, chestY - 2, 3, 9, PAL.gold);
    s.rect(cx - 4, chestY + 1, 9, 3, PAL.gold);
    s.rect(cx - 2, chestY, 5, 5, PAL.warmHi);
    s.px(cx, chestY + 2, PAL.white);
    return;
  }
  if (prop === 'holly') {
    s.ellipse(cx - 4, chestY + 2, 4, 2.5, PAL.leaf);
    s.ellipse(cx + 4, chestY + 2, 4, 2.5, PAL.leafHi);
    s.rect(cx - 2, chestY + 1, 2, 2, PAL.redHi);
    s.rect(cx + 1, chestY + 2, 2, 2, PAL.red);
    return;
  }
  if (prop === 'bell') {
    s.rect(cx - 1, chestY - 3, 2, 2, PAL.redHi);
    s.poly([[cx - 3, chestY - 1], [cx + 3, chestY - 1], [cx + 5, chestY + 5], [cx - 5, chestY + 5]], PAL.gold);
    s.rect(cx - 4, chestY + 5, 8, 1, PAL.goldDark);
    s.rect(cx - 2, chestY, 1, 4, PAL.warmHi);
    s.rect(cx - 1, chestY + 6, 2, 2, PAL.woodDeep);
    return;
  }
  if (prop === 'snowflake') {
    s.rect(cx - 4, chestY + 2, 9, 1, '#8ef2ff');
    s.rect(cx, chestY - 2, 1, 9, '#8ef2ff');
    s.px(cx - 3, chestY - 1, PAL.white);
    s.px(cx + 3, chestY - 1, PAL.white);
    s.px(cx - 3, chestY + 5, PAL.white);
    s.px(cx + 3, chestY + 5, PAL.white);
    s.px(cx, chestY + 2, PAL.white);
    return;
  }
  // Classic coal buttons
  for (const dy of [-2, 5, 13]) s.rect(cx - 2, chestY + dy, 3, 3, PAL.outline);
}

function drawHat(s, cx, hatY, style, rng) {
  if (style === 'none') return;
  if (style === 'santa') {
    s.ellipse(cx, hatY, 14, 3.5, PAL.white);
    s.poly([[cx - 12, hatY - 1], [cx + 2, hatY - 14], [cx + 12, hatY - 1]], PAL.red);
    s.poly([[cx + 1, hatY - 14], [cx + 13, hatY - 9], [cx + 11, hatY - 4], [cx + 3, hatY - 8]], PAL.redDark);
    s.ellipse(cx + 14, hatY - 6, 3.5, 3.5, PAL.white);
    return;
  }
  if (style === 'beanie') {
    s.ellipse(cx, hatY - 3, 13, 9, '#5a6fd0');
    s.rect(cx - 13, hatY - 2, 26, 4, '#f7ece8');
    s.rect(cx - 11, hatY - 6, 22, 2, '#8fa2f0');
    s.ellipse(cx, hatY - 13, 4, 4, '#f7ece8');
    return;
  }
  if (style === 'antlers') {
    for (const d of [-1, 1]) {
      s.line(cx + d * 7, hatY, cx + d * 14, hatY - 12, PAL.woodDark, 3);
      s.line(cx + d * 11, hatY - 7, cx + d * 17, hatY - 9, PAL.woodDark, 2);
      s.line(cx + d * 10, hatY - 6, cx + d * 8, hatY - 13, PAL.wood, 2);
    }
    return;
  }
  if (style === 'crown') {
    const topY = Math.max(2, hatY - 11);
    s.rect(cx - 10, hatY - 5, 20, 5, PAL.gold);
    s.rect(cx - 10, topY, 3, hatY - 4 - topY, '#fff2b8');
    s.rect(cx - 2, Math.max(2, topY - 1), 4, hatY - 3 - topY, '#fff2b8');
    s.rect(cx + 7, topY, 3, hatY - 4 - topY, '#fff2b8');
    s.rect(cx - 10, hatY - 1, 20, 1, PAL.goldDark);
    s.rect(cx - 1, hatY - 4, 2, 2, PAL.red);
    s.px(cx - 6, hatY - 3, '#8ef2ff');
    s.px(cx + 6, hatY - 3, '#8ef2ff');
    return;
  }
  if (style === 'earmuffs') {
    s.rect(cx - 10, hatY - 2, 20, 3, PAL.white);
    s.rect(cx - 12, hatY + 1, 24, 2, PAL.snowHi);
    for (const d of [-1, 1]) {
      s.ellipse(cx + d * 13, hatY + 9, 3.5, 4.5, '#e87a96');
      s.ellipse(cx + d * 13, hatY + 9, 1.5, 2.5, '#ffd4e2');
    }
    return;
  }
  if (style === 'beret') {
    s.ellipse(cx - 1, hatY - 2, 13, 5.5, '#8f6ad0');
    s.rect(cx - 8, hatY - 6, 8, 2, '#b9a4f0');
    s.rect(cx - 11, hatY - 1, 22, 3, '#5a468a');
    s.rect(cx - 1, Math.max(2, hatY - 9), 2, 2, '#5a468a');
    return;
  }
  // Classic top hat
  const topY = Math.max(2, hatY - 15);
  s.ellipse(cx, hatY, 16, 3.5, PAL.iron);
  s.rect(cx - 11, topY, 22, hatY - topY, PAL.iron);
  s.rect(cx - 9, topY + 1, 5, Math.max(4, hatY - topY - 2), PAL.ironHi);
  s.rect(cx - 11, hatY - 6, 22, 4, PAL.red);
  s.rect(cx + 6, hatY - 7, 4, 5, PAL.gold);
  s.clumps(cx - 9, topY, cx + 9, topY, 2.5, PAL.snowHi, rng);
}

export function makeCustomSnowman(parts = {}) {
  const s = createSurface(66, 90);
  const cx = 31;
  const rng = createRng(991225);
  const shape = BODY_SHAPES[parts.body] || BODY_SHAPES.classic;

  const ball = (y, rx, ry) => {
    if (shape.crystal) {
      s.ellipse(cx, y, rx, ry, '#70b8ff');
      s.ellipse(cx - 2, y - 2, rx - 2, ry - 2, '#c8f0ff');
      s.ellipse(cx - 5, y - 5, rx * 0.45, ry * 0.4, PAL.white);
      s.px(cx + Math.round(rx * 0.4), y - 2, PAL.white);
      s.px(cx - Math.round(rx * 0.5), y + 3, '#e4fbff');
    } else {
      s.ellipse(cx, y, rx, ry, PAL.snowShade);
      s.ellipse(cx - 2, y - 2, rx - 2, ry - 2, '#e9e0fb');
      s.ellipse(cx - 6, y - 5, rx * 0.5, ry * 0.45, PAL.white);
    }
  };

  drawArms(s, cx, shape.armX, shape.armY, parts.arms || 'sticks');
  for (const [y, rx, ry] of shape.balls) ball(y, rx, ry);
  drawScarf(s, cx, shape.neckY, parts.scarf || 'red');
  drawFace(s, cx, shape.headY, parts.face || 'smile', parts.nose || 'carrot');
  drawProp(s, cx, shape.chestY, parts.prop || 'buttons');
  drawHat(s, cx, shape.hatY, parts.hat || 'tophat', rng);
  s.clumps(11, 82, 52, 82, 4, PAL.snowHi, rng);

  outline(s.canvas);
  return makeArt(s, cx, 83);
}
