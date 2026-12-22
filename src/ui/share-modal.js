// 9:16 IG Story Share Modal (Style 2): renders a crisp 720x1280 postcard
// directly from the live village giant tree on Canvas (no external images).
import { createModal } from './modal.js';
import { fillCenteredText, wrapThaiText } from './canvas-text.js';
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

export function wrapTextLines(g, text, maxWidth, maxLines = 3) {
  return wrapThaiText(g, text, maxWidth, maxLines);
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

  // 6. Top glowing gold title (Safari-safe centered text)
  g.save();
  g.textBaseline = 'middle';
  g.font = '800 50px Georgia, "Times New Roman", serif';
  g.shadowColor = 'rgba(255, 211, 90, 0.75)';
  g.shadowBlur = 18;
  const titleGrad = g.createLinearGradient(0, 96, 0, 152);
  titleGrad.addColorStop(0, '#fffdf2');
  titleGrad.addColorStop(0.55, '#fff1b4');
  titleGrad.addColorStop(1, '#e8ae38');
  g.fillStyle = titleGrad;
  fillCenteredText(g, 'Christmas Wonderland', STORY_W / 2, 126, STORY_W - 96);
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

  g.textBaseline = 'middle';
  if (recipient) {
    g.font = '700 22px system-ui, -apple-system, sans-serif';
    g.fillStyle = '#8e2742';
    fillCenteredText(g, `ถึง ${recipient}`, STORY_W / 2, cardY + 46, cardW - 60);
  }
  const msgLen = Array.from(displayMsg).length;
  const msgFontSize = msgLen <= 28 ? 32 : msgLen <= 64 ? 26 : 23;
  const lineGap = msgLen <= 28 ? 40 : msgLen <= 64 ? 34 : 31;
  g.font = `700 ${msgFontSize}px system-ui, -apple-system, sans-serif`;
  g.fillStyle = '#241639';
  const msgLines = wrapThaiText(g, displayMsg, cardW - 60, 3);
  const startMsgY = recipient
    ? cardY + 104 - ((msgLines.length - 1) * (lineGap / 2))
    : cardY + 96 - ((msgLines.length - 1) * (lineGap / 2));
  msgLines.forEach((line, idx) => {
    fillCenteredText(g, line, STORY_W / 2, startMsgY + idx * lineGap, cardW - 60);
  });

  g.font = '700 20px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#5c4678';
  fillCenteredText(g, `— ${displayName}`, STORY_W / 2, cardY + cardH - 34, cardW - 60);

  // 9. Bottom invite text (vector 4-point stars + Safari-safe centering)
  const inviteText = 'แวะมาแขวนคำอวยพรด้วยกันนะ';
  g.textBaseline = 'middle';
  g.font = '700 24px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#fff1b4';
  const inviteDrawW = fillCenteredText(g, inviteText, STORY_W / 2, 1084, STORY_W - 140);
  const inviteHalfW = inviteDrawW / 2;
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

  g.textBaseline = 'middle';
  g.font = '700 22px system-ui, -apple-system, sans-serif';
  g.fillStyle = 'rgba(255, 248, 230, 0.92)';
  fillCenteredText(g, '[ แปะสติกเกอร์ลิงก์ตรงนี้ ✨ ]', STORY_W / 2, stickY + stickH / 2 + 1, stickW - 28);

  return targetCanvas;
}

export const FORTUNE_THEME_KEY = 'cw.v1.fortune_card_theme';
export const FORTUNE_THEMES = ['tarot', 'ticket', 'gacha'];

const RARITY_PALETTE = {
  COMMON: {
    primary: '#3d56a8',
    primaryDark: '#1f2f66',
    accent: '#8ef2ff',
    hi: '#dff7ff',
    glow: 'rgba(110, 215, 255, 0.36)',
    auroraA: 'rgba(90, 215, 255, 0.25)',
    auroraB: 'rgba(125, 148, 255, 0.16)',
    ray: 'rgba(142, 242, 255, 0.18)',
    itemBg: '#344c99',
    itemText: '#fff8e6',
    frameOuter: '#70c8ff',
    frameInner: '#dff7ff',
    bgTop: '#080c2c',
    bgMid: '#12205a',
    bgBot: '#090e2e',
  },
  RARE: {
    primary: '#6d3db5',
    primaryDark: '#361b60',
    accent: '#d8b4ff',
    hi: '#f2e4ff',
    glow: 'rgba(195, 140, 255, 0.38)',
    auroraA: 'rgba(195, 130, 255, 0.27)',
    auroraB: 'rgba(115, 175, 255, 0.16)',
    ray: 'rgba(210, 165, 255, 0.20)',
    itemBg: '#5e34a1',
    itemText: '#fff8e6',
    frameOuter: '#c490ff',
    frameInner: '#f2e4ff',
    bgTop: '#120b33',
    bgMid: '#261860',
    bgBot: '#0e0a2c',
  },
  EPIC: {
    primary: '#c22959',
    primaryDark: '#591229',
    accent: '#ff9ec0',
    hi: '#ffe0a3',
    glow: 'rgba(255, 118, 165, 0.40)',
    auroraA: 'rgba(255, 118, 168, 0.28)',
    auroraB: 'rgba(255, 200, 108, 0.20)',
    ray: 'rgba(255, 168, 130, 0.22)',
    itemBg: '#ad2450',
    itemText: '#fff8e6',
    frameOuter: '#ff8fb4',
    frameInner: '#ffd35a',
    bgTop: '#1f0b2e',
    bgMid: '#45153e',
    bgBot: '#160926',
  },
  SECRET: {
    primary: '#e8a825',
    primaryDark: '#694108',
    accent: '#ffd35a',
    hi: '#fff8d6',
    glow: 'rgba(255, 215, 90, 0.48)',
    auroraA: 'rgba(255, 218, 100, 0.34)',
    auroraB: 'rgba(255, 160, 210, 0.18)',
    ray: 'rgba(255, 224, 112, 0.26)',
    itemBg: '#ffd35a',
    itemText: '#241639',
    frameOuter: '#ffd35a',
    frameInner: '#fff8d6',
    bgTop: '#191038',
    bgMid: '#33205a',
    bgBot: '#120b2c',
  },
};

function sanitizeFortuneTheme(theme) {
  return FORTUNE_THEMES.includes(theme) ? theme : 'tarot';
}

function readSavedFortuneTheme() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'tarot';
    return sanitizeFortuneTheme(window.localStorage.getItem(FORTUNE_THEME_KEY));
  } catch {
    return 'tarot';
  }
}

function saveFortuneTheme(theme) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FORTUNE_THEME_KEY, sanitizeFortuneTheme(theme));
  } catch { /* ignore */ }
}

function drawCrescentMoon(g, cx, cy, r, bgColor, moonColor = '#ffd35a') {
  g.save();
  g.fillStyle = moonColor;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = bgColor;
  g.beginPath();
  g.arc(cx + r * 0.42, cy - r * 0.2, r * 0.86, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawTicketPath(g, x, y, w, h, notch) {
  const n = Math.min(notch, w / 4, h / 4);
  g.beginPath();
  g.moveTo(x + n, y);
  g.lineTo(x + w - n, y);
  g.arc(x + w, y, n, Math.PI, Math.PI * 0.5, true);
  g.lineTo(x + w, y + h - n);
  g.arc(x + w, y + h, n, Math.PI * 1.5, Math.PI, true);
  g.lineTo(x + n, y + h);
  g.arc(x, y + h, n, 0, Math.PI * 1.5, true);
  g.lineTo(x, y + n);
  g.arc(x, y, n, Math.PI * 0.5, 0, true);
  g.closePath();
}

function drawPixelHolly(g, cx, cy, flipX = 1) {
  g.save();
  g.translate(Math.round(cx), Math.round(cy));
  g.scale(flipX, 1);
  // Left leaf
  g.fillStyle = '#144c2e';
  g.fillRect(-18, -8, 16, 10);
  g.fillStyle = '#257d47';
  g.fillRect(-16, -6, 13, 6);
  g.fillStyle = '#48b86a';
  g.fillRect(-14, -5, 8, 2);
  // Right/lower leaf
  g.fillStyle = '#144c2e';
  g.fillRect(-2, -14, 10, 16);
  g.fillStyle = '#257d47';
  g.fillRect(0, -12, 6, 13);
  g.fillStyle = '#48b86a';
  g.fillRect(1, -10, 2, 8);
  // Berries with tiny outline
  g.fillStyle = '#241639';
  g.fillRect(-7, -3, 12, 10);
  g.fillStyle = '#d23f4c';
  g.fillRect(-6, -2, 5, 5);
  g.fillRect(0, -1, 5, 5);
  g.fillRect(-3, 2, 5, 4);
  g.fillStyle = '#ff9aa8';
  g.fillRect(-5, -1, 2, 2);
  g.fillRect(1, 0, 2, 2);
  g.restore();
}

function drawPixelDiamond(g, cx, cy, r, outer, inner) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  g.fillStyle = '#241639';
  g.fillRect(x - r - 2, y - 4, (r + 2) * 2, 8);
  g.fillRect(x - 4, y - r - 2, 8, (r + 2) * 2);
  g.beginPath();
  g.moveTo(x, y - r - 2);
  g.lineTo(x + r + 2, y);
  g.lineTo(x, y + r + 2);
  g.lineTo(x - r - 2, y);
  g.closePath();
  g.fill();

  g.fillStyle = outer;
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r, y);
  g.closePath();
  g.fill();

  g.fillStyle = inner;
  const ir = Math.max(3, Math.round(r * 0.5));
  g.fillRect(x - ir, y - Math.round(ir / 2), ir, ir);
  g.fillStyle = '#ffffff';
  g.fillRect(x - Math.round(ir / 2), y - ir, 2, 2);
}

function drawPineSilhouette(g, cx, baseY, h, color) {
  const tiers = [
    { top: 0, w: h * 0.28, hh: h * 0.34 },
    { top: 0.22, w: h * 0.44, hh: h * 0.38 },
    { top: 0.48, w: h * 0.62, hh: h * 0.42 },
  ];
  g.fillStyle = color;
  for (const t of tiers) {
    g.beginPath();
    g.moveTo(cx, baseY - h + h * t.top);
    g.lineTo(cx + t.w / 2, baseY - h + h * t.top + h * t.hh);
    g.lineTo(cx - t.w / 2, baseY - h + h * t.top + h * t.hh);
    g.closePath();
    g.fill();
  }
  g.fillRect(cx - h * 0.06, baseY - h * 0.14, h * 0.12, h * 0.14);
}

function drawBottomInviteAndSticker(g, { accentColor = '#ffd35a', textColor = '#fff1b4' } = {}) {
  const inviteText = 'มาเขย่าลูกแก้วทำนายปี 2027 กัน';
  g.textBaseline = 'middle';
  g.font = '700 24px system-ui, -apple-system, sans-serif';
  g.fillStyle = textColor;
  const inviteDrawW = fillCenteredText(g, inviteText, STORY_W / 2, 1084, STORY_W - 140);
  const inviteHalfW = inviteDrawW / 2;
  drawFourPointStar(g, STORY_W / 2 - inviteHalfW - 18, 1084, 8, 2.5, accentColor);
  drawFourPointStar(g, STORY_W / 2 + inviteHalfW + 18, 1084, 8, 2.5, accentColor);

  const stickW = 430;
  const stickH = 82;
  const stickX = Math.round((STORY_W - stickW) / 2);
  const stickY = 1124;
  g.save();
  g.fillStyle = 'rgba(255, 248, 230, 0.14)';
  drawRoundedRect(g, stickX, stickY, stickW, stickH, 16);
  g.fill();
  g.setLineDash([10, 8]);
  g.strokeStyle = accentColor;
  g.lineWidth = 3;
  drawRoundedRect(g, stickX, stickY, stickW, stickH, 16);
  g.stroke();
  g.restore();

  g.font = '700 22px system-ui, -apple-system, sans-serif';
  g.fillStyle = 'rgba(255, 248, 230, 0.94)';
  fillCenteredText(g, '[ แปะสติกเกอร์ลิงก์ตรงนี้ ✨ ]', STORY_W / 2, stickY + stickH / 2 + 1, stickW - 28);
}

function drawFortuneHeader(g) {
  g.save();
  g.textBaseline = 'middle';
  g.font = '800 46px Georgia, "Times New Roman", serif';
  g.shadowColor = 'rgba(255, 211, 90, 0.78)';
  g.shadowBlur = 18;
  const titleGrad = g.createLinearGradient(0, 76, 0, 128);
  titleGrad.addColorStop(0, '#fffdf2');
  titleGrad.addColorStop(0.55, '#fff1b4');
  titleGrad.addColorStop(1, '#e8ae38');
  g.fillStyle = titleGrad;
  fillCenteredText(g, 'Christmas Wonderland', STORY_W / 2, 102, STORY_W - 96);
  g.restore();

  g.textBaseline = 'middle';
  g.font = '800 26px system-ui, -apple-system, sans-serif';
  g.fillStyle = '#fff1b4';
  fillCenteredText(g, 'คำทำนายลูกแก้วหิมะ ปี 2027', STORY_W / 2, 154, STORY_W - 100);

  g.strokeStyle = 'rgba(255, 211, 90, 0.72)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(STORY_W / 2 - 140, 188);
  g.lineTo(STORY_W / 2 - 18, 188);
  g.moveTo(STORY_W / 2 + 18, 188);
  g.lineTo(STORY_W / 2 + 140, 188);
  g.stroke();
  drawFourPointStar(g, STORY_W / 2, 188, 9, 2.8, '#ffd35a');
}

function drawBalancedCardContent(g, {
  cardX,
  cardW,
  topY,
  bottomY,
  showLabel = true,
  labelColor,
  titleColor,
  predColor,
  dividerColor,
  itemBg,
  itemBorder,
  itemTextColor,
  nameColor,
  drawBeforeItem = null,
  fortune,
  playerName,
}) {
  const innerW = cardW - 64;
  const titleText = fortune ? fortune.title : '';
  const predText = fortune ? fortune.prediction : '';
  const itemText = `ไอเทมนำโชค: ${fortune ? fortune.item : ''}`;
  const cleanName = playerName ? censorText(playerName) : '';

  g.font = '800 27px system-ui, -apple-system, sans-serif';
  const titleLines = wrapThaiText(g, titleText, innerW, 2);
  const titleStep = titleLines.length > 1 ? 33 : 35;
  const titleH = Math.max(1, titleLines.length) * titleStep;

  let predFontSize = 22;
  g.font = `600 ${predFontSize}px system-ui, -apple-system, sans-serif`;
  let predLines = wrapThaiText(g, predText, innerW - 6, 5);
  if (predLines.length >= 5) {
    predFontSize = 20;
    g.font = `600 ${predFontSize}px system-ui, -apple-system, sans-serif`;
    predLines = wrapThaiText(g, predText, innerW - 6, 5);
  }
  const predStep = predLines.length >= 4 ? 28 : 31;
  const predH = Math.max(1, predLines.length) * predStep;

  const labelH = showLabel ? 24 : 0;
  const labelGap = showLabel ? 8 : 0;
  const dividerGap = predLines.length >= 4 ? 16 : 22;
  const itemH = 48;
  const itemGap = drawBeforeItem ? 22 : 16;
  const nameH = cleanName ? 22 : 0;
  const nameGap = cleanName ? 12 : 0;

  const upperH = labelH + labelGap + titleH + dividerGap + predH;
  const lowerH = itemH + nameGap + nameH;
  const available = Math.max(upperH + lowerH + itemGap, bottomY - topY);
  const spare = Math.max(0, available - upperH - lowerH - itemGap);

  // Split spare space harmoniously so neither the middle gap nor bottom edge feels awkward
  const topPad = Math.round(spare * 0.36);
  const midPad = Math.round(spare * 0.34);

  let y = topY + topPad;
  g.textBaseline = 'middle';

  if (showLabel) {
    g.font = '700 20px system-ui, -apple-system, sans-serif';
    g.fillStyle = labelColor;
    fillCenteredText(g, 'ฉายาปี 2026', STORY_W / 2, y + labelH / 2, innerW);
    y += labelH + labelGap;
  }

  g.font = '800 27px system-ui, -apple-system, sans-serif';
  g.fillStyle = titleColor;
  titleLines.forEach((line, idx) => {
    fillCenteredText(g, line, STORY_W / 2, y + idx * titleStep + titleStep / 2, innerW);
  });
  y += titleH;

  // Delicate center divider between title and prediction
  const divY = y + dividerGap / 2;
  g.strokeStyle = dividerColor;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(STORY_W / 2 - 90, divY);
  g.lineTo(STORY_W / 2 - 12, divY);
  g.moveTo(STORY_W / 2 + 12, divY);
  g.lineTo(STORY_W / 2 + 90, divY);
  g.stroke();
  drawFourPointStar(g, STORY_W / 2, divY, 5, 1.8, dividerColor);
  y += dividerGap;

  g.font = `600 ${predFontSize}px system-ui, -apple-system, sans-serif`;
  g.fillStyle = predColor;
  predLines.forEach((line, idx) => {
    fillCenteredText(g, line, STORY_W / 2, y + idx * predStep + predStep / 2, innerW - 6);
  });
  y += predH;

  const lowerStartY = Math.min(bottomY - lowerH, y + itemGap + midPad);
  if (drawBeforeItem) {
    drawBeforeItem(Math.round(lowerStartY - itemGap / 2));
  }

  const itemBoxX = cardX + 32;
  const itemBoxW = cardW - 64;
  g.fillStyle = itemBg;
  g.strokeStyle = itemBorder;
  g.lineWidth = 2.5;
  drawRoundedRect(g, itemBoxX, lowerStartY, itemBoxW, itemH, 12);
  g.fill();
  g.stroke();

  g.font = '700 21px system-ui, -apple-system, sans-serif';
  g.fillStyle = itemTextColor;
  const itemLine = wrapThaiText(g, itemText, itemBoxW - 28, 1)[0] || itemText;
  fillCenteredText(g, itemLine, STORY_W / 2, lowerStartY + itemH / 2 + 1, itemBoxW - 28);

  if (cleanName) {
    const sigY = lowerStartY + itemH + nameGap + nameH / 2;
    g.font = '700 18px system-ui, -apple-system, sans-serif';
    g.fillStyle = nameColor;
    fillCenteredText(g, `— ${cleanName}`, STORY_W / 2, sigY, innerW);
  }
}

export function renderFortuneStoryCanvas(targetCanvas, {
  fortune,
  playerName = '',
  theme = 'tarot',
  scene = null,
  treeConfig = null,
  playerLook = null,
  treeCanvas: providedTreeCanvas = null,
  avatarCanvas: providedAvatarCanvas = null,
} = {}) {
  targetCanvas.width = STORY_W;
  targetCanvas.height = STORY_H;
  const g = targetCanvas.getContext('2d', { alpha: false });
  const rng = createRng(20270101);
  const activeTheme = sanitizeFortuneTheme(theme);
  const rarityId = fortune && RARITY_META[fortune.rarity] ? fortune.rarity : 'COMMON';
  const meta = RARITY_META[rarityId];
  const pal = RARITY_PALETTE[rarityId];
  const isSecret = rarityId === 'SECRET';

  const treeCanvas = providedTreeCanvas || (scene && scene.treeBase
    ? decorateGiantTree(scene.treeBase, treeConfig || DEFAULT_TREE).image
    : null);
  const avatarCanvas = providedAvatarCanvas
    || (scene && scene.player && scene.player.frames && scene.player.frames.stand)
    || (() => {
      const look = playerLook || (scene && scene.player ? scene.player.look : null);
      return look ? paintChibi(look, 'stand') : null;
    })();

  const cardX = 54;
  const cardW = STORY_W - cardX * 2;
  const cardY = 602;
  const cardH = 432;

  if (activeTheme === 'tarot') {
    // --- THEME 1: Celestial Tarot (หรูมินิมอล) ---
    const sky = g.createLinearGradient(0, 0, 0, STORY_H);
    sky.addColorStop(0, '#060a22');
    sky.addColorStop(0.36, isSecret ? '#24184d' : '#10184a');
    sky.addColorStop(0.72, isSecret ? '#2e1d54' : '#172058');
    sky.addColorStop(1, '#080b24');
    g.fillStyle = sky;
    g.fillRect(0, 0, STORY_W, STORY_H);

    // Subtle aurora veils behind the snow globe (rarity-tinted)
    g.save();
    const aurA = g.createRadialGradient(STORY_W * 0.30, 360, 20, STORY_W * 0.30, 360, 360);
    aurA.addColorStop(0, pal.auroraA);
    aurA.addColorStop(0.6, 'rgba(20, 28, 86, 0.06)');
    aurA.addColorStop(1, 'rgba(10, 14, 48, 0)');
    g.fillStyle = aurA;
    g.fillRect(0, 90, STORY_W, 590);

    const aurB = g.createRadialGradient(STORY_W * 0.72, 420, 20, STORY_W * 0.72, 420, 330);
    aurB.addColorStop(0, pal.auroraB);
    aurB.addColorStop(1, 'rgba(10, 14, 48, 0)');
    g.fillStyle = aurB;
    g.fillRect(0, 120, STORY_W, 560);
    g.restore();

    // Constellation lines + faint shooting stars
    const constellations = [
      [[90, 250], [150, 290], [135, 360], [195, 415]],
      [[545, 255], [608, 288], [585, 355], [635, 408]],
    ];
    g.save();
    g.strokeStyle = 'rgba(255, 224, 140, 0.24)';
    g.lineWidth = 1.5;
    for (const pts of constellations) {
      g.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)));
      g.stroke();
      pts.forEach(([px, py]) => drawFourPointStar(g, px, py, 5, 1.5, 'rgba(255, 241, 180, 0.78)'));
    }
    // Faint shooting stars
    for (const [sx, sy, dx, dy] of [[210, 240, -68, 24], [610, 500, -76, 26]]) {
      const sg = g.createLinearGradient(sx, sy, sx + dx, sy + dy);
      sg.addColorStop(0, 'rgba(255, 248, 214, 0.65)');
      sg.addColorStop(1, 'rgba(255, 248, 214, 0)');
      g.strokeStyle = sg;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + dx, sy + dy);
      g.stroke();
      g.fillStyle = '#fffdf2';
      g.fillRect(sx - 2, sy - 2, 4, 4);
    }
    g.restore();

    for (let i = 0; i < 60; i++) {
      const sx = Math.round(30 + rng() * (STORY_W - 60));
      const sy = Math.round(36 + rng() * 1020);
      const r = rng() < 0.22 ? 3 : 2;
      g.fillStyle = rng() < 0.45 ? 'rgba(255, 241, 180, 0.85)' : 'rgba(228, 242, 255, 0.62)';
      g.fillRect(sx, sy, r, r);
    }

    // Outer double gold frame with crescent moon & star corner accents
    g.strokeStyle = 'rgba(255, 211, 90, 0.84)';
    g.lineWidth = 3;
    g.strokeRect(24, 24, STORY_W - 48, STORY_H - 48);
    g.strokeStyle = 'rgba(255, 241, 180, 0.36)';
    g.lineWidth = 1.5;
    g.strokeRect(35, 35, STORY_W - 70, STORY_H - 70);

    drawCrescentMoon(g, 52, 54, 12, '#0b1132', '#ffd35a');
    drawCrescentMoon(g, STORY_W - 52, 54, 12, '#0b1132', '#ffd35a');
    drawFourPointStar(g, 50, STORY_H - 50, 9, 2.5, '#ffd35a');
    drawFourPointStar(g, STORY_W - 50, STORY_H - 50, 9, 2.5, '#ffd35a');

    drawFortuneHeader(g);

    drawPixelSnowGlobe(g, STORY_W / 2, 386, 2.34, {
      rarity: rarityId,
      time: 0.4,
      treeCanvas,
      avatarCanvas,
    });

    // Frosted-glass dark indigo fortune card with double gold frame
    g.fillStyle = 'rgba(4, 6, 24, 0.52)';
    drawRoundedRect(g, cardX + 4, cardY + 8, cardW, cardH, 18);
    g.fill();

    const glass = g.createLinearGradient(0, cardY, 0, cardY + cardH);
    glass.addColorStop(0, 'rgba(20, 30, 82, 0.82)');
    glass.addColorStop(0.5, 'rgba(13, 20, 60, 0.78)');
    glass.addColorStop(1, 'rgba(18, 25, 72, 0.86)');
    g.fillStyle = glass;
    drawRoundedRect(g, cardX, cardY, cardW, cardH, 18);
    g.fill();

    // Subtle diagonal frosted sheen
    g.save();
    drawRoundedRect(g, cardX, cardY, cardW, cardH, 18);
    g.clip();
    const sheen = g.createLinearGradient(cardX, cardY, cardX + cardW, cardY + 210);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(1, 'rgba(255, 211, 90, 0.06)');
    g.fillStyle = sheen;
    g.fillRect(cardX, cardY, cardW, cardH);
    g.restore();

    g.strokeStyle = '#ffd35a';
    g.lineWidth = 3.5;
    drawRoundedRect(g, cardX, cardY, cardW, cardH, 18);
    g.stroke();

    g.strokeStyle = 'rgba(255, 241, 180, 0.42)';
    g.lineWidth = 1.5;
    drawRoundedRect(g, cardX + 10, cardY + 10, cardW - 20, cardH - 20, 12);
    g.stroke();

    // Rarity badge overlapping top border of frosted card
    const pillW = isSecret ? 256 : 212;
    const pillH = 46;
    const pillX = Math.round((STORY_W - pillW) / 2);
    const pillY = cardY - Math.round(pillH / 2);
    g.fillStyle = meta.bg;
    g.strokeStyle = meta.border;
    g.lineWidth = 3.5;
    drawRoundedRect(g, pillX, pillY, pillW, pillH, 23);
    g.fill();
    g.stroke();
    g.textBaseline = 'middle';
    g.font = '800 22px system-ui, -apple-system, sans-serif';
    g.fillStyle = meta.text;
    fillCenteredText(g, isSecret ? `★ ${meta.label}` : meta.label, STORY_W / 2, pillY + pillH / 2 + 1, pillW - 22);

    drawBalancedCardContent(g, {
      cardX,
      cardW,
      topY: cardY + 42,
      bottomY: cardY + cardH - 28,
      showLabel: true,
      labelColor: '#ffe38e',
      titleColor: '#ffd86b',
      predColor: '#f5f2ff',
      dividerColor: 'rgba(255, 211, 90, 0.58)',
      itemBg: 'rgba(255, 211, 90, 0.14)',
      itemBorder: '#ffd35a',
      itemTextColor: '#fff6d6',
      nameColor: '#dfd3ff',
      fortune,
      playerName,
    });

    drawBottomInviteAndSticker(g, { accentColor: '#ffd35a', textColor: '#fff1b4' });
  } else if (activeTheme === 'ticket') {
    // --- THEME 2: Vintage Holiday Ticket (ตั๋วคริสต์มาส) ---
    const sky = g.createLinearGradient(0, 0, 0, STORY_H);
    sky.addColorStop(0, '#0a102e');
    sky.addColorStop(0.45, '#192458');
    sky.addColorStop(0.82, '#222b5e');
    sky.addColorStop(1, '#0d1430');
    g.fillStyle = sky;
    g.fillRect(0, 0, STORY_W, STORY_H);

    // Warm festive bokeh circles
    const bokehColors = [
      'rgba(255, 214, 120, 0.18)',
      'rgba(255, 166, 120, 0.14)',
      'rgba(255, 240, 190, 0.16)',
      'rgba(255, 126, 148, 0.12)',
    ];
    for (let i = 0; i < 20; i++) {
      const bx = 40 + rng() * (STORY_W - 80);
      const by = 50 + rng() * (STORY_H - 140);
      const br = 22 + rng() * 52;
      const bg = g.createRadialGradient(bx, by, 4, bx, by, br);
      bg.addColorStop(0, bokehColors[i % bokehColors.length]);
      bg.addColorStop(1, 'rgba(25, 36, 88, 0)');
      g.fillStyle = bg;
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fill();
    }

    // Distant snowy pine silhouettes behind the bottom sticker area
    const pineCoords = [
      [58, 1268, 165], [148, 1272, 130], [236, 1274, 110],
      [486, 1274, 112], [574, 1272, 136], [662, 1268, 170],
    ];
    pineCoords.forEach(([px, py, ph]) => drawPineSilhouette(g, px, py, ph, 'rgba(18, 34, 72, 0.72)'));
    g.fillStyle = 'rgba(218, 228, 255, 0.14)';
    g.beginPath();
    g.ellipse(STORY_W / 2, 1284, 480, 56, 0, Math.PI, 0);
    g.fill();

    // Subtle vintage outer border
    g.strokeStyle = 'rgba(255, 211, 90, 0.62)';
    g.lineWidth = 2.5;
    g.strokeRect(24, 24, STORY_W - 48, STORY_H - 48);

    drawFortuneHeader(g);

    drawPixelSnowGlobe(g, STORY_W / 2, 386, 2.34, {
      rarity: rarityId,
      time: 0.4,
      treeCanvas,
      avatarCanvas,
    });

    // Notched-corner warm cream holiday ticket card
    g.fillStyle = 'rgba(8, 6, 30, 0.5)';
    drawTicketPath(g, cardX + 5, cardY + 7, cardW, cardH, 24);
    g.fill();

    g.fillStyle = '#fff5df';
    g.strokeStyle = '#b5283a';
    g.lineWidth = 5;
    drawTicketPath(g, cardX, cardY, cardW, cardH, 24);
    g.fill();
    g.stroke();

    // Inner gold frame inside the ticket
    g.strokeStyle = '#d89a2c';
    g.lineWidth = 2.5;
    drawTicketPath(g, cardX + 12, cardY + 12, cardW - 24, cardH - 24, 18);
    g.stroke();

    // Pixel holly leaves at top-left & top-right of the ticket
    drawPixelHolly(g, cardX + 36, cardY + 34, 1);
    drawPixelHolly(g, cardX + cardW - 36, cardY + 34, -1);

    // Top folded rarity ribbon banner
    const ribW = isSecret ? 270 : 226;
    const ribH = 44;
    const ribX = Math.round((STORY_W - ribW) / 2);
    const ribY = cardY - 22;
    // Left & right ribbon tails
    g.fillStyle = pal.primaryDark;
    g.beginPath();
    g.moveTo(ribX - 28, ribY + 8);
    g.lineTo(ribX + 8, ribY + 8);
    g.lineTo(ribX + 8, ribY + ribH + 6);
    g.lineTo(ribX - 28, ribY + ribH + 6);
    g.lineTo(ribX - 16, ribY + ribH / 2 + 7);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(ribX + ribW + 28, ribY + 8);
    g.lineTo(ribX + ribW - 8, ribY + 8);
    g.lineTo(ribX + ribW - 8, ribY + ribH + 6);
    g.lineTo(ribX + ribW + 28, ribY + ribH + 6);
    g.lineTo(ribX + ribW + 16, ribY + ribH / 2 + 7);
    g.closePath();
    g.fill();
    // Main ribbon face
    g.fillStyle = meta.bg;
    g.strokeStyle = '#ffd35a';
    g.lineWidth = 3;
    drawRoundedRect(g, ribX, ribY, ribW, ribH, 8);
    g.fill();
    g.stroke();
    g.textBaseline = 'middle';
    g.font = '800 22px system-ui, -apple-system, sans-serif';
    g.fillStyle = meta.text;
    fillCenteredText(g, isSecret ? `★ ${meta.label}` : meta.label, STORY_W / 2, ribY + ribH / 2 + 1, ribW - 22);

    drawBalancedCardContent(g, {
      cardX,
      cardW,
      topY: cardY + 42,
      bottomY: cardY + cardH - 28,
      showLabel: true,
      labelColor: '#a62235',
      titleColor: '#2b1826',
      predColor: '#4a3242',
      dividerColor: '#c9883a',
      itemBg: '#a62235',
      itemBorder: '#ffd35a',
      itemTextColor: '#fff8e6',
      nameColor: '#6f4b5e',
      drawBeforeItem: (lineY) => {
        // Perforated tear line across the ticket
        g.save();
        g.setLineDash([8, 7]);
        g.strokeStyle = 'rgba(181, 40, 58, 0.45)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(cardX + 26, lineY);
        g.lineTo(cardX + cardW - 26, lineY);
        g.stroke();
        g.restore();
        // Tiny semicircular side punch-outs
        g.fillStyle = '#1b265a';
        g.beginPath();
        g.arc(cardX, lineY, 9, -Math.PI / 2, Math.PI / 2);
        g.fill();
        g.beginPath();
        g.arc(cardX + cardW, lineY, 9, Math.PI / 2, -Math.PI / 2);
        g.fill();
      },
      fortune,
      playerName,
    });

    drawBottomInviteAndSticker(g, { accentColor: '#ffd35a', textColor: '#fff1b4' });
  } else {
    // --- THEME 3: Pixel RPG Gacha (การ์ดกาชาเรืองแสง) ---
    const sky = g.createLinearGradient(0, 0, 0, STORY_H);
    sky.addColorStop(0, pal.bgTop);
    sky.addColorStop(0.38, pal.bgMid);
    sky.addColorStop(0.75, pal.bgMid);
    sky.addColorStop(1, pal.bgBot);
    g.fillStyle = sky;
    g.fillRect(0, 0, STORY_W, STORY_H);

    // Radial bursting light rays behind the snow globe
    g.save();
    g.translate(STORY_W / 2, 386);
    const rayCount = 16;
    for (let i = 0; i < rayCount; i++) {
      const a0 = (Math.PI * 2 * i) / rayCount;
      const a1 = a0 + Math.PI / rayCount * 0.56;
      const rg = g.createRadialGradient(0, 0, 48, 0, 0, 520);
      rg.addColorStop(0, pal.ray);
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = rg;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a0) * 520, Math.sin(a0) * 520);
      g.lineTo(Math.cos(a1) * 520, Math.sin(a1) * 520);
      g.closePath();
      g.fill();
    }
    const gGlow = g.createRadialGradient(0, 0, 30, 0, 0, 290);
    gGlow.addColorStop(0, pal.glow);
    gGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = gGlow;
    g.fillRect(-300, -300, 600, 600);
    g.restore();

    // Crisp pixel sparkle dust around the card
    for (let i = 0; i < 42; i++) {
      const sx = Math.round(42 + rng() * (STORY_W - 84));
      const sy = Math.round(48 + rng() * 1020);
      if (i % 4 === 0) {
        g.fillStyle = pal.hi;
        g.fillRect(sx - 5, sy, 11, 2);
        g.fillRect(sx, sy - 5, 2, 11);
      } else {
        g.fillStyle = i % 2 ? pal.accent : '#ffffff';
        g.fillRect(sx, sy, 3, 3);
      }
    }

    // 2-layer Pixel RPG outer frame changing color with Rarity
    g.strokeStyle = '#241639';
    g.lineWidth = 10;
    g.strokeRect(22, 22, STORY_W - 44, STORY_H - 44);
    g.strokeStyle = pal.frameOuter;
    g.lineWidth = 6;
    g.strokeRect(22, 22, STORY_W - 44, STORY_H - 44);
    g.strokeStyle = pal.frameInner;
    g.lineWidth = 2.5;
    g.strokeRect(34, 34, STORY_W - 68, STORY_H - 68);

    // Pixel diamond gems at all 4 corners
    drawPixelDiamond(g, 28, 28, 12, pal.frameOuter, pal.frameInner);
    drawPixelDiamond(g, STORY_W - 28, 28, 12, pal.frameOuter, pal.frameInner);
    drawPixelDiamond(g, 28, STORY_H - 28, 12, pal.frameOuter, pal.frameInner);
    drawPixelDiamond(g, STORY_W - 28, STORY_H - 28, 12, pal.frameOuter, pal.frameInner);

    drawFortuneHeader(g);

    drawPixelSnowGlobe(g, STORY_W / 2, 386, 2.34, {
      rarity: rarityId,
      time: 0.4,
      treeCanvas,
      avatarCanvas,
    });

    // Ivory RPG fortune card with attached rarity header ribbon
    g.fillStyle = 'rgba(10, 6, 30, 0.62)';
    g.fillRect(cardX + 6, cardY + 8, cardW, cardH);

    g.fillStyle = '#fffdf4';
    g.fillRect(cardX, cardY, cardW, cardH);

    // Top attached header bar ("★ <RARITY> • ฉายาปี 2026")
    const barH = 56;
    g.fillStyle = pal.primary;
    g.fillRect(cardX, cardY, cardW, barH);
    // Subtle top sheen on header bar
    g.fillStyle = 'rgba(255, 255, 255, 0.16)';
    g.fillRect(cardX + 4, cardY + 4, cardW - 8, 12);
    // Gold separator under header bar
    g.fillStyle = '#ffd35a';
    g.fillRect(cardX, cardY + barH - 4, cardW, 4);

    // Crisp outer RPG card border + inner rarity border
    g.strokeStyle = '#241639';
    g.lineWidth = 6;
    g.strokeRect(cardX, cardY, cardW, cardH);
    g.strokeStyle = pal.frameOuter;
    g.lineWidth = 2.5;
    g.strokeRect(cardX + 8, cardY + barH + 8, cardW - 16, cardH - barH - 16);

    g.textBaseline = 'middle';
    g.font = '800 23px system-ui, -apple-system, sans-serif';
    g.fillStyle = pal.itemText;
    fillCenteredText(g, `★ ${meta.label} • ฉายาปี 2026`, STORY_W / 2, cardY + (barH - 4) / 2 + 1, cardW - 36);

    drawBalancedCardContent(g, {
      cardX,
      cardW,
      topY: cardY + barH + 22,
      bottomY: cardY + cardH - 28,
      showLabel: false,
      labelColor: pal.primary,
      titleColor: '#241639',
      predColor: '#3b2d56',
      dividerColor: pal.primary,
      itemBg: pal.itemBg,
      itemBorder: '#ffd35a',
      itemTextColor: pal.itemText,
      nameColor: '#6c568c',
      fortune,
      playerName,
    });

    drawBottomInviteAndSticker(g, { accentColor: pal.frameOuter, textColor: pal.hi });
  }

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
  const themeRow = root.querySelector('[data-share-themes]');
  const themeBtns = Array.from(root.querySelectorAll('[data-share-theme]'));
  const saveBtn = root.querySelector('[data-share-save]');
  const nativeBtn = root.querySelector('[data-share-native]');
  const copyBtn = root.querySelector('[data-share-copy]');
  const statusEl = root.querySelector('[data-share-status]');
  const fallbackImg = fallbackRoot ? fallbackRoot.querySelector('img') : null;
  const fallbackCloseBtn = fallbackRoot ? fallbackRoot.querySelector('[data-close]') : null;

  let currentMode = 'wish';
  let currentTheme = readSavedFortuneTheme();
  let currentWish = null;
  let currentFortune = null;
  let currentTreeCanvas = null;
  let currentAvatarCanvas = null;
  let saving = false;

  const modal = createModal(root);

  function syncThemeUi() {
    if (themeRow) themeRow.hidden = currentMode !== 'fortune';
    for (const btn of themeBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.shareTheme === currentTheme));
    }
  }

  function setTheme(nextTheme) {
    currentTheme = sanitizeFortuneTheme(nextTheme);
    saveFortuneTheme(currentTheme);
    syncThemeUi();
    redraw();
  }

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
        theme: currentTheme,
        scene,
        treeConfig: getTreeConfig ? getTreeConfig() : DEFAULT_TREE,
        playerLook: scene && scene.player ? scene.player.look : null,
        treeCanvas: currentTreeCanvas,
        avatarCanvas: currentAvatarCanvas,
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

  for (const btn of themeBtns) {
    btn.addEventListener('click', () => setTheme(btn.dataset.shareTheme));
  }
  if (saveBtn) saveBtn.addEventListener('click', saveStoryPng);
  if (nativeBtn) nativeBtn.addEventListener('click', shareLinkNative);
  if (copyBtn) copyBtn.addEventListener('click', copyInviteLink);

  function open({ wish = null, fortune = null, mode = null, treeCanvas = null, avatarCanvas = null } = {}) {
    currentMode = mode || (fortune ? 'fortune' : 'wish');
    currentTheme = readSavedFortuneTheme();
    currentWish = wish;
    currentFortune = fortune;
    currentTreeCanvas = treeCanvas;
    currentAvatarCanvas = avatarCanvas;
    syncThemeUi();
    setStatus('');
    redraw();
    modal.open();
  }

  syncThemeUi();

  return {
    open,
    close: modal.close,
    redraw,
    setTheme,
    get theme() { return currentTheme; },
    get isOpen() { return modal.isOpen; },
  };
}
