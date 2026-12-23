// Flappy Santa endless minigame (`#flappy-modal`).
// Uses fillCenteredText() from canvas-text.js for all Thai/emoji Canvas text
// (never uses centered textAlign to avoid iOS/iPad Safari horizontal drift).
import { createModal } from './modal.js';
import { fillCenteredText } from './canvas-text.js';
import { PAL } from '../art/palette.js';

const GAME_W = 320;
const GAME_H = 380;
const GROUND_H = 44;
const GROUND_Y = GAME_H - GROUND_H;

const SANTA_X = 88;
const SANTA_START_Y = 164;
const HIT_HALF_W = 11; // ~3-4px smaller than visual sleigh for fair grazing
const HIT_HALF_H = 8;

const GRAVITY = 860;
const FLAP_VY = -282;
const MAX_FALL_VY = 410;

const OBSTACLE_W = 48;
const BASE_SPEED = 114;
const SPEED_STEP = 2.1;
const MAX_SPEED = 182;

const BASE_GAP = 138;
const GAP_SHRINK = 0.85;
const MIN_GAP = 108;

const BASE_SPACING = 190;
const SPACING_SHRINK = 0.6;
const MIN_SPACING = 158;

const STAR_CHANCE = 0.42;
const STAR_RADIUS = 10;

function makeStars(count = 46) {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 71 + 19) % GAME_W,
    y: (i * 43 + 9) % (GROUND_Y - 120),
    big: i % 8 === 0,
    phase: i * 0.85,
  }));
}

function makeRoofs() {
  // Repeating seamless strip of cozy village rooftops & pines (total width = 384px)
  return [
    { x: 0, w: 46, h: 36, roof: 'gable', win: true },
    { x: 44, w: 24, h: 28, roof: 'pine' },
    { x: 66, w: 54, h: 48, roof: 'gable', win: true, chimney: true },
    { x: 118, w: 34, h: 26, roof: 'flat', win: true },
    { x: 150, w: 28, h: 38, roof: 'pine' },
    { x: 176, w: 58, h: 52, roof: 'spire', win: true },
    { x: 232, w: 22, h: 26, roof: 'pine' },
    { x: 252, w: 48, h: 40, roof: 'gable', win: true, chimney: true },
    { x: 298, w: 32, h: 30, roof: 'flat', win: false },
    { x: 328, w: 24, h: 34, roof: 'pine' },
    { x: 350, w: 36, h: 32, roof: 'gable', win: true },
  ];
}
const ROOF_STRIP_W = 384;

function drawAurora(g, clock) {
  g.save();
  const ribbons = [
    { baseY: 56, amp: 12, freq: 0.016, spd: 0.7, h: 30, c0: 'rgba(66, 245, 194, 0.0)', c1: 'rgba(66, 245, 194, 0.24)' },
    { baseY: 82, amp: 15, freq: 0.012, spd: -0.5, h: 34, c0: 'rgba(130, 148, 255, 0.0)', c1: 'rgba(110, 224, 255, 0.18)' },
  ];
  for (const r of ribbons) {
    const grad = g.createLinearGradient(0, r.baseY - r.h, 0, r.baseY + r.h);
    grad.addColorStop(0, r.c0);
    grad.addColorStop(0.55, r.c1);
    grad.addColorStop(1, r.c0);
    g.fillStyle = grad;
    g.beginPath();
    for (let x = 0; x <= GAME_W; x += 12) {
      const y = r.baseY + Math.sin(x * r.freq + clock * r.spd) * r.amp;
      if (x === 0) g.moveTo(x, y - r.h * 0.45);
      else g.lineTo(x, y - r.h * 0.45);
    }
    for (let x = GAME_W; x >= 0; x -= 12) {
      const y = r.baseY + Math.sin(x * r.freq + clock * r.spd) * r.amp + r.h * 0.65;
      g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  }
  g.restore();
}

function drawMoon(g) {
  g.save();
  g.fillStyle = 'rgba(255, 244, 196, 0.14)';
  g.beginPath();
  g.arc(266, 48, 26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff3be';
  g.beginPath();
  g.arc(266, 48, 15, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#e8d79b';
  g.fillRect(260, 44, 4, 4);
  g.fillRect(270, 52, 3, 3);
  g.restore();
}

function drawParallaxHills(g, offset) {
  const step = 160;
  const shift = ((offset % step) + step) % step;
  g.fillStyle = '#182854';
  g.beginPath();
  g.moveTo(0, GROUND_Y);
  for (let x = -shift - step; x <= GAME_W + step; x += 80) {
    g.quadraticCurveTo(x + 40, GROUND_Y - 82, x + 80, GROUND_Y - 46);
  }
  g.lineTo(GAME_W, GROUND_Y);
  g.closePath();
  g.fill();
}

function drawVillageRoofs(g, roofs, offset) {
  const baseShift = ((offset % ROOF_STRIP_W) + ROOF_STRIP_W) % ROOF_STRIP_W;
  for (let rep = -1; rep <= 1; rep++) {
    const ox = Math.round(rep * ROOF_STRIP_W - baseShift);
    if (ox > GAME_W || ox + ROOF_STRIP_W < 0) continue;
    for (const b of roofs) {
      const x = ox + b.x;
      if (x > GAME_W || x + b.w < 0) continue;
      if (b.roof === 'pine') {
        const cx = x + b.w / 2;
        g.fillStyle = '#10253f';
        g.beginPath();
        g.moveTo(cx, GROUND_Y - b.h);
        g.lineTo(x + b.w, GROUND_Y - 4);
        g.lineTo(x, GROUND_Y - 4);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(220, 236, 255, 0.25)';
        g.beginPath();
        g.moveTo(cx, GROUND_Y - b.h);
        g.lineTo(cx + 5, GROUND_Y - b.h + 10);
        g.lineTo(cx - 5, GROUND_Y - b.h + 10);
        g.closePath();
        g.fill();
        continue;
      }
      // Cottage body silhouette
      const bodyTop = GROUND_Y - b.h;
      g.fillStyle = '#121d42';
      g.fillRect(x, bodyTop, b.w, b.h);
      if (b.roof === 'gable') {
        g.beginPath();
        g.moveTo(x - 3, bodyTop + 2);
        g.lineTo(x + b.w / 2, bodyTop - 16);
        g.lineTo(x + b.w + 3, bodyTop + 2);
        g.closePath();
        g.fill();
        // Snow trim on roof
        g.strokeStyle = 'rgba(220, 236, 255, 0.42)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x - 2, bodyTop + 1);
        g.lineTo(x + b.w / 2, bodyTop - 15);
        g.lineTo(x + b.w + 2, bodyTop + 1);
        g.stroke();
      } else if (b.roof === 'spire') {
        g.beginPath();
        g.moveTo(x + b.w * 0.22, bodyTop);
        g.lineTo(x + b.w * 0.5, bodyTop - 28);
        g.lineTo(x + b.w * 0.78, bodyTop);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(220, 236, 255, 0.35)';
        g.fillRect(x, bodyTop - 2, b.w, 3);
      } else {
        g.fillStyle = 'rgba(220, 236, 255, 0.38)';
        g.fillRect(x - 1, bodyTop - 2, b.w + 2, 3);
      }
      if (b.chimney) {
        g.fillStyle = '#1a234a';
        g.fillRect(x + b.w - 13, bodyTop - 18, 7, 14);
      }
      if (b.win) {
        g.fillStyle = 'rgba(255, 214, 118, 0.78)';
        g.fillRect(x + 8, bodyTop + 12, 6, 7);
        if (b.w >= 44) g.fillRect(x + b.w - 14, bodyTop + 12, 6, 7);
        if (b.h >= 46) g.fillRect(x + Math.round(b.w / 2 - 3), bodyTop + 26, 6, 7);
      }
    }
  }
}

function drawGround(g, offset) {
  g.fillStyle = '#9db4df';
  g.fillRect(0, GROUND_Y, GAME_W, GROUND_H);
  g.fillStyle = '#e7f0ff';
  g.fillRect(0, GROUND_Y + 3, GAME_W, GROUND_H - 3);
  g.fillStyle = '#ffffff';
  g.fillRect(0, GROUND_Y + 3, GAME_W, 5);
  // Scrolling pixel snow drifts
  const step = 32;
  const shift = Math.round(((offset % step) + step) % step);
  g.fillStyle = '#c8daf6';
  for (let x = -shift - step; x < GAME_W + step; x += step) {
    g.fillRect(x, GROUND_Y + 12, 16, 4);
    g.fillRect(x + 12, GROUND_Y + 24, 12, 4);
    g.fillRect(x + 4, GROUND_Y + 34, 18, 3);
  }
  g.fillStyle = PAL.outline;
  g.fillRect(0, GROUND_Y, GAME_W, 2);
}

function drawTopPineIcicle(g, x, bottomY) {
  if (bottomY <= 0) return;
  const rx = Math.round(x);
  const w = OBSTACLE_W;
  const h = Math.round(bottomY);

  // Dark pine pillar trunk / foliage body
  g.fillStyle = PAL.outline;
  g.fillRect(rx - 2, -2, w + 4, h + 2);

  g.fillStyle = '#1f5e47';
  g.fillRect(rx, 0, w, h);
  g.fillStyle = '#2d825f';
  g.fillRect(rx + 4, 0, 14, h);
  g.fillStyle = '#164534';
  g.fillRect(rx + w - 12, 0, 12, h);

  // Layered snowy pine bough stripes
  for (let by = Math.max(0, h - 18); by > -8; by -= 22) {
    g.fillStyle = '#174d39';
    g.fillRect(rx, by, w, 6);
    g.fillStyle = '#d8ecff';
    g.fillRect(rx + 2, by + 6, 12, 4);
    g.fillRect(rx + 20, by + 6, 14, 3);
    g.fillRect(rx + 38, by + 6, 8, 4);
  }

  // Frosted cap rim right above the gap
  const lipY = h - 12;
  g.fillStyle = PAL.outline;
  g.fillRect(rx - 5, lipY - 2, w + 10, 14);
  g.fillStyle = '#8ad3f5';
  g.fillRect(rx - 3, lipY, w + 6, 10);
  g.fillStyle = '#e7f6ff';
  g.fillRect(rx - 3, lipY, w + 6, 4);

  // Hanging pixel icicles pointing down
  const icicles = [
    { dx: 1, iw: 6, ih: 11 },
    { dx: 12, iw: 5, ih: 7 },
    { dx: 22, iw: 7, ih: 13 },
    { dx: 35, iw: 6, ih: 9 },
  ];
  for (const ic of icicles) {
    const ix = rx + ic.dx;
    g.fillStyle = PAL.outline;
    g.beginPath();
    g.moveTo(ix - 1, h - 1);
    g.lineTo(ix + ic.iw + 1, h - 1);
    g.lineTo(ix + ic.iw / 2, h + ic.ih + 1);
    g.closePath();
    g.fill();
    g.fillStyle = '#bdf0ff';
    g.beginPath();
    g.moveTo(ix, h - 1);
    g.lineTo(ix + ic.iw, h - 1);
    g.lineTo(ix + ic.iw / 2, h + ic.ih);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(ix + 1, h, 2, Math.max(2, Math.floor(ic.ih * 0.45)));
  }
}

function drawBottomChimney(g, x, topY) {
  const h = GROUND_Y - topY;
  if (h <= 0) return;
  const rx = Math.round(x);
  const ry = Math.round(topY);
  const w = OBSTACLE_W;

  // Outline & red brick chimney shaft
  g.fillStyle = PAL.outline;
  g.fillRect(rx - 2, ry, w + 4, h + 2);
  g.fillStyle = '#a8343d';
  g.fillRect(rx, ry, w, h);
  g.fillStyle = '#cc4950';
  g.fillRect(rx, ry, 14, h);
  g.fillStyle = '#752028';
  g.fillRect(rx + w - 10, ry, 10, h);

  // Brick mortar lines
  g.fillStyle = 'rgba(42, 18, 28, 0.42)';
  const rowH = 12;
  for (let by = ry + 14; by < GROUND_Y; by += rowH) {
    g.fillRect(rx, by, w, 2);
    const offset = ((by - ry) / rowH) % 2 === 0 ? 0 : 12;
    for (let bx = rx + offset; bx < rx + w; bx += 22) {
      g.fillRect(bx, by - rowH + 2, 2, rowH - 2);
    }
  }

  // Wider stone/brick chimney lip
  g.fillStyle = PAL.outline;
  g.fillRect(rx - 5, ry - 2, w + 10, 14);
  g.fillStyle = '#8b2630';
  g.fillRect(rx - 3, ry, w + 6, 10);
  g.fillStyle = '#bf424a';
  g.fillRect(rx - 3, ry, 16, 10);

  // Fluffy snow cap dripping over the chimney rim
  g.fillStyle = '#d3e4fc';
  g.fillRect(rx - 4, ry - 2, w + 8, 7);
  g.fillStyle = '#ffffff';
  g.fillRect(rx - 4, ry - 3, w + 8, 5);
  // Snow drips
  g.fillRect(rx + 2, ry + 3, 7, 6);
  g.fillRect(rx + 18, ry + 3, 9, 8);
  g.fillRect(rx + 36, ry + 3, 7, 5);
  g.fillStyle = '#c8dbf8';
  g.fillRect(rx + 2, ry + 8, 7, 2);
  g.fillRect(rx + 18, ry + 10, 9, 2);
  g.fillRect(rx + 36, ry + 7, 7, 2);
}

function drawGoldenStar(g, x, y, clock) {
  g.save();
  g.translate(Math.round(x), Math.round(y + Math.sin(clock * 5.2) * 3));
  const pulse = 1 + Math.sin(clock * 8) * 0.1;
  g.scale(pulse, pulse);

  // Soft outer halo
  g.fillStyle = 'rgba(255, 224, 118, 0.34)';
  g.beginPath();
  g.arc(0, 0, 15, 0, Math.PI * 2);
  g.fill();

  // 5-point gold star
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 11.5 : 5;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fillStyle = '#ffd35a';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = PAL.outline;
  g.stroke();

  g.fillStyle = '#fffdf0';
  g.fillRect(-2, -2, 4, 4);
  g.restore();
}

function drawSantaSleigh(g, x, y, angle) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(angle);

  // Golden sleigh runners
  g.fillStyle = PAL.outline;
  g.fillRect(-20, 9, 39, 5);
  g.fillRect(15, 5, 6, 6);
  g.fillStyle = '#ffd35a';
  g.fillRect(-19, 10, 36, 3);
  g.fillRect(16, 6, 4, 4);
  // Runner struts
  g.fillStyle = '#e0a52c';
  g.fillRect(-10, 6, 3, 4);
  g.fillRect(6, 6, 3, 4);

  // Gift sack on back
  g.fillStyle = PAL.outline;
  g.fillRect(-19, -11, 12, 13);
  g.fillStyle = '#8d4f38';
  g.fillRect(-18, -10, 10, 11);
  g.fillStyle = '#ffd35a';
  g.fillRect(-14, -12, 4, 2);
  g.fillStyle = '#2d8a5e';
  g.fillRect(-16, -8, 4, 4);

  // Red sleigh body with gold trim
  g.fillStyle = PAL.outline;
  g.fillRect(-18, -4, 34, 12);
  g.fillStyle = '#c62839';
  g.fillRect(-16, -2, 30, 8);
  g.fillStyle = '#f05460';
  g.fillRect(-16, -2, 30, 2);
  g.fillStyle = '#ffd35a';
  g.fillRect(-16, 4, 30, 2);
  // Little front lantern glow
  g.fillStyle = '#fff3be';
  g.fillRect(14, -2, 3, 3);

  // Santa torso, face, beard & hat
  g.fillStyle = PAL.outline;
  g.fillRect(-6, -12, 14, 10);
  g.fillStyle = '#d23f4c';
  g.fillRect(-5, -11, 12, 8);
  g.fillStyle = '#ffffff';
  g.fillRect(-4, -10, 10, 2);

  // Head
  g.fillStyle = PAL.outline;
  g.fillRect(-3, -19, 10, 9);
  g.fillStyle = '#ffd8bd';
  g.fillRect(-2, -18, 8, 7);
  // Eye
  g.fillStyle = '#241639';
  g.fillRect(3, -16, 2, 2);
  // Fluffy beard
  g.fillStyle = '#ffffff';
  g.fillRect(-3, -13, 9, 4);
  g.fillRect(4, -14, 3, 3);

  // Santa hat
  g.fillStyle = PAL.outline;
  g.fillRect(-4, -24, 11, 6);
  g.fillRect(-9, -22, 6, 4);
  g.fillStyle = '#c62839';
  g.fillRect(-3, -23, 9, 4);
  g.fillRect(-8, -21, 5, 2);
  g.fillStyle = '#ffffff';
  g.fillRect(-4, -19, 11, 2);
  g.fillRect(-10, -21, 3, 3);

  g.restore();
}

export function createFlappyModal(root, { community = null, audio = null, onGameOver = null } = {}) {
  if (!root) {
    return { open() {}, close() {}, get isOpen() { return false; } };
  }
  const canvas = root.querySelector('[data-flappy-canvas]');
  const flapBtn = root.querySelector('[data-flappy-flap]');
  const startBtn = root.querySelector('[data-flappy-start]');
  const scoreHud = root.querySelector('[data-flappy-score]');
  const bestHud = root.querySelector('[data-flappy-best-hud]');
  const bestEl = root.querySelector('[data-flappy-best]');
  const boardEl = root.querySelector('[data-flappy-leaderboard]');
  const statusEl = root.querySelector('[data-flappy-status]');

  const g = canvas ? canvas.getContext('2d') : null;
  if (canvas) {
    canvas.width = GAME_W;
    canvas.height = GAME_H;
  }

  const stars = makeStars(46);
  const roofs = makeRoofs();

  let rafId = null;
  let lastTs = 0;
  let clock = 0;
  let scrollDist = 0;
  let state = 'ready'; // 'ready' | 'playing' | 'over'
  let score = 0;
  let myBest = 0;
  let lastWasNewBest = false;
  let overLock = 0;
  let shakeTime = 0;
  let hitFlash = 0;
  let lastGapCenter = 166;
  let trailTimer = 0;

  let santa = { y: SANTA_START_Y, vy: 0, angle: 0 };
  let pipes = []; // { x, gapY, gapH, passed, star: { x, y, collected } | null }
  let trail = []; // snow & gold sparkle trail particles
  let popups = [];

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const modal = createModal(root, { onClose: stopLoop });

  function getSpeed() {
    return Math.min(MAX_SPEED, BASE_SPEED + score * SPEED_STEP);
  }

  function getGap() {
    return Math.max(MIN_GAP, BASE_GAP - score * GAP_SHRINK);
  }

  function getSpacing() {
    return Math.max(MIN_SPACING, BASE_SPACING - score * SPACING_SHRINK);
  }

  function syncHud() {
    if (scoreHud) scoreHud.textContent = String(score);
    if (bestHud) bestHud.textContent = String(myBest);
    if (bestEl) bestEl.textContent = `สถิติสูงสุดของฉัน: ${myBest} คะแนน`;
    if (startBtn) startBtn.textContent = state === 'over' ? 'เล่นใหม่' : 'เริ่มเกม / เล่นใหม่';
    if (flapBtn) flapBtn.disabled = state === 'over';
  }

  function renderLeaderboard(list) {
    if (!boardEl) return;
    boardEl.textContent = '';
    if (!Array.isArray(list) || !list.length) {
      const li = document.createElement('li');
      li.className = 'mg-lb-empty';
      li.textContent = 'ยังไม่มีสถิติ — เป็นคนแรกเลย!';
      boardEl.append(li);
      return;
    }
    const medals = ['🥇', '🥈', '🥉', '4', '5'];
    list.slice(0, 5).forEach((entry, idx) => {
      const li = document.createElement('li');
      li.className = 'mg-lb-row';
      if (entry.isSelf) li.classList.add('self');
      const rank = document.createElement('span');
      rank.className = 'mg-lb-rank';
      rank.textContent = medals[idx] || String(idx + 1);
      const name = document.createElement('span');
      name.className = 'mg-lb-name';
      name.textContent = entry.playerName || 'Little Star';
      const pts = document.createElement('strong');
      pts.className = 'mg-lb-pts';
      pts.textContent = `${entry.bestScore || 0} คะแนน`;
      li.append(rank, name, pts);
      boardEl.append(li);
    });
  }

  async function refreshLeaderboard() {
    if (!community || typeof community.fetchFlappyLeaderboard !== 'function') {
      renderLeaderboard([]);
      return;
    }
    try {
      const res = await community.fetchFlappyLeaderboard({ limit: 5 });
      if (res) {
        myBest = Math.max(myBest, Number(res.myBest) || 0);
        renderLeaderboard(res.leaderboard || []);
        syncHud();
      }
    } catch {
      renderLeaderboard([]);
    }
  }

  function spawnSparkles(cx, cy, color = '#ffd35a', count = 12, spread = 56) {
    const cols = ['#fffdf2', '#ffd35a', color, '#aef4ff'];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 28 + Math.random() * spread;
      trail.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        sz: Math.random() < 0.4 ? 4 : 3,
        color: cols[i % cols.length],
        age: 0,
        life: 0.38 + Math.random() * 0.28,
      });
    }
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, age: 0, life: 0.78 });
  }

  function spawnPipe(xPos) {
    const gapH = getGap();
    const minCenter = 48 + gapH / 2;
    const maxCenter = GROUND_Y - 42 - gapH / 2;
    // Keep vertical jumps between consecutive pipes fun and reachable
    const maxDelta = 82;
    const low = Math.max(minCenter, lastGapCenter - maxDelta);
    const high = Math.min(maxCenter, lastGapCenter + maxDelta);
    const gapY = Math.round(low + Math.random() * Math.max(1, high - low));
    lastGapCenter = gapY;

    const hasStar = Math.random() < STAR_CHANCE;
    const star = hasStar
      ? {
        x: xPos + OBSTACLE_W / 2,
        y: gapY + (Math.random() - 0.5) * Math.max(8, gapH * 0.34),
        collected: false,
      }
      : null;

    pipes.push({
      x: xPos,
      gapY,
      gapH,
      passed: false,
      star,
    });
  }

  function resetToReady() {
    state = 'ready';
    score = 0;
    lastWasNewBest = false;
    overLock = 0;
    shakeTime = 0;
    hitFlash = 0;
    lastGapCenter = SANTA_START_Y;
    santa = { y: SANTA_START_Y, vy: 0, angle: 0 };
    pipes = [];
    trail = [];
    popups = [];
    trailTimer = 0;
    if (statusEl) statusEl.hidden = true;
    syncHud();
  }

  async function finishRound() {
    if (state === 'over') return;
    state = 'over';
    overLock = 0.42;
    shakeTime = 0.22;
    hitFlash = 0.55;
    lastWasNewBest = score > myBest;
    if (score > myBest) myBest = score;
    spawnSparkles(SANTA_X, santa.y, '#ff8aa0', 16, 78);
    syncHud();

    if (statusEl) {
      statusEl.textContent = lastWasNewBest ? `สถิติใหม่! ${score} คะแนน 🎉` : `จบเกม! ได้ ${score} คะแนน`;
      statusEl.hidden = false;
    }
    if (audio && typeof audio.play === 'function') {
      audio.play(lastWasNewBest ? 'decorate' : 'hit');
    }
    if (community && typeof community.submitFlappyScore === 'function' && score > 0) {
      try {
        const saved = await community.submitFlappyScore(score);
        if (saved && saved.bestScore > myBest) myBest = saved.bestScore;
      } catch { /* silent fallback */ }
    }
    await refreshLeaderboard();
    if (onGameOver) onGameOver({ score, isNewBest: lastWasNewBest });
  }

  function flap() {
    if (state === 'over') return;
    if (state === 'ready') {
      state = 'playing';
      // Give generous initial horizontal distance before the first chimney
      spawnPipe(GAME_W + 76);
      if (statusEl) statusEl.hidden = true;
      syncHud();
    }
    santa.vy = FLAP_VY;
    santa.angle = -0.34;
    // Little burst of magic snow/gold dust below the sleigh runners
    spawnSparkles(SANTA_X - 16, santa.y + 8, '#ffffff', 5, 34);
    if (audio && typeof audio.play === 'function') {
      audio.play('flap');
    }
  }

  function step(dt) {
    clock += dt;
    if (overLock > 0) overLock = Math.max(0, overLock - dt);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt * 2.2);

    const activeSpeed = state === 'playing' ? getSpeed() : (state === 'ready' ? 42 : 0);
    scrollDist += activeSpeed * dt;

    // Gentle snow & gold trail particles behind Santa
    if (state === 'ready' || state === 'playing') {
      trailTimer -= dt;
      if (trailTimer <= 0) {
        trailTimer = state === 'playing' ? 0.045 : 0.085;
        trail.push({
          x: SANTA_X - 18,
          y: santa.y + 6 + (Math.random() - 0.5) * 6,
          vx: -activeSpeed * 0.7 - 12 - Math.random() * 14,
          vy: (Math.random() - 0.5) * 18,
          sz: Math.random() < 0.35 ? 3 : 2,
          color: Math.random() < 0.45 ? '#ffd35a' : '#eef7ff',
          age: 0,
          life: 0.42 + Math.random() * 0.2,
        });
      }
    }

    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life) trail.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.age += dt;
      p.y -= 30 * dt;
      if (p.age >= p.life) popups.splice(i, 1);
    }

    if (state === 'ready') {
      santa.y = SANTA_START_Y + Math.sin(clock * 4.2) * 7;
      santa.angle = Math.cos(clock * 4.2) * 0.06;
      return;
    }

    if (state !== 'playing') return;

    // Santa vertical physics (frame-rate independent via clamped dt)
    santa.vy = Math.min(MAX_FALL_VY, santa.vy + GRAVITY * dt);
    santa.y += santa.vy * dt;
    if (santa.y < 18) {
      santa.y = 18;
      if (santa.vy < 0) santa.vy = 0;
    }
    const targetAngle = Math.max(-0.34, Math.min(0.62, santa.vy / 460));
    santa.angle += (targetAngle - santa.angle) * Math.min(1, dt * 11);

    // Move obstacles & spawn next pair
    const speed = getSpeed();
    for (const pipe of pipes) {
      pipe.x -= speed * dt;
      if (pipe.star) pipe.star.x -= speed * dt;

      // Score +1 when sleigh clears the chimney pair
      if (!pipe.passed && pipe.x + OBSTACLE_W < SANTA_X - HIT_HALF_W) {
        pipe.passed = true;
        score += 1;
        addPopup(SANTA_X + 18, santa.y - 26, '+1', '#aef4ff');
        if (audio && typeof audio.play === 'function') audio.play('score');
        syncHud();
      }

      // Golden star bonus (+3)
      if (pipe.star && !pipe.star.collected) {
        const dx = pipe.star.x - SANTA_X;
        const dy = pipe.star.y - santa.y;
        if (Math.hypot(dx, dy) < STAR_RADIUS + HIT_HALF_W + 4) {
          pipe.star.collected = true;
          score += 3;
          spawnSparkles(pipe.star.x, pipe.star.y, '#ffd35a', 14, 62);
          addPopup(pipe.star.x, pipe.star.y - 16, '+3 ⭐', '#ffd35a');
          if (audio && typeof audio.play === 'function') audio.play('star');
          syncHud();
        }
      }

      // Fair AABB collision check against smaller inner hitbox
      const hitLeft = SANTA_X - HIT_HALF_W;
      const hitRight = SANTA_X + HIT_HALF_W;
      const hitTop = santa.y - HIT_HALF_H;
      const hitBottom = santa.y + HIT_HALF_H;

      const pipeTopBottom = pipe.gapY - pipe.gapH / 2;
      const pipeBotTop = pipe.gapY + pipe.gapH / 2;
      const overlapX = hitRight > pipe.x && hitLeft < pipe.x + OBSTACLE_W;
      if (overlapX && (hitTop < pipeTopBottom || hitBottom > pipeBotTop)) {
        finishRound();
        return;
      }
    }

    // Remove off-screen pipes & keep next pipe queued
    while (pipes.length && pipes[0].x + OBSTACLE_W < -16) {
      pipes.shift();
    }
    const lastPipe = pipes[pipes.length - 1];
    if (!lastPipe || lastPipe.x <= GAME_W - getSpacing()) {
      spawnPipe(GAME_W + 12);
    }

    // Ground collision check
    if (santa.y + HIT_HALF_H >= GROUND_Y) {
      santa.y = GROUND_Y - HIT_HALF_H;
      finishRound();
    }
  }

  function render() {
    if (!g) return;
    g.save();
    if (shakeTime > 0) {
      const mag = (shakeTime / 0.22) * 4;
      g.translate(Math.round((Math.random() - 0.5) * mag * 2), Math.round((Math.random() - 0.5) * mag * 2));
    }

    // Deep winter night sky gradient
    const sky = g.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#060a24');
    sky.addColorStop(0.5, '#121f58');
    sky.addColorStop(1, '#243c7a');
    g.fillStyle = sky;
    g.fillRect(0, 0, GAME_W, GAME_H);

    // Twinkling stars
    for (const st of stars) {
      const a = 0.4 + 0.6 * Math.sin(clock * 2.4 + st.phase);
      g.fillStyle = `rgba(255, 248, 206, ${a.toFixed(2)})`;
      g.fillRect(st.x, st.y, st.big ? 3 : 2, st.big ? 3 : 2);
    }

    // Aurora borealis ribbons & crescent moon
    drawAurora(g, clock);
    drawMoon(g);

    // Parallax snowy hills & village rooftop silhouettes
    drawParallaxHills(g, scrollDist * 0.2);
    drawVillageRoofs(g, roofs, scrollDist * 0.45);

    // Obstacles: top pine/icicle pillars + bottom snow-capped brick chimneys
    for (const pipe of pipes) {
      const topBottom = pipe.gapY - pipe.gapH / 2;
      const botTop = pipe.gapY + pipe.gapH / 2;
      drawTopPineIcicle(g, pipe.x, topBottom);
      drawBottomChimney(g, pipe.x, botTop);
      if (pipe.star && !pipe.star.collected) {
        drawGoldenStar(g, pipe.star.x, pipe.star.y, clock);
      }
    }

    // Snow & gold sparkle trail behind Santa
    for (const p of trail) {
      const a = Math.max(0, 1 - p.age / p.life);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      g.restore();
    }

    // Santa on sleigh
    drawSantaSleigh(g, SANTA_X, santa.y, santa.angle);

    // Foreground scrolling snow ground
    drawGround(g, scrollDist);

    // Floating score popups (Safari-safe fillCenteredText)
    g.textBaseline = 'middle';
    g.font = '800 16px system-ui, -apple-system, sans-serif';
    for (const p of popups) {
      const a = Math.max(0, 1 - p.age / p.life);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = '#241639';
      fillCenteredText(g, p.text, p.x + 1, p.y + 1, 120);
      g.fillStyle = p.color;
      fillCenteredText(g, p.text, p.x, p.y, 120);
      g.restore();
    }

    // Ready hint floating below Santa (keeps Santa clearly visible!)
    if (state === 'ready') {
      const boxW = 248;
      const boxX = Math.round((GAME_W - boxW) / 2);
      const boxY = 232;
      g.fillStyle = 'rgba(9, 13, 46, 0.72)';
      g.fillRect(boxX, boxY, boxW, 64);
      g.strokeStyle = '#ffd35a';
      g.lineWidth = 2.5;
      g.strokeRect(boxX, boxY, boxW, 64);
      g.textBaseline = 'middle';
      g.font = '800 15px system-ui, -apple-system, sans-serif';
      g.fillStyle = '#fff1b4';
      fillCenteredText(g, 'แตะจอ หรือกด Space เพื่อบิน!', GAME_W / 2, boxY + 23, boxW - 18);
      g.font = '700 12px system-ui, -apple-system, sans-serif';
      g.fillStyle = '#aef4ff';
      fillCenteredText(g, 'ลอดปล่องไฟ +1  ·  ⭐ ดาวทอง +3', GAME_W / 2, boxY + 46, boxW - 18);
    }

    // Game Over overlay card (Safari-safe fillCenteredText)
    if (state === 'over') {
      const boxX = 20;
      const boxW = GAME_W - 40;
      const maxTextW = boxW - 22;
      g.fillStyle = 'rgba(9, 13, 46, 0.78)';
      g.fillRect(boxX, 114, boxW, 132);
      g.strokeStyle = '#ffd35a';
      g.lineWidth = 3;
      g.strokeRect(boxX, 114, boxW, 132);
      g.textBaseline = 'middle';
      g.font = '800 21px system-ui, -apple-system, sans-serif';
      g.fillStyle = '#fff1b4';
      fillCenteredText(g, `จบเกม! ${score} คะแนน`, GAME_W / 2, 152, maxTextW);
      g.font = '700 15px system-ui, -apple-system, sans-serif';
      g.fillStyle = lastWasNewBest ? '#ffd35a' : '#e8f0ff';
      fillCenteredText(g, lastWasNewBest ? 'สถิติใหม่! 🎉' : `สถิติสูงสุดของฉัน: ${myBest} คะแนน`, GAME_W / 2, 186, maxTextW);
      g.font = '600 13px system-ui, -apple-system, sans-serif';
      g.fillStyle = '#9ff5ff';
      fillCenteredText(g, 'กด "เล่นใหม่" เพื่อบินต่อแบบไม่จำกัด!', GAME_W / 2, 218, maxTextW);
    }

    // Brief white flash on collision
    if (hitFlash > 0.02) {
      g.fillStyle = `rgba(255, 240, 224, ${Math.min(0.45, hitFlash).toFixed(2)})`;
      g.fillRect(0, 0, GAME_W, GAME_H);
    }

    g.restore();
  }

  function loop(ts) {
    if (root.hidden) { rafId = null; return; }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    step(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state === 'ready' || state === 'playing') flap();
    });
  }
  if (flapBtn) {
    flapBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state === 'ready' || state === 'playing') flap();
    });
  }
  if (startBtn) startBtn.addEventListener('click', resetToReady);

  window.addEventListener('keydown', (e) => {
    if (root.hidden || e.repeat) return;
    if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (state === 'ready' || state === 'playing') {
        flap();
      } else if (state === 'over' && overLock <= 0) {
        resetToReady();
      }
    }
  });

  function open() {
    resetToReady();
    modal.open();
    refreshLeaderboard();
    lastTs = 0;
    if (rafId === null) rafId = requestAnimationFrame(loop);
  }

  return {
    open,
    close: modal.close,
    flap,
    startRound: resetToReady,
    get isOpen() { return modal.isOpen; },
    get score() { return score; },
    get state() { return state; },
  };
}
