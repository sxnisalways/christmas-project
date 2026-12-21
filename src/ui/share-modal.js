// 9:16 IG Story Share Modal (Style 2): renders a crisp 720x1280 postcard
// directly from the live village giant tree on Canvas (no external images).
import { createModal } from './modal.js';
import { createRng } from '../art/painter.js';
import { decorateGiantTree } from '../art/trees.js';
import { paintChibi } from '../art/characters.js';
import { DEFAULT_TREE } from '../world/decorations.js';
import { censorText } from '../net/profanity.js';
import { paintWishOrnamentIcon } from './tree-decorator.js';
import { RARITY_META } from '../data/fortunes.js';
import { drawPixelSnowGlobe } from './fortune-modal.js';

const STORY_W = 720;
const STORY_H = 1280;
const DEFAULT_INVITE = 'แวะมาเดินเล่นและแขวนคำอวยพรในหมู่บ้านหิมะด้วยกันนะ';
const SHARE_TEXT = 'แวะมาเดินเล่น แขวนคำอวยพร และเก็บภาพความทรงจำด้วยกันนะ ✨';
const FORTUNE_SHARE_TEXT = 'ฉันได้คำทำนายปี 2027 จากซุ้มลูกแก้วหิมะแล้ว! ลองมาเขย่าดูกัน ✨';

function cleanShareUrl() {
  if (typeof window === 'undefined' || !window.location) return 'https://christmas-project-eight.vercel.app/';
  return `${window.location.origin}${window.location.pathname}`;
}

export function buildShareUrl({ mode = 'wish', wish = null } = {}) {
  const base = cleanShareUrl();
  if (mode === 'wish' && wish && wish.userId && wish.userId !== 'local-self') {
    return `${base}?wish=${encodeURIComponent(wish.userId)}`;
  }
  return base;
}

function isTouchDevice() {
  return Boolean(
    (typeof window !== 'undefined' && window.matchMedia && matchMedia('(pointer: coarse)').matches)
    || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0),
  );
}

function isIOSDevice() {
  return typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode PNG'));
    }, 'image/png');
  });
}

const thaiSegmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('th', { granularity: 'word' })
  : null;

export function wrapTextLines(g, text, maxWidth, maxLines = 3) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const tokens = thaiSegmenter
    ? Array.from(thaiSegmenter.segment(clean), (s) => s.segment)
    : clean.split(/(\s+)/);
  const lines = [];
  let line = '';
  const pushCharWrap = (token) => {
    let chunk = '';
    for (const ch of Array.from(token)) {
      const test = chunk + ch;
      if (g.measureText(test).width > maxWidth && chunk) {
        lines.push(chunk.trimEnd());
        chunk = ch;
        if (lines.length >= maxLines) return '';
      } else {
        chunk = test;
      }
    }
    return chunk;
  };
  for (const tok of tokens) {
    if (!tok) continue;
    const isSpace = /^\s+$/.test(tok);
    if (isSpace && !line) continue;
    const test = line + tok;
    if (g.measureText(test.trimEnd()).width <= maxWidth) {
      line = test;
      continue;
    }
    if (isSpace) {
      if (line.trimEnd()) lines.push(line.trimEnd());
      line = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    if (line.trimEnd()) {
      lines.push(line.trimEnd());
      line = '';
      if (lines.length >= maxLines) break;
    }
    if (g.measureText(tok).width > maxWidth) {
      line = pushCharWrap(tok);
      if (lines.length >= maxLines) break;
    } else {
      line = tok;
    }
  }
  if (line.trimEnd() && lines.length < maxLines) lines.push(line.trimEnd());
  return lines.slice(0, maxLines);
}

function drawRoundedRect(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

function drawFourPointStar(g, cx, cy, outer, inner, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(cx, cy - outer);
  g.lineTo(cx + inner, cy - inner);
  g.lineTo(cx + outer, cy);
  g.lineTo(cx + inner, cy + inner);
  g.lineTo(cx, cy + outer);
  g.lineTo(cx - inner, cy + inner);
  g.lineTo(cx - outer, cy);
  g.lineTo(cx - inner, cy - inner);
  g.closePath();
  g.fill();
}

export function renderStoryCanvas(targetCanvas, { scene, treeConfig, wish = null, playerName = '' }) {
  targetCanvas.width = STORY_W;
  targetCanvas.height = STORY_H;
  const g = targetCanvas.getContext('2d', { alpha: false });
  const rng = createRng(20261225);

  // 1. Deep night-sky gradient
  const sky = g.createLinearGradient(0, 0, 0, STORY_H);
  sky.addColorStop(0, '#090d2a');
  sky.addColorStop(0.32, '#10184a');
  sky.addColorStop(0.68, '#1a2561');
  sky.addColorStop(1, '#0c1032');
  g.fillStyle = sky;
  g.fillRect(0, 0, STORY_W, STORY_H);

  // 2. Soft aurora ribbons across the upper sky
  g.save();
  const auroraA = g.createRadialGradient(STORY_W * 0.28, 250, 20, STORY_W * 0.28, 250, 320);
  auroraA.addColorStop(0, 'rgba(98, 245, 168, 0.22)');
  auroraA.addColorStop(0.55, 'rgba(142, 242, 255, 0.10)');
  auroraA.addColorStop(1, 'rgba(16, 24, 74, 0)');
  g.fillStyle = auroraA;
  g.fillRect(0, 0, STORY_W, 560);

  const auroraB = g.createRadialGradient(STORY_W * 0.72, 290, 20, STORY_W * 0.72, 290, 300);
  auroraB.addColorStop(0, 'rgba(185, 164, 240, 0.22)');
  auroraB.addColorStop(0.5, 'rgba(142, 242, 255, 0.08)');
  auroraB.addColorStop(1, 'rgba(16, 24, 74, 0)');
  g.fillStyle = auroraB;
  g.fillRect(0, 0, STORY_W, 580);
  g.restore();

  // 3. Stars & gentle snow
  for (let i = 0; i < 64; i++) {
    const sx = Math.round(28 + rng() * (STORY_W - 56));
    const sy = Math.round(36 + rng() * 540);
    const r = rng() < 0.22 ? 3 : 2;
    g.fillStyle = rng() < 0.35 ? 'rgba(255, 241, 180, 0.9)' : 'rgba(255, 255, 255, 0.78)';
    g.fillRect(sx, sy, r, r);
  }
  for (let i = 0; i < 16; i++) {
    drawFourPointStar(
      g,
      44 + rng() * (STORY_W - 88),
      58 + rng() * 420,
      5 + rng() * 5,
      1.6,
      i % 2 ? 'rgba(255, 241, 180, 0.75)' : 'rgba(228, 251, 255, 0.65)',
    );
  }

  // 4. Snowy village hill behind the tree
  g.fillStyle = '#c8c4e8';
  g.beginPath();
  g.ellipse(STORY_W / 2, 845, 520, 118, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = '#ede8ff';
  g.beginPath();
  g.ellipse(STORY_W / 2, 868, 520, 116, 0, Math.PI, 0);
  g.fill();
  const groundFade = g.createLinearGradient(0, 790, 0, STORY_H);
  groundFade.addColorStop(0, 'rgba(18, 24, 68, 0)');
  groundFade.addColorStop(0.28, 'rgba(14, 19, 54, 0.78)');
  groundFade.addColorStop(1, '#0c1032');
  g.fillStyle = groundFade;
  g.fillRect(0, 790, STORY_W, STORY_H - 790);

  // 5. Thin double gold storybook inner frame
  g.strokeStyle = 'rgba(255, 211, 90, 0.72)';
  g.lineWidth = 3;
  g.strokeRect(26, 26, STORY_W - 52, STORY_H - 52);
  g.strokeStyle = 'rgba(255, 241, 180, 0.32)';
  g.lineWidth = 1.5;
  g.strokeRect(36, 36, STORY_W - 72, STORY_H - 72);

  // 6. Top glowing gold title
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 50px Georgia, "Times New Roman", serif';
  g.shadowColor = 'rgba(255, 211, 90, 0.75)';
  g.shadowBlur = 18;
  const titleGrad = g.createLinearGradient(0, 96, 0, 152);
  titleGrad.addColorStop(0, '#fffdf2');
  titleGrad.addColorStop(0.55, '#fff1b4');
  titleGrad.addColorStop(1, '#e8ae38');
  g.fillStyle = titleGrad;
  g.fillText('Christmas Wonderland', STORY_W / 2, 126);
  g.restore();

  // Divider with centered 4-point star
  g.strokeStyle = 'rgba(255, 211, 90, 0.75)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(STORY_W / 2 - 150, 174);
  g.lineTo(STORY_W / 2 - 18, 174);
  g.moveTo(STORY_W / 2 + 18, 174);
  g.lineTo(STORY_W / 2 + 150, 174);
  g.stroke();
  drawFourPointStar(g, STORY_W / 2, 174, 10, 3, '#ffd35a');

  // 7. Giant pixel-art Christmas tree (crisp 3x nearest-neighbor)
  const treeArt = decorateGiantTree(scene.treeBase, treeConfig || DEFAULT_TREE);
  const treeScale = 3;
  const treeW = treeArt.image.width * treeScale;
  const treeH = treeArt.image.height * treeScale;
  const treeX = Math.round((STORY_W - treeW) / 2);
  const treeY = 216;

  // Soft golden aura behind tree
  const treeGlow = g.createRadialGradient(STORY_W / 2, treeY + treeH * 0.52, 40, STORY_W / 2, treeY + treeH * 0.52, 290);
  treeGlow.addColorStop(0, 'rgba(255, 214, 110, 0.24)');
  treeGlow.addColorStop(1, 'rgba(255, 214, 110, 0)');
  g.fillStyle = treeGlow;
  g.fillRect(0, treeY - 40, STORY_W, treeH + 80);

  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(treeArt.image, treeX, treeY, treeW, treeH);
  // Warm glowing wish bulbs
  for (const b of treeArt.bulbs) {
    const bx = treeX + b.x * treeScale;
    const by = treeY + b.y * treeScale;
    const bs = b.size * treeScale;
    g.fillStyle = 'rgba(255, 241, 180, 0.28)';
    g.fillRect(bx - 3, by - 3, bs + 6, bs + 6);
    g.fillStyle = b.color;
    g.fillRect(bx, by, bs, bs);
  }
  g.restore();

  // Falling snowflakes in foreground
  for (let i = 0; i < 42; i++) {
    const fx = Math.round(44 + rng() * (STORY_W - 88));
    const fy = Math.round(200 + rng() * 620);
    const sz = rng() < 0.25 ? 4 : 3;
    g.fillStyle = `rgba(255, 255, 255, ${(0.35 + rng() * 0.5).toFixed(2)})`;
    g.fillRect(fx, fy, sz, sz);
  }

  // 8. Warm cream ribbon card under the tree
  const cardX = 68;
  const cardW = STORY_W - cardX * 2;
  const cardY = 824;
  const cardH = 204;

  g.fillStyle = 'rgba(8, 6, 30, 0.55)';
  drawRoundedRect(g, cardX + 4, cardY + 6, cardW, cardH, 14);
  g.fill();

  g.fillStyle = '#fff8e6';
  g.strokeStyle = '#241639';
  g.lineWidth = 4;
  drawRoundedRect(g, cardX, cardY, cardW, cardH, 14);
  g.fill();
  g.stroke();

  g.save();
  g.setLineDash([8, 6]);
  g.strokeStyle = '#c99272';
  g.lineWidth = 2.5;
  drawRoundedRect(g, cardX + 10, cardY + 10, cardW - 20, cardH - 20, 10);
  g.stroke();
  g.restore();

  const ornamentCanvas = paintWishOrnamentIcon(wish && wish.ornament ? wish.ornament : 'star');
  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(ornamentCanvas, STORY_W / 2 - 22, cardY - 22, 44, 44);
  g.restore();

  const displayName = censorText((wish && wish.name) || playerName || 'เพื่อนในหมู่บ้าน');
  const displayMsg = wish && wish.message ? censorText(wish.message) : DEFAULT_INVITE;
  const recipient = wish && wish.recipient ? censorText(wish.recipient) : '';

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.direction = 'ltr';
  if (recipient) {
    g.font = '700 22px system-ui, -apple-system, sans-serif';
    g.fillStyle = '#8e2742';
    g.fillText(`ถึง ${recipient}`, STORY_W / 2, cardY + 46);
  }
  const msgLen = Array.from(displayMsg).length;
  const msgFontSize = msgLen <= 28 ? 32 : msgLen <= 64 ? 26 : 23;
  const lineGap = msgLen <= 28 ? 40 : msgLen <= 64 ? 34 : 31;
  g.font = `700 ${msgFontSize}px system-ui, -apple-system, sans-serif`;
  g.fillStyle = '#241639';
  const msgLines = wrapTextLines(g, displayMsg, cardW - 60, 3);
  const startMsgY = recipient
    ? cardY + 104 - ((msgLines.length - 1) * (lineGap / 2))
    : cardY + 96 - ((msgLines.length - 1) * (lineGap / 2));
  msgLines.forEach((line, idx) => {
    g.fillText(line, STORY_W / 2, startMsgY + idx * lineGap);
  });

  g.font = '700 20px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#5c4678';
  g.fillText(`— ${displayName}`, STORY_W / 2, cardY + cardH - 34);

  // 9. Bottom invite text (vector 4-point stars instead of emoji for iOS Safari centering)
  const inviteText = 'แวะมาแขวนคำอวยพรด้วยกันนะ';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.direction = 'ltr';
  g.font = '700 24px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#fff1b4';
  g.fillText(inviteText, STORY_W / 2, 1084);
  const inviteHalfW = g.measureText(inviteText).width / 2;
  drawFourPointStar(g, STORY_W / 2 - inviteHalfW - 18, 1084, 8, 2.5, '#ffd35a');
  drawFourPointStar(g, STORY_W / 2 + inviteHalfW + 18, 1084, 8, 2.5, '#ffd35a');

  const stickW = 410;
  const stickH = 82;
  const stickX = Math.round((STORY_W - stickW) / 2);
  const stickY = 1122;
  g.save();
  g.fillStyle = 'rgba(255, 248, 230, 0.14)';
  drawRoundedRect(g, stickX, stickY, stickW, stickH, 16);
  g.fill();
  g.setLineDash([10, 8]);
  g.strokeStyle = 'rgba(255, 211, 90, 0.85)';
  g.lineWidth = 3;
  drawRoundedRect(g, stickX, stickY, stickW, stickH, 16);
  g.stroke();
  g.restore();

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.direction = 'ltr';
  g.font = '700 22px system-ui, -apple-system, sans-serif';
  g.fillStyle = 'rgba(255, 248, 230, 0.92)';
  g.fillText('[ แปะสติกเกอร์ลิงก์ตรงนี้ ]', STORY_W / 2, stickY + stickH / 2 + 1);

  return targetCanvas;
}

export function renderFortuneStoryCanvas(targetCanvas, {
  fortune,
  playerName = '',
  scene = null,
  treeConfig = null,
  playerLook = null,
} = {}) {
  targetCanvas.width = STORY_W;
  targetCanvas.height = STORY_H;
  const g = targetCanvas.getContext('2d', { alpha: false });
  const rng = createRng(20270101);
  const meta = RARITY_META[fortune && fortune.rarity] || RARITY_META.COMMON;
  const isSecret = Boolean(fortune && fortune.rarity === 'SECRET');

  // 1. Deep night sky backdrop
  const sky = g.createLinearGradient(0, 0, 0, STORY_H);
  sky.addColorStop(0, isSecret ? '#181038' : '#090d2a');
  sky.addColorStop(0.35, isSecret ? '#291a52' : '#11184c');
  sky.addColorStop(0.7, isSecret ? '#38225e' : '#1a2561');
  sky.addColorStop(1, '#0c1032');
  g.fillStyle = sky;
  g.fillRect(0, 0, STORY_W, STORY_H);

  // Soft aura
  const aura = g.createRadialGradient(STORY_W / 2, 430, 30, STORY_W / 2, 430, 340);
  aura.addColorStop(0, isSecret ? 'rgba(255, 211, 90, 0.36)' : 'rgba(142, 242, 255, 0.22)');
  aura.addColorStop(0.55, isSecret ? 'rgba(255, 241, 180, 0.12)' : 'rgba(185, 164, 240, 0.10)');
  aura.addColorStop(1, 'rgba(16, 24, 74, 0)');
  g.fillStyle = aura;
  g.fillRect(0, 120, STORY_W, 640);

  // 2. Stars
  for (let i = 0; i < 64; i++) {
    const sx = Math.round(28 + rng() * (STORY_W - 56));
    const sy = Math.round(36 + rng() * 680);
    const r = rng() < 0.24 ? 3 : 2;
    g.fillStyle = rng() < 0.45 ? 'rgba(255, 241, 180, 0.92)' : 'rgba(255, 255, 255, 0.78)';
    g.fillRect(sx, sy, r, r);
  }
  for (let i = 0; i < 16; i++) {
    drawFourPointStar(
      g,
      44 + rng() * (STORY_W - 88),
      56 + rng() * 520,
      5 + rng() * 5,
      1.6,
      isSecret || i % 2 ? 'rgba(255, 241, 180, 0.85)' : 'rgba(228, 251, 255, 0.65)',
    );
  }

  // 3. Double gold storybook border
  g.strokeStyle = isSecret ? '#ffd35a' : 'rgba(255, 211, 90, 0.78)';
  g.lineWidth = isSecret ? 4 : 3;
  g.strokeRect(26, 26, STORY_W - 52, STORY_H - 52);
  g.strokeStyle = isSecret ? 'rgba(255, 248, 214, 0.55)' : 'rgba(255, 241, 180, 0.34)';
  g.lineWidth = 1.5;
  g.strokeRect(36, 36, STORY_W - 72, STORY_H - 72);

  // 4. Title & subheader
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 46px Georgia, "Times New Roman", serif';
  g.shadowColor = 'rgba(255, 211, 90, 0.78)';
  g.shadowBlur = 18;
  const titleGrad = g.createLinearGradient(0, 82, 0, 134);
  titleGrad.addColorStop(0, '#fffdf2');
  titleGrad.addColorStop(0.55, '#fff1b4');
  titleGrad.addColorStop(1, '#e8ae38');
  g.fillStyle = titleGrad;
  g.fillText('Christmas Wonderland', STORY_W / 2, 108);
  g.restore();

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 26px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#fff1b4';
  g.fillText('คำทำนายลูกแก้วหิมะ ปี 2027', STORY_W / 2, 162);

  // Divider
  g.strokeStyle = 'rgba(255, 211, 90, 0.72)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(STORY_W / 2 - 140, 196);
  g.lineTo(STORY_W / 2 - 18, 196);
  g.moveTo(STORY_W / 2 + 18, 196);
  g.lineTo(STORY_W / 2 + 140, 196);
  g.stroke();
  drawFourPointStar(g, STORY_W / 2, 196, 9, 2.8, '#ffd35a');

  // 5. Pixel Snow Globe with player's decorated tree + player avatar inside
  const treeCanvas = scene && scene.treeBase
    ? decorateGiantTree(scene.treeBase, treeConfig || DEFAULT_TREE).image
    : null;
  const avatarLook = playerLook || (scene && scene.player ? scene.player.look : null);
  const avatarCanvas = avatarLook ? paintChibi(avatarLook, 'stand') : null;
  drawPixelSnowGlobe(g, STORY_W / 2, 392, 2.35, {
    rarity: fortune ? fortune.rarity : 'COMMON',
    time: 0.4,
    treeCanvas,
    avatarCanvas,
  });

  // 6. Rarity pill badge
  const pillW = isSecret ? 250 : 210;
  const pillH = 48;
  const pillX = Math.round((STORY_W - pillW) / 2);
  const pillY = 582;
  g.fillStyle = meta.bg;
  g.strokeStyle = meta.border;
  g.lineWidth = 4;
  drawRoundedRect(g, pillX, pillY, pillW, pillH, 24);
  g.fill();
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 24px system-ui, -apple-system, sans-serif';
  g.fillStyle = meta.text;
  g.fillText(meta.label, STORY_W / 2, pillY + pillH / 2 + 1);

  // 7. Cream parchment fortune card
  const cardX = 56;
  const cardW = STORY_W - cardX * 2;
  const cardY = 656;
  const cardH = 386;

  g.fillStyle = 'rgba(8, 6, 30, 0.55)';
  drawRoundedRect(g, cardX + 5, cardY + 7, cardW, cardH, 16);
  g.fill();

  g.fillStyle = isSecret ? '#fffdf0' : '#fff8e6';
  g.strokeStyle = isSecret ? '#ffd35a' : '#241639';
  g.lineWidth = 5;
  drawRoundedRect(g, cardX, cardY, cardW, cardH, 16);
  g.fill();
  g.stroke();

  g.save();
  g.setLineDash([8, 6]);
  g.strokeStyle = isSecret ? '#d9961f' : '#c99272';
  g.lineWidth = 2.5;
  drawRoundedRect(g, cardX + 12, cardY + 12, cardW - 24, cardH - 24, 12);
  g.stroke();
  g.restore();

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.direction = 'ltr';
  g.font = '700 20px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#8e2742';
  g.fillText('ฉายาปี 2026', STORY_W / 2, cardY + 46);

  const titleText = fortune ? fortune.title : '';
  g.font = '800 28px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#241639';
  const titleLines = wrapTextLines(g, titleText, cardW - 60, 2);
  titleLines.forEach((line, idx) => {
    g.fillText(line, STORY_W / 2, cardY + 86 + idx * 36);
  });

  const predStartY = cardY + (titleLines.length > 1 ? 168 : 146);
  const predText = fortune ? fortune.prediction : '';
  g.font = '600 23px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#3a2c54';
  const predLines = wrapTextLines(g, predText, cardW - 64, 5);
  predLines.forEach((line, idx) => {
    g.fillText(line, STORY_W / 2, predStartY + idx * 33);
  });

  // Lucky item box
  const itemText = `ไอเทมนำโชค: ${fortune ? fortune.item : ''}`;
  g.fillStyle = isSecret ? '#fff0b3' : '#f2e6ff';
  g.strokeStyle = isSecret ? '#d9961f' : '#6a3fa8';
  g.lineWidth = 2.5;
  drawRoundedRect(g, cardX + 34, cardY + cardH - 94, cardW - 68, 48, 12);
  g.fill();
  g.stroke();
  g.font = '700 21px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#241639';
  g.fillText(wrapTextLines(g, itemText, cardW - 96, 1)[0] || itemText, STORY_W / 2, cardY + cardH - 69);

  if (playerName) {
    g.font = '700 18px system-ui, -apple-system, sans-serif';
    g.fillStyle = '#6c568c';
    g.fillText(`— ${censorText(playerName)}`, STORY_W / 2, cardY + cardH - 26);
  }

  // 8. Bottom invite & link sticker box
  const inviteText = 'มาเขย่าลูกแก้วทำนายปี 2027 กัน';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 24px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#fff1b4';
  g.fillText(inviteText, STORY_W / 2, 1086);
  const inviteHalfW = g.measureText(inviteText).width / 2;
  drawFourPointStar(g, STORY_W / 2 - inviteHalfW - 18, 1086, 8, 2.5, '#ffd35a');
  drawFourPointStar(g, STORY_W / 2 + inviteHalfW + 18, 1086, 8, 2.5, '#ffd35a');

  const stickW = 430;
  const stickH = 82;
  const stickX = Math.round((STORY_W - stickW) / 2);
  const stickY = 1126;
  g.save();
  g.fillStyle = 'rgba(255, 248, 230, 0.14)';
  drawRoundedRect(g, stickX, stickY, stickW, stickH, 16);
  g.fill();
  g.setLineDash([10, 8]);
  g.strokeStyle = 'rgba(255, 211, 90, 0.85)';
  g.lineWidth = 3;
  drawRoundedRect(g, stickX, stickY, stickW, stickH, 16);
  g.stroke();
  g.restore();

  g.font = '700 22px system-ui, -apple-system, sans-serif';
  g.fillStyle = 'rgba(255, 248, 230, 0.94)';
  g.fillText('[ แปะสติกเกอร์ลิงก์ตรงนี้ ✨ ]', STORY_W / 2, stickY + stickH / 2 + 1);

  return targetCanvas;
}

export function createShareModal(root, {
  scene,
  getTreeConfig = null,
  getPlayerName = null,
  fallbackRoot = null,
} = {}) {
  if (!root) {
    return { open() {}, close() {}, get isOpen() { return false; } };
  }
  const previewCanvas = root.querySelector('[data-share-canvas]');
  const saveBtn = root.querySelector('[data-share-save]');
  const nativeBtn = root.querySelector('[data-share-native]');
  const copyBtn = root.querySelector('[data-share-copy]');
  const statusEl = root.querySelector('[data-share-status]');
  const fallbackImg = fallbackRoot ? fallbackRoot.querySelector('img') : null;
  const fallbackCloseBtn = fallbackRoot ? fallbackRoot.querySelector('[data-close]') : null;

  let currentMode = 'wish';
  let currentWish = null;
  let currentFortune = null;
  let saving = false;

  const modal = createModal(root);

  function setStatus(text = '', isError = false) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.hidden = !text;
    statusEl.classList.toggle('error', isError);
  }

  function showFallback(dataUrl) {
    if (!fallbackRoot || !fallbackImg) return;
    fallbackImg.src = dataUrl;
    fallbackRoot.hidden = false;
    if (fallbackCloseBtn) fallbackCloseBtn.focus({ preventScroll: true });
  }

  function redraw() {
    if (!previewCanvas) return;
    const playerName = getPlayerName ? getPlayerName() : '';
    if (currentMode === 'fortune' && currentFortune) {
      renderFortuneStoryCanvas(previewCanvas, {
        fortune: currentFortune,
        playerName,
        scene,
        treeConfig: getTreeConfig ? getTreeConfig() : DEFAULT_TREE,
        playerLook: scene && scene.player ? scene.player.look : null,
      });
      return;
    }
    renderStoryCanvas(previewCanvas, {
      scene,
      treeConfig: getTreeConfig ? getTreeConfig() : DEFAULT_TREE,
      wish: currentWish,
      playerName,
    });
  }

  async function copyInviteLink() {
    const url = buildShareUrl({ mode: currentMode, wish: currentWish });
    const hasWishParam = url.includes('?wish=');
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        setStatus(hasWishParam ? 'คัดลอกลิงก์จดหมายคำอวยพรแล้ว 💌' : 'คัดลอกลิงก์ชวนเพื่อนแล้ว ✨');
        return true;
      }
    } catch { /* fallback below */ }
    try {
      const temp = document.createElement('textarea');
      temp.value = url;
      temp.setAttribute('readonly', '');
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.append(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
      setStatus(hasWishParam ? 'คัดลอกลิงก์จดหมายคำอวยพรแล้ว 💌' : 'คัดลอกลิงก์ชวนเพื่อนแล้ว ✨');
      return true;
    } catch {
      setStatus(url, true);
      return false;
    }
  }

  async function saveStoryPng() {
    if (!previewCanvas || saving) return;
    saving = true;
    if (saveBtn) saveBtn.disabled = true;
    setStatus('กำลังสร้างรูปสตอรี่...');
    try {
      redraw();
      const dataUrl = previewCanvas.toDataURL('image/png');
      const filename = currentMode === 'fortune'
        ? 'christmas-wonderland-fortune-2027.png'
        : 'christmas-wonderland-story.png';
      const blob = await canvasToPngBlob(previewCanvas);

      if (isTouchDevice() && typeof navigator.share === 'function' && typeof File === 'function') {
        try {
          const file = new File([blob], filename, { type: 'image/png' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'Christmas Wonderland' });
            setStatus('เปิดเมนูแชร์รูปแล้ว ✨');
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') {
            setStatus('');
            return;
          }
        }
      }

      if (isIOSDevice()) {
        setStatus('กดค้างที่รูปเพื่อบันทึกลงเครื่องได้เลย');
        showFallback(dataUrl);
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatus('บันทึกรูปสตอรี่ (9:16) แล้ว ✨');
    } catch (err) {
      console.error('Failed to export story image:', err);
      setStatus('บันทึกรูปไม่สำเร็จ ลองกดอีกครั้งนะ', true);
    } finally {
      saving = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  async function shareLinkNative() {
    const url = buildShareUrl({ mode: currentMode, wish: currentWish });
    const text = currentMode === 'fortune' ? FORTUNE_SHARE_TEXT : SHARE_TEXT;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Christmas Wonderland',
          text,
          url,
        });
        setStatus('แชร์ลิงก์เรียบร้อยแล้ว ✨');
      } catch (err) {
        if (err && err.name === 'AbortError') {
          setStatus('');
          return;
        }
        await copyInviteLink();
      }
    } else {
      await copyInviteLink();
    }
  }

  if (saveBtn) saveBtn.addEventListener('click', saveStoryPng);
  if (nativeBtn) nativeBtn.addEventListener('click', shareLinkNative);
  if (copyBtn) copyBtn.addEventListener('click', copyInviteLink);

  function open({ wish = null, fortune = null, mode = null } = {}) {
    currentMode = mode || (fortune ? 'fortune' : 'wish');
    currentWish = wish;
    currentFortune = fortune;
    setStatus('');
    redraw();
    modal.open();
  }

  return {
    open,
    close: modal.close,
    redraw,
    get isOpen() { return modal.isOpen; },
  };
}
