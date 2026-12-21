// Ice Rink Gift Catch 30-second minigame (`#minigame-modal`) with independent
// 60fps loop, touch/keyboard/button controls, Web Audio SFX, and Top 5 leaderboard.
import { createModal } from './modal.js';
import { fillCenteredText } from './canvas-text.js';
import { paintChibi } from '../art/characters.js';
import { PAL } from '../art/palette.js';

const GAME_W = 320;
const GAME_H = 380;
const ROUND_SECONDS = 30;
const MAX_HEARTS = 3;
const PLAYER_Y = 330;
const PLAYER_HALF = 18;
const KEY_SPEED = 240;

function makeSnow(count = 26) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * GAME_W,
    y: Math.random() * GAME_H,
    spd: 24 + Math.random() * 34,
    sz: Math.random() < 0.3 ? 3 : 2,
  }));
}

function drawGiftDrop(g, x, y) {
  const rx = Math.round(x - 10);
  const ry = Math.round(y - 10);
  g.fillStyle = PAL.outline;
  g.fillRect(rx - 1, ry - 1, 22, 22);
  g.fillStyle = PAL.red;
  g.fillRect(rx, ry, 20, 20);
  g.fillStyle = PAL.redHi;
  g.fillRect(rx, ry, 8, 20);
  g.fillStyle = PAL.gold;
  g.fillRect(rx + 8, ry, 4, 20);
  g.fillRect(rx, ry + 8, 20, 4);
  g.fillStyle = '#fff1b4';
  g.fillRect(rx + 5, ry - 4, 4, 4);
  g.fillRect(rx + 11, ry - 4, 4, 4);
}

function drawStarDrop(g, x, y, time) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  const pulse = 1 + Math.sin(time * 8) * 0.1;
  g.scale(pulse, pulse);
  g.fillStyle = 'rgba(255, 241, 180, 0.35)';
  g.beginPath();
  g.arc(0, 0, 14, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 12 : 5.2;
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
  g.fillStyle = '#fffdf2';
  g.fillRect(-2, -2, 4, 4);
  g.restore();
}

function drawSnowballDrop(g, x, y) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  g.beginPath();
  g.arc(rx, ry, 10, 0, Math.PI * 2);
  g.fillStyle = PAL.outline;
  g.fill();
  g.beginPath();
  g.arc(rx, ry, 8, 0, Math.PI * 2);
  g.fillStyle = '#e8f0ff';
  g.fill();
  g.fillStyle = '#9bb6e8';
  g.fillRect(rx - 4, ry + 2, 9, 4);
  g.fillStyle = '#ffffff';
  g.fillRect(rx - 4, ry - 5, 4, 4);
}

function drawSantaSleigh(g, x, y, dir, time) {
  g.save();
  g.translate(Math.round(x), Math.round(y + Math.sin(time * 5) * 2));
  g.scale(dir >= 0 ? 1 : -1, 1);
  // Sleigh runners
  g.fillStyle = '#ffd35a';
  g.fillRect(-26, 12, 48, 3);
  g.fillRect(20, 8, 5, 5);
  // Sleigh body
  g.fillStyle = PAL.outline;
  g.fillRect(-24, -4, 44, 15);
  g.fillStyle = '#c62839';
  g.fillRect(-22, -2, 40, 11);
  g.fillStyle = '#ffd35a';
  g.fillRect(-22, 6, 40, 2);
  // Santa body & hat
  g.fillStyle = '#d23f4c';
  g.fillRect(-8, -15, 16, 13);
  g.fillStyle = '#f4f0ff';
  g.fillRect(-7, -14, 14, 3);
  g.fillStyle = '#ffd8bd';
  g.fillRect(-5, -22, 10, 7);
  // Beard
  g.fillStyle = '#ffffff';
  g.fillRect(-6, -17, 12, 5);
  // Hat
  g.fillStyle = '#c62839';
  g.fillRect(-6, -28, 12, 6);
  g.fillRect(-10, -26, 5, 4);
  g.fillStyle = '#ffffff';
  g.fillRect(-7, -23, 14, 2);
  g.fillRect(-12, -25, 3, 3);
  // Gift sack behind
  g.fillStyle = '#8d4f38';
  g.fillRect(-21, -15, 12, 13);
  g.fillStyle = '#ffd35a';
  g.fillRect(-17, -16, 4, 2);
  g.restore();
}

export function createMinigameModal(root, scene, { community = null, audio = null, onGameOver = null } = {}) {
  if (!root) {
    return { open() {}, close() {}, get isOpen() { return false; } };
  }
  const canvas = root.querySelector('[data-mg-canvas]');
  const startBtn = root.querySelector('[data-mg-start]');
  const leftBtn = root.querySelector('[data-mg-left]');
  const rightBtn = root.querySelector('[data-mg-right]');
  const bestEl = root.querySelector('[data-mg-best]');
  const boardEl = root.querySelector('[data-mg-leaderboard]');
  const scoreHud = root.querySelector('[data-mg-score]');
  const timeHud = root.querySelector('[data-mg-time]');
  const heartsHud = root.querySelector('[data-mg-hearts]');
  const statusEl = root.querySelector('[data-mg-status]');

  const g = canvas ? canvas.getContext('2d') : null;
  if (canvas) {
    canvas.width = GAME_W;
    canvas.height = GAME_H;
  }

  let rafId = null;
  let lastTs = 0;
  let state = 'idle'; // 'idle' | 'playing' | 'over'
  let timeLeft = ROUND_SECONDS;
  let score = 0;
  let hearts = MAX_HEARTS;
  let invuln = 0;
  let clock = 0;
  let playerX = GAME_W / 2;
  let playerDir = 1;
  let santa = { x: GAME_W / 2, vx: 86 };
  let spawnTimer = 0.5;
  let drops = [];
  let popups = [];
  let snow = makeSnow(26);
  let playerSprite = null;
  let myBest = 0;
  let lastWasNewBest = false;

  const held = { left: false, right: false };
  let dragging = false;

  const stopGameLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    held.left = false;
    held.right = false;
    dragging = false;
  };

  const modal = createModal(root, { onClose: stopGameLoop });

  function syncHud() {
    if (scoreHud) scoreHud.textContent = String(score);
    if (timeHud) timeHud.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    if (heartsHud) {
      heartsHud.textContent = '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(Math.max(0, MAX_HEARTS - hearts));
    }
    if (bestEl) bestEl.textContent = `สถิติสูงสุดของฉัน: ${myBest} คะแนน`;
    if (startBtn) startBtn.textContent = state === 'idle' ? 'เริ่มเกม' : 'เล่นใหม่';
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
      pts.textContent = String(entry.bestScore || 0);
      li.append(rank, name, pts);
      boardEl.append(li);
    });
  }

  async function refreshLeaderboard() {
    if (!community || typeof community.fetchMinigameLeaderboard !== 'function') {
      renderLeaderboard([]);
      return;
    }
    try {
      const res = await community.fetchMinigameLeaderboard({ limit: 5 });
      if (res) {
        myBest = Math.max(myBest, Number(res.myBest) || 0);
        renderLeaderboard(res.leaderboard || []);
        syncHud();
      }
    } catch {
      renderLeaderboard([]);
    }
  }

  function spawnDrop() {
    const r = Math.random();
    let kind = 'gift';
    if (r < 0.17) kind = 'star';
    else if (r < 0.42) kind = 'snowball';
    const x = Math.max(24, Math.min(GAME_W - 24, santa.x + (Math.random() - 0.5) * 18));
    const speedBase = 112 + (ROUND_SECONDS - timeLeft) * 2.2;
    drops.push({
      kind,
      x,
      y: 66,
      vy: kind === 'star' ? speedBase * 1.12 : kind === 'snowball' ? speedBase * 1.05 : speedBase,
    });
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, age: 0, life: 0.7 });
  }

  async function finishRound() {
    state = 'over';
    lastWasNewBest = score > myBest;
    if (score > myBest) myBest = score;
    syncHud();
    if (statusEl) {
      statusEl.textContent = lastWasNewBest ? `สถิติใหม่! ${score} คะแนน 🎉` : `จบเกม! ได้ ${score} คะแนน`;
      statusEl.hidden = false;
    }
    if (audio && typeof audio.play === 'function') audio.play(lastWasNewBest ? 'decorate' : 'chime');
    if (community && typeof community.submitMinigameScore === 'function' && score > 0) {
      try {
        const saved = await community.submitMinigameScore(score);
        if (saved && saved.bestScore > myBest) myBest = saved.bestScore;
      } catch { /* silent fallback */ }
    }
    await refreshLeaderboard();
    if (onGameOver) onGameOver({ score, isNewBest: lastWasNewBest });
  }

  function startRound() {
    state = 'playing';
    timeLeft = ROUND_SECONDS;
    score = 0;
    hearts = MAX_HEARTS;
    invuln = 0;
    playerX = GAME_W / 2;
    santa = { x: GAME_W / 2, vx: 90 };
    spawnTimer = 0.35;
    drops = [];
    popups = [];
    lastWasNewBest = false;
    if (statusEl) statusEl.hidden = true;
    if (audio && typeof audio.play === 'function') audio.play('chime');
    syncHud();
  }

  function step(dt) {
    clock += dt;
    for (const f of snow) {
      f.y += f.spd * dt;
      f.x += Math.sin(clock * 1.2 + f.y * 0.04) * 10 * dt;
      if (f.y > GAME_H) { f.y = -3; f.x = Math.random() * GAME_W; }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.age += dt;
      p.y -= 34 * dt;
      if (p.age >= p.life) popups.splice(i, 1);
    }

    if (state !== 'playing') return;

    timeLeft -= dt;
    if (invuln > 0) invuln = Math.max(0, invuln - dt);

    const move = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    if (move !== 0) {
      playerX = Math.max(PLAYER_HALF, Math.min(GAME_W - PLAYER_HALF, playerX + move * KEY_SPEED * dt));
      playerDir = move;
    }

    // Santa sweeps across the top sky
    santa.x += santa.vx * dt;
    if (santa.x < 34) { santa.x = 34; santa.vx = Math.abs(santa.vx) * (0.94 + Math.random() * 0.14); }
    if (santa.x > GAME_W - 34) { santa.x = GAME_W - 34; santa.vx = -Math.abs(santa.vx) * (0.94 + Math.random() * 0.14); }
    if (Math.abs(santa.vx) < 76) santa.vx = Math.sign(santa.vx || 1) * 76;
    if (Math.abs(santa.vx) > 135) santa.vx = Math.sign(santa.vx) * 135;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnDrop();
      const progress = 1 - Math.max(0, timeLeft) / ROUND_SECONDS;
      spawnTimer = 0.62 - progress * 0.24 + Math.random() * 0.12;
    }

    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y += d.vy * dt;
      if (Math.abs(d.x - playerX) < 24 && Math.abs(d.y - (PLAYER_Y - 12)) < 26) {
        if (d.kind === 'gift') {
          score += 10;
          addPopup(d.x, PLAYER_Y - 34, '+10', '#ffe999');
          if (audio && typeof audio.play === 'function') audio.play('catch');
        } else if (d.kind === 'star') {
          score += 30;
          addPopup(d.x, PLAYER_Y - 38, '+30 ⭐', '#ffd35a');
          if (audio && typeof audio.play === 'function') audio.play('star');
        } else if (d.kind === 'snowball' && invuln <= 0) {
          hearts -= 1;
          invuln = 0.65;
          addPopup(d.x, PLAYER_Y - 34, '-1 ❤️', '#ff8aa0');
          if (audio && typeof audio.play === 'function') audio.play('hit');
        }
        drops.splice(i, 1);
        syncHud();
        if (hearts <= 0) {
          finishRound();
          return;
        }
        continue;
      }
      if (d.y > GAME_H + 20) drops.splice(i, 1);
    }

    if (timeLeft <= 0) {
      timeLeft = 0;
      finishRound();
    } else {
      syncHud();
    }
  }

  function render() {
    if (!g) return;
    // Night sky
    const sky = g.createLinearGradient(0, 0, 0, GAME_H);
    sky.addColorStop(0, '#090d2e');
    sky.addColorStop(0.68, '#192a6a');
    sky.addColorStop(0.72, '#99c4e8');
    sky.addColorStop(1, '#d8f0ff');
    g.fillStyle = sky;
    g.fillRect(0, 0, GAME_W, GAME_H);

    // Subtle ice rink lane lines & shine
    g.fillStyle = 'rgba(255, 255, 255, 0.35)';
    g.fillRect(0, 274, GAME_W, 4);
    g.strokeStyle = 'rgba(110, 165, 220, 0.45)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(GAME_W / 2, 336, 130, 28, 0, 0, Math.PI * 2);
    g.stroke();

    // Soft snow sparkles
    g.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (const f of snow) g.fillRect(Math.round(f.x), Math.round(f.y), f.sz, f.sz);

    // Santa flying overhead
    drawSantaSleigh(g, santa.x, 48, santa.vx, clock);

    // Falling items
    for (const d of drops) {
      if (d.kind === 'gift') drawGiftDrop(g, d.x, d.y);
      else if (d.kind === 'star') drawStarDrop(g, d.x, d.y, clock);
      else drawSnowballDrop(g, d.x, d.y);
    }

    // Player skater
    const blink = invuln > 0 && Math.floor(clock * 16) % 2 === 0;
    if (!blink) {
      g.fillStyle = 'rgba(40, 75, 130, 0.28)';
      g.beginPath();
      g.ellipse(playerX, PLAYER_Y + 20, 16, 5, 0, 0, Math.PI * 2);
      g.fill();
      if (playerSprite) {
        g.save();
        g.imageSmoothingEnabled = false;
        g.translate(Math.round(playerX), PLAYER_Y - 12);
        g.scale(playerDir >= 0 ? 1 : -1, 1);
        g.drawImage(playerSprite, -22, -32, 44, 66);
        g.restore();
      } else {
        g.fillStyle = '#2fa6b8';
        g.fillRect(playerX - 10, PLAYER_Y - 16, 20, 32);
      }
    }

    // Floating score popups (left-aligned + measured center for iOS Safari)
    g.textBaseline = 'middle';
    g.font = '800 16px system-ui, -apple-system, sans-serif';
    for (const p of popups) {
      const alpha = Math.max(0, 1 - p.age / p.life);
      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = '#241639';
      fillCenteredText(g, p.text, p.x + 1, p.y + 1, 120);
      g.fillStyle = p.color;
      fillCenteredText(g, p.text, p.x, p.y, 120);
      g.restore();
    }

    // Overlay for idle / game over
    if (state !== 'playing') {
      const boxX = 18;
      const boxW = GAME_W - 36;
      const maxTextW = boxW - 20;
      g.fillStyle = 'rgba(9, 13, 46, 0.64)';
      g.fillRect(boxX, 128, boxW, 124);
      g.strokeStyle = '#ffd35a';
      g.lineWidth = 3;
      g.strokeRect(boxX, 128, boxW, 124);
      g.textBaseline = 'middle';
      g.fillStyle = '#fff1b4';
      g.font = '800 20px system-ui, -apple-system, sans-serif';
      if (state === 'idle') {
        fillCenteredText(g, 'รับของขวัญบนลานสเก็ต!', GAME_W / 2, 166, maxTextW);
        g.font = '700 13px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#ffffff';
        fillCenteredText(g, '🎁 +10   ⭐ +30   ⚪ -1 ❤️', GAME_W / 2, 198, maxTextW);
        g.fillStyle = '#9ff5ff';
        fillCenteredText(g, 'ลากนิ้ว กดปุ่ม ◀ ▶ หรือใช้ลูกศร ← →', GAME_W / 2, 226, maxTextW);
      } else {
        fillCenteredText(g, `จบเกม! คะแนน: ${score}`, GAME_W / 2, 170, maxTextW);
        g.font = '700 15px system-ui, -apple-system, sans-serif';
        g.fillStyle = lastWasNewBest ? '#ffd35a' : '#e8f0ff';
        fillCenteredText(g, lastWasNewBest ? 'สถิติใหม่! 🎉' : `สถิติสูงสุดของฉัน: ${myBest}`, GAME_W / 2, 206, maxTextW);
        g.font = '600 13px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#9ff5ff';
        fillCenteredText(g, 'กด "เล่นใหม่" เพื่อท้าสถิติต่อ!', GAME_W / 2, 232, maxTextW);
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

  const setPlayerFromPointer = (e) => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const nextX = ((e.clientX - rect.left) / rect.width) * GAME_W;
    if (Math.abs(nextX - playerX) > 1.5) playerDir = nextX >= playerX ? 1 : -1;
    playerX = Math.max(PLAYER_HALF, Math.min(GAME_W - PLAYER_HALF, nextX));
  };

  if (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      setPlayerFromPointer(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      e.preventDefault();
      setPlayerFromPointer(e);
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  const bindHold = (btn, dir) => {
    if (!btn) return;
    const on = (e) => { e.preventDefault(); held[dir] = true; };
    const off = () => { held[dir] = false; };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off);
    btn.addEventListener('pointerleave', off);
  };
  bindHold(leftBtn, 'left');
  bindHold(rightBtn, 'right');

  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') held.left = true;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') held.right = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') held.left = false;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') held.right = false;
  });

  if (startBtn) startBtn.addEventListener('click', startRound);

  function open() {
    playerSprite = scene && scene.player ? paintChibi(scene.player.look) : null;
    state = 'idle';
    timeLeft = ROUND_SECONDS;
    score = 0;
    hearts = MAX_HEARTS;
    drops = [];
    popups = [];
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
    get isOpen() { return modal.isOpen; },
  };
}
