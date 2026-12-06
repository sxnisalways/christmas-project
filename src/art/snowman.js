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

const snowmanIconCache = new Map();

function scale2xSnowIcon(smallCanvas, size = 40) {
  const out = createSurface(size, size);
  out.ctx.imageSmoothingEnabled = false;
  out.ctx.drawImage(smallCanvas, 0, 0, size, size);
  return out.canvas;
}

function drawSnowNoneIcon(s) {
  s.ellipse(20, 20, 10, 10, '#2a336b');
  s.ellipse(20, 20, 7, 7, '#141958');
  s.line(12, 28, 28, 12, '#d23f4c', 3);
  s.line(12, 27, 27, 12, '#f36a68', 1);
}

export function paintSnowmanOptionIcon(catId, optId) {
  const key = `${catId}:${optId}`;
  if (snowmanIconCache.has(key)) return snowmanIconCache.get(key);

  let canvas;
  if (catId === 'body') {
    const s = createSurface(40, 40);
    const frost = optId === 'frost';
    const shadeCol = frost ? '#70b8ff' : PAL.snowShade;
    const midCol = frost ? '#c8f0ff' : '#e9e0fb';
    const miniBall = (y, rx, ry) => {
      s.ellipse(20, y, rx, ry, shadeCol);
      s.ellipse(19, y - 1, rx - 1, ry - 1, midCol);
      s.ellipse(17, y - 2, rx * 0.45, ry * 0.4, PAL.white);
    };
    if (optId === 'chubby') {
      miniBall(28, 12, 10);
      miniBall(15, 8, 7);
      s.px(17, 13, PAL.outline);
      s.px(22, 13, PAL.outline);
      s.rect(18, 15, 3, 2, PAL.warmLow);
    } else if (optId === 'tall') {
      miniBall(32, 7.5, 6);
      miniBall(22, 6, 5);
      miniBall(12, 5, 4.5);
      s.px(18, 10, PAL.outline);
      s.px(21, 10, PAL.outline);
      s.rect(19, 12, 2, 1, PAL.warmLow);
    } else {
      miniBall(31, 9, 7);
      miniBall(21, 7, 5.5);
      miniBall(12, 5.5, 5);
      s.px(18, 10, PAL.outline);
      s.px(21, 10, PAL.outline);
      s.rect(18, 12, 3, 1, frost ? '#70b8ff' : PAL.warmLow);
      if (frost) {
        s.px(26, 28, PAL.white);
        s.px(13, 18, '#8ef2ff');
      }
    }
    outline(s.canvas);
    canvas = s.canvas;
  } else if (catId === 'hat') {
    const s = createSurface(40, 40);
    if (optId === 'none') {
      drawSnowNoneIcon(s);
    } else {
      if (optId === 'earmuffs') {
        s.ellipse(20, 26, 11, 10, '#e9e0fb');
        s.ellipse(17, 23, 5, 4, PAL.white);
        drawHat(s, 20, 17, optId, createRng(991225));
      } else {
        drawHat(s, optId === 'santa' ? 17 : 20, optId === 'santa' ? 28 : 27, optId, createRng(991225));
      }
      outline(s.canvas);
    }
    canvas = s.canvas;
  } else if (catId === 'scarf') {
    const s = createSurface(40, 40);
    if (optId === 'none') {
      drawSnowNoneIcon(s);
    } else {
      drawScarf(s, optId === 'bowtie' ? 20 : 18, optId === 'bowtie' ? 20 : 14, optId);
      outline(s.canvas);
    }
    canvas = s.canvas;
  } else if (catId === 'nose') {
    const sm = createSurface(20, 20);
    sm.ellipse(11, 10, 7, 6.5, '#e9e0fb');
    sm.ellipse(9, 8, 4, 3.5, PAL.white);
    sm.rect(8, 6, 2, 2, PAL.outline);
    sm.rect(13, 6, 2, 2, PAL.outline);
    if (optId === 'berry') {
      sm.ellipse(11, 11, 2.5, 2.5, PAL.red);
      sm.px(10, 10, PAL.white);
    } else if (optId === 'button') {
      sm.rect(9, 10, 3, 3, PAL.outline);
      sm.px(10, 10, '#6a5c8a');
    } else if (optId === 'ice') {
      sm.poly([[11, 9], [3, 11], [11, 13]], '#70b8ff');
      sm.line(10, 10, 5, 11, '#e4fbff');
    } else {
      sm.poly([[11, 9], [3, 11], [11, 13]], PAL.warmLow);
      sm.line(10, 10, 5, 11, PAL.warmHi);
    }
    outline(sm.canvas);
    canvas = scale2xSnowIcon(sm.canvas);
  } else if (catId === 'face') {
    const s = createSurface(40, 40);
    s.ellipse(20, 20, 13, 12, PAL.snowShade);
    s.ellipse(19, 19, 11, 10, '#e9e0fb');
    s.ellipse(16, 15, 6, 4.5, PAL.white);
    drawFace(s, 20, 20, optId, 'carrot');
    outline(s.canvas);
    canvas = s.canvas;
  } else if (catId === 'arms') {
    const s = createSurface(40, 40);
    if (optId === 'sticks' || optId === 'wave') {
      s.ellipse(20, 24, 8, 8, '#e9e0fb');
      s.ellipse(18, 22, 4, 4, PAL.white);
      if (optId === 'wave') {
        s.line(13, 22, 6, 12, PAL.woodDeep, 2);
        s.line(27, 22, 34, 12, PAL.woodDeep, 2);
        s.rect(8, 7, 3, 1, PAL.gold);
        s.rect(9, 6, 1, 3, PAL.gold);
        s.rect(29, 7, 3, 1, PAL.gold);
        s.rect(30, 6, 1, 3, PAL.gold);
      } else {
        s.line(13, 23, 5, 17, PAL.woodDeep, 2);
        s.line(7, 19, 6, 13, PAL.woodDeep, 2);
        s.line(27, 23, 35, 17, PAL.woodDeep, 2);
        s.line(33, 19, 34, 13, PAL.woodDeep, 2);
      }
    } else if (optId === 'broom') {
      s.rect(19, 5, 2, 18, PAL.wood);
      s.poly([[13, 23], [27, 23], [30, 35], [10, 35]], PAL.goldDark);
      s.rect(13, 23, 14, 3, PAL.red);
    } else if (optId === 'lantern') {
      s.rect(18, 6, 4, 3, PAL.iron);
      s.rect(14, 9, 12, 3, PAL.iron);
      s.rect(14, 12, 12, 16, PAL.warm);
      s.rect(16, 14, 5, 11, PAL.warmHi);
      s.rect(13, 28, 14, 3, PAL.iron);
      s.rect(18, 31, 4, 2, PAL.iron);
    } else if (optId === 'gift') {
      s.rect(10, 14, 20, 18, PAL.red);
      s.rect(18, 14, 4, 18, PAL.gold);
      s.rect(10, 21, 20, 4, PAL.gold);
      s.ellipse(15, 11, 4, 2.5, PAL.gold);
      s.ellipse(25, 11, 4, 2.5, PAL.gold);
      s.rect(18, 11, 4, 3, PAL.warmHi);
    } else if (optId === 'candy') {
      s.rect(13, 7, 11, 4, PAL.white);
      s.rect(11, 9, 4, 6, PAL.red);
      s.rect(22, 9, 4, 25, PAL.white);
      for (const y of [13, 21, 29]) s.rect(22, y, 4, 4, PAL.red);
    }
    outline(s.canvas);
    canvas = s.canvas;
  } else {
    const sm = createSurface(20, 20);
    sm.ellipse(10, 10, 8.5, 8.5, '#e9e0fb');
    sm.ellipse(8, 8, 4.5, 4, PAL.white);
    if (optId === 'buttons') {
      for (const y of [4, 9, 14]) sm.rect(9, y, 2, 2, PAL.outline);
    } else {
      drawProp(sm, 10, 8, optId);
    }
    outline(sm.canvas);
    canvas = scale2xSnowIcon(sm.canvas);
  }

  snowmanIconCache.set(key, canvas);
  return canvas;
}
