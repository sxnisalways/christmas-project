// Gift Tower Stack minigame (`#stack-modal`).
// Uses fillCenteredText() from canvas-text.js for all Thai/emoji Canvas text
// (never sets ctx.textAlign = 'center' to avoid iOS/iPad Safari horizontal drift).
import { createModal } from './modal.js';
import { fillCenteredText } from './canvas-text.js';
import { PAL } from '../art/palette.js';

const GAME_W = 320;
const GAME_H = 380;
const BOX_H = 26;
const BASE_Y = 334;
const BASE_BOX_W = 148;
const PERFECT_PX = 5;
const BASE_SPEED = 112;
const SPEED_STEP = 7;
const MAX_SPEED = 248;
const BONUS_WIDTH = 14;

const GIFT_PALETTES = [
  { body: '#d23f4c', hi: '#f36a68', dark: '#8e2742', ribbon: '#ffd35a', bow: '#fff1b4' }, // red
  { body: '#2d8a5e', hi: '#48b878', dark: '#1c5a3e', ribbon: '#ffd35a', bow: '#fff1b4' }, // green
  { body: '#d99a26', hi: '#ffd35a', dark: '#946210', ribbon: '#d23f4c', bow: '#ff9aa8' }, // gold
  { body: '#6e47b8', hi: '#9c78e0', dark: '#462a7d', ribbon: '#ffd35a', bow: '#fff1b4' }, // purple
];

function makeStars(count = 46) {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 73 + 17) % GAME_W,
    y: (i * 47 + 11) % (GAME_H - 90),
    big: i % 9 === 0,
    phase: i * 0.9,
  }));
}

function drawPine(g, cx, baseY, h, color) {
  const tiers = [
    { top: 0, w: h * 0.34, hh: h * 0.38 },
    { top: 0.26, w: h * 0.52, hh: h * 0.42 },
    { top: 0.52, w: h * 0.72, hh: h * 0.46 },
  ];
  g.fillStyle = color;
  for (const t of tiers) {
    const ty = baseY - h + h * t.top;
    const th = h * t.hh;
    g.beginPath();
    g.moveTo(cx, ty);
    g.lineTo(cx + t.w / 2, ty + th);
    g.lineTo(cx - t.w / 2, ty + th);
    g.closePath();
    g.fill();
    // Soft snow cap on tip
    g.fillStyle = 'rgba(232, 240, 255, 0.26)';
    g.beginPath();
    g.moveTo(cx, ty);
    g.lineTo(cx + t.w * 0.18, ty + th * 0.3);
    g.lineTo(cx - t.w * 0.18, ty + th * 0.3);
    g.closePath();
    g.fill();
    g.fillStyle = color;
  }
}

function drawGiftBox(g, x, y, w, h, pal, { showBow = true, flash = 0 } = {}) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(4, Math.round(w));
  const rh = Math.round(h);

  // Outer pixel border
  g.fillStyle = PAL.outline;
  g.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);

  // Main gift body + highlight & shadow bands
  g.fillStyle = pal.body;
  g.fillRect(rx, ry, rw, rh);
  g.fillStyle = pal.hi;
  g.fillRect(rx, ry, Math.max(2, Math.floor(rw * 0.28)), rh);
  g.fillStyle = pal.dark;
  g.fillRect(rx, ry + rh - 5, rw, 5);

  // Center vertical & horizontal ribbons
  const ribW = Math.min(rw - 2, Math.max(4, Math.round(rw * 0.16)));
  const ribX = Math.round(rx + (rw - ribW) / 2);
  g.fillStyle = pal.ribbon;
  g.fillRect(ribX, ry, ribW, rh);
  g.fillRect(rx, ry + Math.round(rh * 0.42), rw, 4);

  // Top lid highlight lip
  g.fillStyle = 'rgba(255, 255, 255, 0.22)';
  g.fillRect(rx, ry, rw, 3);

  // Little bow on top (shown on active mover & top placed box)
  if (showBow && rw >= 16) {
    const cx = Math.round(rx + rw / 2);
    g.fillStyle = PAL.outline;
    g.fillRect(cx - 8, ry - 6, 7, 5);
    g.fillRect(cx + 1, ry - 6, 7, 5);
    g.fillStyle = pal.ribbon;
    g.fillRect(cx - 7, ry - 5, 5, 3);
    g.fillRect(cx + 2, ry - 5, 5, 3);
    g.fillStyle = pal.bow;
    g.fillRect(cx - 2, ry - 5, 4, 4);
  }

  // PERFECT gold flash overlay
  if (flash > 0.02) {
    g.save();
    g.globalAlpha = Math.min(0.75, flash);
    g.fillStyle = '#fff8d6';
    g.fillRect(rx, ry, rw, rh);
    g.restore();
  }
}

export function createStackModal(root, { community = null, audio = null, onGameOver = null } = {}) {
  if (!root) {
    return { open() {}, close() {}, get isOpen() { return false; } };
  }
  const canvas = root.querySelector('[data-stack-canvas]');
  const dropBtn = root.querySelector('[data-stack-drop]');
  const startBtn = root.querySelector('[data-stack-start]');
  const floorsHud = root.querySelector('[data-stack-floors]');
  const perfectHud = root.querySelector('[data-stack-perfect]');
  const bestEl = root.querySelector('[data-stack-best]');
  const boardEl = root.querySelector('[data-stack-leaderboard]');
  const statusEl = root.querySelector('[data-stack-status]');

  const g = canvas ? canvas.getContext('2d') : null;
  if (canvas) {
    canvas.width = GAME_W;
    canvas.height = GAME_H;
  }

  const stars = makeStars(48);
  let rafId = null;
  let lastTs = 0;
  let clock = 0;
  let state = 'idle'; // 'idle' | 'playing' | 'over'
  let floors = 0;
  let perfectCombo = 0;
  let myBest = 0;
  let lastWasNewBest = false;
  let stack = []; // [{ x, w, pal, flash }]
  let mover = null; // { x, w, dir, speed, pal }
  let cameraY = 0;
  let targetCameraY = 0;
  let slices = []; // trimmed falling pieces { x, y, w, h, vx, vy, pal, alpha }
  let particles = []; // sparkle particles { x, y, vx, vy, color, age, life }
  let popups = []; // { x, y, text, color, age, life }

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const modal = createModal(root, { onClose: stopLoop });

  function syncHud() {
    if (floorsHud) floorsHud.textContent = String(floors);
    if (perfectHud) {
      const show = state === 'playing' && perfectCombo >= 2;
      perfectHud.hidden = !show;
      if (show) perfectHud.textContent = `PERFECT x${perfectCombo}`;
    }
    if (bestEl) bestEl.textContent = `สถิติสูงสุดของฉัน: ${myBest} ชั้น`;
    if (startBtn) startBtn.textContent = state === 'idle' ? 'เริ่มเกม' : 'เล่นใหม่';
    if (dropBtn) dropBtn.disabled = state !== 'playing';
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
      pts.textContent = `${entry.bestFloors || 0} ชั้น`;
      li.append(rank, name, pts);
      boardEl.append(li);
    });
  }

  async function refreshLeaderboard() {
    if (!community || typeof community.fetchStackLeaderboard !== 'function') {
      renderLeaderboard([]);
      return;
    }
    try {
      const res = await community.fetchStackLeaderboard({ limit: 5 });
      if (res) {
        myBest = Math.max(myBest, Number(res.myBest) || 0);
        renderLeaderboard(res.leaderboard || []);
        syncHud();
      }
    } catch {
      renderLeaderboard([]);
    }
  }

  function spawnSparkles(cx, cy, color = '#ffd35a', count = 14) {
    const cols = ['#fffdf2', '#ffd35a', color, '#8ef2ff'];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 34 + Math.random() * 58;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 22,
        color: cols[i % cols.length],
        age: 0,
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, age: 0, life: 0.8 });
  }

  function spawnMover() {
    const top = stack[stack.length - 1];
    const dir = stack.length % 2 === 1 ? 1 : -1;
    const speed = Math.min(MAX_SPEED, BASE_SPEED + (stack.length - 1) * SPEED_STEP);
    mover = {
      x: dir > 0 ? -top.w + 18 : GAME_W - 18,
      w: top.w,
      dir,
      speed,
      pal: GIFT_PALETTES[stack.length % GIFT_PALETTES.length],
    };
  }

  function updateCameraTarget() {
    if (stack.length > 5) {
      targetCameraY = (stack.length - 5) * BOX_H;
    } else {
      targetCameraY = 0;
    }
  }

  async function finishRound() {
    state = 'over';
    mover = null;
    lastWasNewBest = floors > myBest;
    if (floors > myBest) myBest = floors;
    syncHud();
    if (statusEl) {
      statusEl.textContent = lastWasNewBest ? `สถิติใหม่! ${floors} ชั้น 🎉` : `จบเกม! ซ้อนได้ ${floors} ชั้น`;
      statusEl.hidden = false;
    }
    if (audio && typeof audio.play === 'function') {
      audio.play(lastWasNewBest ? 'decorate' : 'hit');
    }
    if (community && typeof community.submitStackScore === 'function' && floors > 0) {
      try {
        const saved = await community.submitStackScore(floors);
        if (saved && saved.bestFloors > myBest) myBest = saved.bestFloors;
      } catch { /* silent fallback */ }
    }
    await refreshLeaderboard();
    if (onGameOver) onGameOver({ floors, isNewBest: lastWasNewBest });
  }

  function dropBox() {
    if (state !== 'playing' || !mover) return;
    const prev = stack[stack.length - 1];
    const currY = BASE_Y - stack.length * BOX_H;
    const delta = mover.x - prev.x;
    const absDelta = Math.abs(delta);

    if (absDelta <= PERFECT_PX) {
      // PERFECT snap! Keep full width and reward combo
      perfectCombo += 1;
      let nextW = prev.w;
      let bonusText = 'PERFECT!';
      if (perfectCombo % 3 === 0 && nextW < BASE_BOX_W) {
        nextW = Math.min(BASE_BOX_W, nextW + BONUS_WIDTH);
        bonusText = `PERFECT x${perfectCombo}! +กว้าง`;
      } else if (perfectCombo >= 2) {
        bonusText = `PERFECT x${perfectCombo}!`;
      }
      const snapX = Math.round(prev.x - (nextW - prev.w) / 2);
      stack.push({ x: snapX, w: nextW, pal: mover.pal, flash: 0.72 });
      floors = stack.length - 1;
      spawnSparkles(snapX + nextW / 2, currY, '#ffd35a', perfectCombo >= 3 ? 20 : 14);
      addPopup(GAME_W / 2, currY - 18, bonusText, '#ffd35a');
      if (audio) {
        if (typeof audio.playPerfectCombo === 'function') audio.playPerfectCombo(perfectCombo);
        else if (typeof audio.play === 'function') audio.play('star');
      }
      updateCameraTarget();
      spawnMover();
      syncHud();
      return;
    }

    // Calculate overlap with top box
    const overlapLeft = Math.max(prev.x, mover.x);
    const overlapRight = Math.min(prev.x + prev.w, mover.x + mover.w);
    const overlapW = overlapRight - overlapLeft;

    if (overlapW <= 0) {
      // Complete miss: whole moving box drops off
      slices.push({
        x: mover.x,
        y: currY,
        w: mover.w,
        h: BOX_H,
        vx: delta >= 0 ? 48 : -48,
        vy: -30,
        pal: mover.pal,
        alpha: 1,
      });
      finishRound();
      return;
    }

    // Partial overlap: trim overhanging slice
    perfectCombo = 0;
    const trimW = mover.w - overlapW;
    const trimX = delta > 0 ? overlapRight : mover.x;
    slices.push({
      x: trimX,
      y: currY,
      w: trimW,
      h: BOX_H,
      vx: delta > 0 ? 36 : -36,
      vy: -24,
      pal: mover.pal,
      alpha: 1,
    });
    stack.push({ x: overlapLeft, w: overlapW, pal: mover.pal, flash: 0 });
    floors = stack.length - 1;
    if (audio && typeof audio.play === 'function') audio.play('catch');
    updateCameraTarget();
    spawnMover();
    syncHud();
  }

  function startRound() {
    state = 'playing';
    floors = 0;
    perfectCombo = 0;
    lastWasNewBest = false;
    cameraY = 0;
    targetCameraY = 0;
    slices = [];
    particles = [];
    popups = [];
    stack = [{ x: Math.round((GAME_W - BASE_BOX_W) / 2), w: BASE_BOX_W, pal: GIFT_PALETTES[0], flash: 0 }];
    spawnMover();
    if (statusEl) statusEl.hidden = true;
    if (audio && typeof audio.play === 'function') audio.play('chime');
    syncHud();
  }

  function step(dt) {
    clock += dt;
    // Smooth camera follow upward
    cameraY += (targetCameraY - cameraY) * Math.min(1, dt * 7);

    for (const box of stack) {
      if (box.flash > 0) box.flash = Math.max(0, box.flash - dt * 2.4);
    }

    if (state === 'playing' && mover) {
      mover.x += mover.dir * mover.speed * dt;
      const minX = 6;
      const maxX = GAME_W - mover.w - 6;
      if (mover.x <= minX) {
        mover.x = minX;
        mover.dir = 1;
      } else if (mover.x >= maxX) {
        mover.x = maxX;
        mover.dir = -1;
      }
    }

    for (let i = slices.length - 1; i >= 0; i--) {
      const s = slices[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 320 * dt;
      s.alpha -= dt * 0.9;
      if (s.alpha <= 0 || s.y > GAME_H + cameraY + 80) slices.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.age >= p.life) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.age += dt;
      p.y -= 32 * dt;
      if (p.age >= p.life) popups.splice(i, 1);
    }
  }

  function render() {
    if (!g) return;
    // Night sky gradient (subtle parallax shift as tower grows)
    const sky = g.createLinearGradient(0, 0, 0, GAME_H);
    sky.addColorStop(0, '#070a26');
    sky.addColorStop(0.55, '#131d56');
    sky.addColorStop(1, '#26397d');
    g.fillStyle = sky;
    g.fillRect(0, 0, GAME_W, GAME_H);

    // Twinkling stars
    for (const st of stars) {
      const sy = ((st.y + cameraY * 0.14) % (GAME_H - 60));
      const a = 0.45 + 0.55 * Math.sin(clock * 2.2 + st.phase);
      g.fillStyle = `rgba(255, 246, 200, ${a.toFixed(2)})`;
      g.fillRect(Math.round(st.x), Math.round(sy), st.big ? 3 : 2, st.big ? 3 : 2);
    }

    // World layer shifted by cameraY
    g.save();
    g.translate(0, Math.round(cameraY));

    // Distant snowy pines & snow ground at base
    const groundY = BASE_Y + BOX_H;
    drawPine(g, 38, groundY, 108, '#17345a');
    drawPine(g, 82, groundY, 76, '#1c4068');
    drawPine(g, 244, groundY, 82, '#1c4068');
    drawPine(g, 286, groundY, 114, '#17345a');
    g.fillStyle = '#c8d6f6';
    g.fillRect(0, groundY - 4, GAME_W, 44);
    g.fillStyle = '#eef4ff';
    g.fillRect(0, groundY, GAME_W, 40);

    // Stacked gift boxes
    for (let i = 0; i < stack.length; i++) {
      const box = stack[i];
      const by = BASE_Y - i * BOX_H;
      drawGiftBox(g, box.x, by, box.w, BOX_H, box.pal, {
        showBow: i === stack.length - 1 && state !== 'playing',
        flash: box.flash,
      });
    }

    // Active sliding gift box
    if (state === 'playing' && mover) {
      const my = BASE_Y - stack.length * BOX_H;
      drawGiftBox(g, mover.x, my, mover.w, BOX_H, mover.pal, { showBow: true });
    }

    // Falling trimmed slices
    for (const s of slices) {
      g.save();
      g.globalAlpha = Math.max(0, s.alpha);
      drawGiftBox(g, s.x, s.y, s.w, s.h, s.pal, { showBow: false });
      g.restore();
    }

    // Sparkle particles
    for (const p of particles) {
      const a = Math.max(0, 1 - p.age / p.life);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
      g.restore();
    }

    // Floating popups (Safari-safe fillCenteredText)
    g.textBaseline = 'middle';
    g.font = '800 17px system-ui, -apple-system, sans-serif';
    for (const p of popups) {
      const a = Math.max(0, 1 - p.age / p.life);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = '#241639';
      fillCenteredText(g, p.text, p.x + 1, p.y + 1, GAME_W - 24);
      g.fillStyle = p.color;
      fillCenteredText(g, p.text, p.x, p.y, GAME_W - 24);
      g.restore();
    }

    g.restore();

    // Idle / Game Over overlay (Safari-safe fillCenteredText)
    if (state !== 'playing') {
      const boxX = 18;
      const boxW = GAME_W - 36;
      const maxTextW = boxW - 20;
      g.fillStyle = 'rgba(9, 13, 46, 0.72)';
      g.fillRect(boxX, 118, boxW, 132);
      g.strokeStyle = '#ffd35a';
      g.lineWidth = 3;
      g.strokeRect(boxX, 118, boxW, 132);
      g.textBaseline = 'middle';
      if (state === 'idle') {
        g.font = '800 20px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#fff1b4';
        fillCenteredText(g, 'ซ้อนกล่องของขวัญ!', GAME_W / 2, 158, maxTextW);
        g.font = '700 13px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#ffffff';
        fillCenteredText(g, 'วางให้ตรงขอบเพื่อรับโบนัส PERFECT!', GAME_W / 2, 192, maxTextW);
        g.fillStyle = '#9ff5ff';
        fillCenteredText(g, 'แตะจอ หรือกด Space เพื่อวางกล่อง', GAME_W / 2, 222, maxTextW);
      } else {
        g.font = '800 20px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#fff1b4';
        fillCenteredText(g, `ซ้อนได้ ${floors} ชั้น!`, GAME_W / 2, 158, maxTextW);
        g.font = '700 15px system-ui, -apple-system, sans-serif';
        g.fillStyle = lastWasNewBest ? '#ffd35a' : '#e8f0ff';
        fillCenteredText(g, lastWasNewBest ? 'สถิติใหม่! 🎉' : `สถิติสูงสุดของฉัน: ${myBest} ชั้น`, GAME_W / 2, 194, maxTextW);
        g.font = '600 13px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#9ff5ff';
        fillCenteredText(g, 'กด "เล่นใหม่" เพื่อซ้อนให้สูงกว่าเดิม!', GAME_W / 2, 224, maxTextW);
      }
    }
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
      if (state === 'playing') dropBox();
    });
  }
  if (dropBtn) dropBtn.addEventListener('click', dropBox);
  if (startBtn) startBtn.addEventListener('click', startRound);

  window.addEventListener('keydown', (e) => {
    if (root.hidden || e.repeat) return;
    if (e.code === 'Space' || e.key === ' ') {
      if (state === 'playing') {
        e.preventDefault();
        dropBox();
      }
    }
  });

  function open() {
    state = 'idle';
    floors = 0;
    perfectCombo = 0;
    cameraY = 0;
    targetCameraY = 0;
    slices = [];
    particles = [];
    popups = [];
    stack = [{ x: Math.round((GAME_W - BASE_BOX_W) / 2), w: BASE_BOX_W, pal: GIFT_PALETTES[0], flash: 0 }];
    mover = null;
    if (statusEl) statusEl.hidden = true;
    syncHud();
    modal.open();
    refreshLeaderboard();
    lastTs = 0;
    if (rafId === null) rafId = requestAnimationFrame(loop);
  }

  return {
    open,
    close: modal.close,
    dropBox,
    startRound,
    get isOpen() { return modal.isOpen; },
    get floors() { return floors; },
  };
}
