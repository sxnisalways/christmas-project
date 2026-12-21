// 2027 Snow Globe Fortune modal (`#fortune-modal`) with pixel-art canvas globe,
// shake animation, rarity badge, localStorage collection tracker (X / 30), and
// 9:16 story card sharing.
import { createModal } from './modal.js';
import { fillCenteredText } from './canvas-text.js';
import { PAL } from '../art/palette.js';
import { decorateGiantTree } from '../art/trees.js';
import { paintChibi } from '../art/characters.js';
import { DEFAULT_TREE } from '../world/decorations.js';
import { FORTUNES, RARITY_META, drawRandomFortune } from '../data/fortunes.js';

export const FORTUNE_COLLECTION_KEY = 'cw.v1.fortunes';
const TOTAL_FORTUNES = FORTUNES.length;

function readCollection() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return new Set();
    const raw = window.localStorage.getItem(FORTUNE_COLLECTION_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    const valid = new Set(FORTUNES.map((f) => f.id));
    return new Set(arr.filter((id) => valid.has(Number(id))).map(Number));
  } catch {
    return new Set();
  }
}

function writeCollection(set) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(FORTUNE_COLLECTION_KEY, JSON.stringify(Array.from(set).sort((a, b) => a - b)));
    return true;
  } catch {
    return false;
  }
}

function createGlobeFlakes(count = 28) {
  return Array.from({ length: count }, (_, i) => ({
    a: (i / count) * Math.PI * 2 + Math.random() * 0.6,
    r: 0.1 + Math.random() * 0.78,
    y: -0.65 + Math.random() * 1.1,
    spd: 0.3 + Math.random() * 0.55,
    size: i % 4 === 0 ? 2 : 1,
    vx: 0,
    vy: 0,
  }));
}

/**
 * Shared pixel-art snow globe renderer used by both `#fortune-modal` and
 * `renderFortuneStoryCanvas` in `share-modal.js`.
 */
export function drawPixelSnowGlobe(ctx, cx, cy, scale = 1, {
  rarity = 'COMMON',
  flakes = [],
  shakeX = 0,
  shakeRot = 0,
  time = 0,
  treeCanvas = null,
  avatarCanvas = null,
} = {}) {
  const isSecret = rarity === 'SECRET';
  const isEpic = rarity === 'EPIC';
  const isRare = rarity === 'RARE';

  const glowColor = isSecret
    ? 'rgba(255, 211, 90, 0.42)'
    : isEpic
      ? 'rgba(255, 130, 175, 0.34)'
      : isRare
        ? 'rgba(185, 140, 255, 0.30)'
        : 'rgba(142, 242, 255, 0.24)';

  const glassBgTop = isSecret ? '#2a1c4f' : isEpic ? '#2b1340' : isRare ? '#1a1852' : '#0f1b4c';
  const glassBgBot = isSecret ? '#4a316d' : isEpic ? '#541f4e' : isRare ? '#2d2678' : '#1d3770';
  const rimColor = isSecret ? '#ffd35a' : isEpic ? '#ff9ec0' : isRare ? '#d8b4ff' : '#9fe7ff';
  const baseWood = isSecret ? '#6e3f18' : '#5c2f2b';
  const baseWoodHi = isSecret ? '#a86924' : '#8d4f38';

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(cx + shakeX * scale, cy);
  ctx.rotate(shakeRot);
  ctx.scale(scale, scale);

  // Outer aura halo
  const halo = ctx.createRadialGradient(0, -14, 18, 0, -14, 78);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(13, 16, 69, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-84, -96, 168, 168);

  // Glass sphere outline + clip
  ctx.beginPath();
  ctx.arc(0, -14, 52, 0, Math.PI * 2);
  ctx.fillStyle = PAL.outline;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, -14, 48, 0, Math.PI * 2);
  ctx.clip();

  // Inner night sky gradient
  const sky = ctx.createLinearGradient(0, -62, 0, 34);
  sky.addColorStop(0, glassBgTop);
  sky.addColorStop(1, glassBgBot);
  ctx.fillStyle = sky;
  ctx.fillRect(-50, -64, 100, 100);

  // Twinkling inner stars
  const starPts = [[-22, -40], [18, -44], [0, -50], [-34, -22], [32, -26], [-10, -28], [24, -12]];
  starPts.forEach(([sx, sy], i) => {
    const pulse = 0.55 + 0.45 * Math.sin(time * 3.5 + i * 1.4);
    ctx.fillStyle = isSecret
      ? `rgba(255, 241, 180, ${pulse.toFixed(2)})`
      : `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
    ctx.fillRect(sx, sy, i % 2 === 0 ? 3 : 2, i % 2 === 0 ? 3 : 2);
  });

  // Snowy floor hill inside globe
  ctx.fillStyle = '#c8d0f2';
  ctx.beginPath();
  ctx.ellipse(0, 30, 56, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f0ff';
  ctx.beginPath();
  ctx.ellipse(0, 32, 52, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Keep inner pixel art crisp inside the clipped glass dome
  ctx.imageSmoothingEnabled = false;

  if (treeCanvas) {
    // Ground contact shadow for tree (slightly left inside the dome)
    ctx.fillStyle = 'rgba(42, 58, 118, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-10, 20, 19, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    const th = 62;
    const tw = Math.round(th * (treeCanvas.width / treeCanvas.height));
    const tx = Math.round(-10 - tw / 2);
    const ty = Math.round(21 - th);
    ctx.drawImage(treeCanvas, tx, ty, tw, th);
  } else {
    // Fallback miniature pixel Christmas tree inside globe
    const ox = avatarCanvas ? -10 : 0;
    ctx.fillStyle = '#5c3a2e';
    ctx.fillRect(ox - 4, 6, 8, 14);
    const tiers = [
      { y: -32, w: 12, h: 12 },
      { y: -22, w: 22, h: 13 },
      { y: -11, w: 32, h: 14 },
      { y: 0, w: 42, h: 13 },
    ];
    for (const t of tiers) {
      ctx.fillStyle = isSecret ? '#2c8a5e' : '#1f6f4a';
      ctx.fillRect(ox - t.w / 2, t.y, t.w, t.h);
      ctx.fillStyle = isSecret ? '#55c78a' : '#359c6a';
      ctx.fillRect(ox - t.w / 2 + 2, t.y, t.w - 6, 3);
      ctx.fillStyle = '#f4f0ff';
      ctx.fillRect(ox - t.w / 2, t.y + t.h - 2, Math.max(4, Math.floor(t.w * 0.25)), 2);
      ctx.fillRect(ox + t.w / 2 - Math.max(4, Math.floor(t.w * 0.25)), t.y + t.h - 2, Math.max(4, Math.floor(t.w * 0.25)), 2);
    }
    const ornCols = isSecret ? ['#fff8d6', '#ffd35a', '#ff9ec0'] : ['#ffd35a', '#ff6470', '#8ef2ff'];
    [[-6, -15], [5, -13], [-10, -4], [9, -2], [-2, 4], [12, 6], [-14, 7]].forEach(([px, py], i) => {
      ctx.fillStyle = ornCols[i % ornCols.length];
      ctx.fillRect(ox + px, py, 3, 3);
    });
    ctx.fillStyle = '#ffd35a';
    ctx.fillRect(ox - 3, -40, 6, 6);
    ctx.fillStyle = '#fffdf2';
    ctx.fillRect(ox - 1, -42, 2, 10);
    ctx.fillRect(ox - 5, -38, 10, 2);
  }

  // Player avatar standing clearly beside the tree on the right (~48% of tree height, unclipped)
  if (avatarCanvas) {
    ctx.fillStyle = 'rgba(42, 58, 118, 0.28)';
    ctx.beginPath();
    ctx.ellipse(18, 21, 8.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const ah = 30;
    const aw = Math.round(ah * (avatarCanvas.width / avatarCanvas.height));
    const ax = Math.round(18 - aw / 2);
    const ay = Math.round(22 - ah);
    ctx.drawImage(avatarCanvas, ax, ay, aw, ah);
  }

  // Swirling snow flakes inside globe (softly over the scene)
  if (flakes && flakes.length) {
    for (const f of flakes) {
      const fx = Math.round(Math.cos(f.a) * f.r * 42);
      const fy = Math.round(-14 + f.y * 42);
      ctx.fillStyle = isSecret && f.size === 2 ? 'rgba(255, 241, 180, 0.88)' : 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(fx, fy, f.size === 2 ? 2.5 : 1.8, f.size === 2 ? 2.5 : 1.8);
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const fx = Math.round(Math.sin(i * 2.1) * 34);
      const fy = Math.round(-46 + ((i * 19) % 62));
      ctx.fillStyle = i % 3 === 0 && isSecret ? 'rgba(255, 241, 180, 0.88)' : 'rgba(255, 255, 255, 0.75)';
      ctx.fillRect(fx, fy, 2, 2);
    }
  }

  // Subtle inner glass vignette tint along the dome edge
  const glassShade = ctx.createRadialGradient(-10, -24, 18, 0, -14, 50);
  glassShade.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  glassShade.addColorStop(0.75, 'rgba(200, 232, 255, 0.02)');
  glassShade.addColorStop(1, 'rgba(130, 195, 255, 0.22)');
  ctx.fillStyle = glassShade;
  ctx.fillRect(-52, -66, 104, 104);

  ctx.restore();

  // Glass rim highlight
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -14, 48, 0, Math.PI * 2);
  ctx.stroke();

  // Curved translucent glass reflection arcs
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -14, 40, Math.PI * 1.08, Math.PI * 1.38);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(0, -14, 40, Math.PI * 1.44, Math.PI * 1.50);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(195, 235, 255, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -14, 41, Math.PI * 0.14, Math.PI * 0.34);
  ctx.stroke();
  ctx.restore();

  // Wooden pedestal base
  ctx.fillStyle = PAL.outline;
  ctx.fillRect(-38, 28, 76, 12);
  ctx.fillRect(-46, 38, 92, 24);
  ctx.fillRect(-50, 58, 100, 10);

  ctx.fillStyle = '#ffd35a';
  ctx.fillRect(-34, 31, 68, 7);
  ctx.fillStyle = '#fff1b4';
  ctx.fillRect(-32, 31, 46, 3);

  ctx.fillStyle = baseWood;
  ctx.fillRect(-42, 40, 84, 18);
  ctx.fillStyle = baseWoodHi;
  ctx.fillRect(-38, 42, 54, 14);
  ctx.fillStyle = baseWood;
  ctx.fillRect(-46, 60, 92, 5);

  // Golden plaque on base: "2027" (left-aligned + measured center for iOS Safari)
  ctx.fillStyle = PAL.outline;
  ctx.fillRect(-22, 43, 44, 14);
  ctx.fillStyle = '#ffd35a';
  ctx.fillRect(-20, 45, 40, 10);
  ctx.fillStyle = '#241639';
  ctx.font = '800 9px ui-monospace, Menlo, monospace';
  ctx.textBaseline = 'middle';
  fillCenteredText(ctx, '2027', 0, 50.5, 36);

  ctx.restore();
}

export function createFortuneModal(root, {
  scene = null,
  getTreeConfig = null,
  audio = null,
  onOpenShare = null,
  onDrawn = null,
} = {}) {
  if (!root) {
    return { open() {}, close() {}, update() {}, get isOpen() { return false; } };
  }
  const canvas = root.querySelector('[data-fortune-canvas]');
  const countEl = root.querySelector('[data-fortune-count]');
  const shakeBtn = root.querySelector('[data-fortune-shake]');
  const cardEl = root.querySelector('[data-fortune-card]');
  const emptyEl = root.querySelector('[data-fortune-empty]');
  const resultEl = root.querySelector('[data-fortune-result]');
  const badgeEl = root.querySelector('[data-fortune-badge]');
  const titleEl = root.querySelector('[data-fortune-title]');
  const predEl = root.querySelector('[data-fortune-prediction]');
  const itemEl = root.querySelector('[data-fortune-item]');
  const shareBtn = root.querySelector('[data-fortune-share]');

  const ctx = canvas ? canvas.getContext('2d') : null;
  const flakes = createGlobeFlakes(30);
  let collected = readCollection();
  let currentFortune = null;
  let shaking = false;
  let shakeTimer = 0;
  let clock = 0;
  let cachedTreeCanvas = null;
  let cachedAvatarCanvas = null;

  function refreshGlobeSprites() {
    if (scene && scene.treeBase) {
      const cfg = getTreeConfig ? getTreeConfig() : DEFAULT_TREE;
      cachedTreeCanvas = decorateGiantTree(scene.treeBase, cfg || DEFAULT_TREE).image;
    } else {
      cachedTreeCanvas = null;
    }
    if (scene && scene.player) {
      cachedAvatarCanvas = (scene.player.frames && scene.player.frames.stand)
        || (scene.player.look ? paintChibi(scene.player.look, 'stand') : null);
    } else {
      cachedAvatarCanvas = null;
    }
  }

  const modal = createModal(root);

  function syncCounter() {
    if (countEl) countEl.textContent = `สะสมแล้ว ${collected.size} / ${TOTAL_FORTUNES} ใบ`;
  }

  function renderCard(fortune) {
    currentFortune = fortune;
    if (!cardEl) return;
    if (!fortune) {
      cardEl.dataset.rarity = '';
      if (emptyEl) emptyEl.hidden = false;
      if (resultEl) resultEl.hidden = true;
      if (shareBtn) shareBtn.disabled = true;
      return;
    }
    const meta = RARITY_META[fortune.rarity] || RARITY_META.COMMON;
    cardEl.dataset.rarity = fortune.rarity;
    if (emptyEl) emptyEl.hidden = true;
    if (resultEl) resultEl.hidden = false;
    if (badgeEl) {
      badgeEl.textContent = meta.label;
      badgeEl.dataset.rarity = fortune.rarity;
      badgeEl.style.background = meta.bg;
      badgeEl.style.borderColor = meta.border;
      badgeEl.style.color = meta.text;
    }
    if (titleEl) titleEl.textContent = fortune.title;
    if (predEl) predEl.textContent = fortune.prediction;
    if (itemEl) itemEl.textContent = fortune.item;
    if (shareBtn) shareBtn.disabled = false;
  }

  function drawGlobe() {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle starry background behind globe
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0d1045');
    bg.addColorStop(1, '#1a2460');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const shakeProgress = shaking ? shakeTimer / 0.7 : 0;
    const shakeX = shaking ? Math.sin(clock * 46) * 8 * shakeProgress : 0;
    const shakeRot = shaking ? Math.sin(clock * 40) * 0.14 * shakeProgress : 0;

    drawPixelSnowGlobe(ctx, w / 2, h / 2 + 12, 1.32, {
      rarity: currentFortune ? currentFortune.rarity : 'COMMON',
      flakes,
      shakeX,
      shakeRot,
      time: clock,
      treeCanvas: cachedTreeCanvas,
      avatarCanvas: cachedAvatarCanvas,
    });
  }

  function updateFlakes(dt) {
    const swirl = shaking ? 4.8 : 0.45;
    for (const f of flakes) {
      f.a += dt * f.spd * (shaking ? 3.5 : 0.45);
      f.y += dt * (shaking ? (Math.sin(clock * 8 + f.a) * 1.4 - 0.15) : (0.12 + f.spd * 0.16));
      if (shaking) f.r = Math.min(0.88, Math.max(0.08, f.r + (Math.random() - 0.5) * swirl * dt * 0.4));
      if (f.y > 0.72) f.y = -0.78;
      if (f.y < -0.82) f.y = 0.68;
    }
  }

  function finishShake() {
    shaking = false;
    shakeTimer = 0;
    if (shakeBtn) shakeBtn.disabled = false;
    const fortune = drawRandomFortune();
    collected.add(fortune.id);
    writeCollection(collected);
    syncCounter();
    renderCard(fortune);
    if (audio && typeof audio.play === 'function') {
      audio.play(fortune.rarity === 'SECRET' || fortune.rarity === 'EPIC' ? 'decorate' : 'chime');
    }
    if (onDrawn) onDrawn(fortune);
    drawGlobe();
  }

  function triggerShake() {
    if (shaking) return;
    shaking = true;
    shakeTimer = 0.7;
    if (shakeBtn) shakeBtn.disabled = true;
    if (audio && typeof audio.play === 'function') audio.play('chime');
  }

  if (shakeBtn) shakeBtn.addEventListener('click', triggerShake);
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      if (currentFortune && onOpenShare) {
        refreshGlobeSprites();
        onOpenShare({
          fortune: currentFortune,
          treeCanvas: cachedTreeCanvas,
          avatarCanvas: cachedAvatarCanvas,
        });
      }
    });
  }

  function open() {
    collected = readCollection();
    syncCounter();
    refreshGlobeSprites();
    if (!currentFortune) renderCard(null);
    shaking = false;
    shakeTimer = 0;
    if (shakeBtn) shakeBtn.disabled = false;
    modal.open();
    drawGlobe();
  }

  function update(dt) {
    if (root.hidden) return;
    clock += dt;
    if (shaking) {
      shakeTimer -= dt;
      if (shakeTimer <= 0) {
        finishShake();
        return;
      }
    }
    updateFlakes(dt);
    drawGlobe();
  }

  syncCounter();

  return {
    open,
    close: modal.close,
    update,
    get isOpen() { return modal.isOpen; },
    get collectedCount() { return collected.size; },
    get currentFortune() { return currentFortune; },
  };
}
