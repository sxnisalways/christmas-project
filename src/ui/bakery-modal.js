// Bakery Rush 20-second serving minigame (`#bakery-modal`).
// Uses fillCenteredText() from canvas-text.js for all Thai/emoji Canvas text
// to avoid iPad/iOS Safari textAlign='center' horizontal drift.
import { createModal } from './modal.js';
import { fillCenteredText } from './canvas-text.js';
import { PAL } from '../art/palette.js';

export const BAKERY_BEST_KEY = 'cw.v2.bakery_best';

const GAME_W = 320;
const GAME_H = 270;
const ROUND_SECONDS = 20;
const MAX_HEARTS = 3;
const INPUT_COOLDOWN_MS = 120;
const PENALTY_LOCK_MS = 600;

const MENU_ITEMS = [
  { id: 'cocoa', label: 'โกโก้ร้อน' },
  { id: 'gingerbread', label: 'คุกกี้ขิง' },
  { id: 'cupcake', label: 'คัพเค้ก' },
];
const MENU_IDS = MENU_ITEMS.map((m) => m.id);

function readLocalBest() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(BAKERY_BEST_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const val = Number(parsed && parsed.bestScore);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

function writeLocalBest(score) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(BAKERY_BEST_KEY, JSON.stringify({
      v: 2,
      bestScore: Math.max(0, Math.floor(Number(score) || 0)),
      updatedAt: new Date().toISOString(),
    }));
    return true;
  } catch {
    return false;
  }
}

function clearLocalBest() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.removeItem(BAKERY_BEST_KEY);
    return true;
  } catch {
    return false;
  }
}

// Crisp pixel-art menu icons drawn at (cx, cy) inside the customer order bubble.
function drawMenuIcon(g, kind, cx, cy, served = false) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  g.save();
  if (served) g.globalAlpha = 0.45;

  if (kind === 'cocoa') {
    // Steam wisps
    g.fillStyle = '#e8f4ff';
    g.fillRect(x - 4, y - 13, 2, 4);
    g.fillRect(x + 2, y - 14, 2, 5);
    // Mug handle
    g.fillStyle = PAL.outline;
    g.fillRect(x + 7, y - 5, 5, 8);
    g.fillStyle = '#d23f4c';
    g.fillRect(x + 7, y - 4, 4, 6);
    g.fillStyle = '#fff8e6';
    g.fillRect(x + 8, y - 2, 2, 3);
    // Mug body
    g.fillStyle = PAL.outline;
    g.fillRect(x - 9, y - 8, 17, 16);
    g.fillStyle = '#d23f4c';
    g.fillRect(x - 8, y - 7, 15, 14);
    g.fillStyle = '#f36a68';
    g.fillRect(x - 7, y - 6, 5, 12);
    // Hot cocoa top + marshmallows
    g.fillStyle = '#5c2f2b';
    g.fillRect(x - 7, y - 7, 13, 4);
    g.fillStyle = '#ffffff';
    g.fillRect(x - 5, y - 6, 3, 2);
    g.fillRect(x + 1, y - 6, 3, 2);
    // Gold stripe
    g.fillStyle = '#ffd35a';
    g.fillRect(x - 8, y + 1, 15, 2);
  } else if (kind === 'gingerbread') {
    // Outline
    g.fillStyle = PAL.outline;
    g.fillRect(x - 5, y - 12, 10, 9);
    g.fillRect(x - 10, y - 3, 20, 5);
    g.fillRect(x - 6, y + 1, 12, 9);
    // Cookie body
    g.fillStyle = '#c47a3e';
    g.fillRect(x - 4, y - 11, 8, 7);
    g.fillRect(x - 9, y - 2, 18, 3);
    g.fillRect(x - 5, y + 1, 10, 7);
    g.fillRect(x - 5, y + 6, 4, 4);
    g.fillRect(x + 1, y + 6, 4, 4);
    // Icing face & buttons
    g.fillStyle = '#ffffff';
    g.fillRect(x - 3, y - 9, 2, 2);
    g.fillRect(x + 1, y - 9, 2, 2);
    g.fillRect(x - 2, y - 6, 4, 1);
    g.fillStyle = '#d23f4c';
    g.fillRect(x - 1, y - 1, 2, 2);
    g.fillStyle = '#3fae5a';
    g.fillRect(x - 1, y + 2, 2, 2);
  } else {
    // Cupcake wrapper
    g.fillStyle = PAL.outline;
    g.fillRect(x - 8, y, 16, 10);
    g.fillStyle = '#e87a96';
    g.fillRect(x - 7, y + 1, 14, 8);
    g.fillStyle = '#c63d4f';
    g.fillRect(x - 4, y + 1, 2, 8);
    g.fillRect(x + 2, y + 1, 2, 8);
    // Frosting dome
    g.fillStyle = PAL.outline;
    g.fillRect(x - 10, y - 5, 20, 6);
    g.fillRect(x - 7, y - 9, 14, 5);
    g.fillStyle = '#fff5ec';
    g.fillRect(x - 9, y - 4, 18, 4);
    g.fillRect(x - 6, y - 8, 12, 5);
    // Sprinkles & cherry
    g.fillStyle = '#ffd35a';
    g.fillRect(x - 5, y - 4, 2, 2);
    g.fillStyle = '#8ef2ff';
    g.fillRect(x + 3, y - 5, 2, 2);
    g.fillStyle = '#d23f4c';
    g.fillRect(x - 2, y - 12, 4, 4);
    g.fillStyle = '#ffffff';
    g.fillRect(x - 1, y - 11, 1, 1);
  }

  g.restore();

  if (served) {
    // Crisp green check badge
    g.fillStyle = '#241639';
    g.fillRect(x - 6, y - 6, 13, 13);
    g.fillStyle = '#4ad66d';
    g.fillRect(x - 5, y - 5, 11, 11);
    g.fillStyle = '#ffffff';
    g.fillRect(x - 3, y, 2, 2);
    g.fillRect(x - 1, y + 2, 2, 2);
    g.fillRect(x + 1, y, 2, 2);
    g.fillRect(x + 3, y - 2, 2, 2);
  }
}

function drawBakeryBackdrop(g, clock) {
  // Warm cream & timber interior wall
  g.fillStyle = '#4e2b27';
  g.fillRect(0, 0, GAME_W, GAME_H);
  g.fillStyle = '#6b3c32';
  g.fillRect(0, 0, GAME_W, 178);
  // Subtle wood planks
  g.fillStyle = 'rgba(36, 22, 57, 0.2)';
  for (let y = 18; y < 178; y += 22) g.fillRect(0, y, GAME_W, 2);

  // Pine garland with twinkling fairy lights across top
  g.fillStyle = '#1f6f4a';
  g.fillRect(0, 0, GAME_W, 14);
  g.fillStyle = '#2f8f5c';
  for (let x = 0; x < GAME_W; x += 24) {
    g.fillRect(x + 2, 12, 18, 6);
    g.fillRect(x + 6, 16, 10, 4);
  }
  const bulbColors = ['#ffd35a', '#ff6470', '#8ef2ff', '#fff1b4'];
  for (let i = 0; i < 12; i++) {
    const bx = 14 + i * 26;
    const by = 14 + (i % 2) * 3;
    const bright = Math.sin(clock * 4 + i * 1.1) > -0.2;
    g.fillStyle = bright ? bulbColors[i % bulbColors.length] : '#5a4678';
    g.fillRect(bx, by, 4, 4);
  }

  // Left: Warm stone bread oven with flickering fire
  g.fillStyle = PAL.outline;
  g.fillRect(14, 54, 78, 118);
  g.fillStyle = '#8b6a64';
  g.fillRect(17, 57, 72, 112);
  g.fillStyle = '#a8847c';
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      g.fillRect(21 + col * 22 + (row % 2) * 4, 62 + row * 12, 16, 8);
    }
  }
  // Oven hearth opening
  g.fillStyle = '#241639';
  g.fillRect(28, 114, 50, 44);
  const flicker = Math.sin(clock * 12) * 0.5 + 0.5;
  g.fillStyle = '#e8682c';
  g.fillRect(32, 124, 42, 30);
  g.fillStyle = '#ffd35a';
  g.fillRect(38, 132 - Math.round(flicker * 4), 30, 22 + Math.round(flicker * 4));
  g.fillStyle = '#fff8d6';
  g.fillRect(46, 140 - Math.round(flicker * 3), 14, 14 + Math.round(flicker * 3));

  // Right: Bakery shelves with bread loaves & cakes
  g.fillStyle = PAL.outline;
  g.fillRect(228, 52, 78, 116);
  g.fillStyle = '#3d2224';
  g.fillRect(231, 55, 72, 110);
  for (const sy of [88, 126, 160]) {
    g.fillStyle = '#b9714a';
    g.fillRect(231, sy, 72, 5);
  }
  // Bread loaves on top shelf
  for (const lx of [238, 260, 282]) {
    g.fillStyle = '#d9923f';
    g.fillRect(lx, 76, 16, 12);
    g.fillStyle = '#ffd35a';
    g.fillRect(lx + 2, 77, 10, 4);
  }
  // Cakes on middle shelf
  g.fillStyle = '#fff5ec';
  g.fillRect(240, 110, 22, 16);
  g.fillStyle = '#d23f4c';
  g.fillRect(240, 114, 22, 3);
  g.fillRect(249, 106, 4, 4);
  g.fillStyle = '#8a5a3c';
  g.fillRect(272, 112, 22, 14);
  g.fillStyle = '#ffd35a';
  g.fillRect(274, 112, 18, 3);

  // Warm glow over counter
  const warmGlow = g.createRadialGradient(GAME_W / 2, 136, 10, GAME_W / 2, 136, 135);
  warmGlow.addColorStop(0, 'rgba(255, 225, 140, 0.22)');
  warmGlow.addColorStop(1, 'rgba(255, 225, 140, 0)');
  g.fillStyle = warmGlow;
  g.fillRect(0, 30, GAME_W, 180);
}

function drawCounter(g) {
  // Foreground wooden bakery counter
  g.fillStyle = PAL.outline;
  g.fillRect(0, 180, GAME_W, 90);
  g.fillStyle = '#d49a6a';
  g.fillRect(0, 183, GAME_W, 12);
  g.fillStyle = '#f2c794';
  g.fillRect(0, 184, GAME_W, 4);
  g.fillStyle = '#8d4f38';
  g.fillRect(0, 195, GAME_W, 75);
  g.fillStyle = '#6e3a2b';
  for (let x = 18; x < GAME_W; x += 36) {
    g.fillRect(x, 200, 4, 64);
  }
  // Red-white festive table runner trim
  for (let x = 0; x < GAME_W; x += 16) {
    g.fillStyle = (x / 16) % 2 === 0 ? '#d23f4c' : '#fff8e6';
    g.fillRect(x, 195, 16, 6);
  }
}

export function createBakeryModal(root, scene, { community = null, audio = null, onGameOver = null } = {}) {
  if (!root) {
    return { open() {}, close() {}, get isOpen() { return false; } };
  }
  const canvas = root.querySelector('[data-bk-canvas]');
  const scoreHud = root.querySelector('[data-bk-score]');
  const timeHud = root.querySelector('[data-bk-time]');
  const comboHud = root.querySelector('[data-bk-combo]');
  const heartsHud = root.querySelector('[data-bk-hearts]');
  const bestEl = root.querySelector('[data-bk-best]');
  const boardEl = root.querySelector('[data-bk-leaderboard]');
  const statusEl = root.querySelector('[data-bk-status]');
  const startBtn = root.querySelector('[data-bk-start]');
  const serveBtns = Array.from(root.querySelectorAll('[data-bk-serve]'));

  const g = canvas ? canvas.getContext('2d') : null;
  if (canvas) {
    canvas.width = GAME_W;
    canvas.height = GAME_H;
  }

  let rafId = null;
  let lastTs = 0;
  let clock = 0;
  let state = 'idle'; // 'idle' | 'playing' | 'over'
  let timeLeft = ROUND_SECONDS;
  let hearts = MAX_HEARTS;
  let score = 0;
  let combo = 0;
  let lockUntil = 0;
  let lastInputAt = 0;
  let lockedUi = false;
  let myBest = readLocalBest();
  let lastWasNewBest = false;
  let shakeTimer = 0;
  let customerIdx = 0;
  let customerEnter = 0;
  let order = []; // [{ id, served }]
  let popups = []; // { x, y, text, color, age, life }
  let particles = []; // { x, y, vx, vy, color, age, life }

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const modal = createModal(root, { onClose: stopLoop });

  function getVillagerSprites() {
    const list = scene && scene.actors && Array.isArray(scene.actors.list) ? scene.actors.list : [];
    const sprites = list.map((a) => a && a.frames && a.frames.stand).filter(Boolean);
    if (!sprites.length && scene && scene.player && scene.player.frames && scene.player.frames.stand) {
      sprites.push(scene.player.frames.stand);
    }
    return sprites;
  }

  function nextCustomer() {
    const sprites = getVillagerSprites();
    if (sprites.length > 1) {
      let next = Math.floor(Math.random() * sprites.length);
      if (next === customerIdx) next = (next + 1) % sprites.length;
      customerIdx = next;
    } else {
      customerIdx = 0;
    }
    customerEnter = 1;
    // Order size scales smoothly with combo: 1-2 -> 2 -> 2-3
    const count = combo >= 5
      ? (Math.random() < 0.65 ? 3 : 2)
      : combo >= 2
        ? 2
        : (Math.random() < 0.55 ? 2 : 1);
    order = Array.from({ length: count }, () => ({
      id: MENU_IDS[Math.floor(Math.random() * MENU_IDS.length)],
      served: false,
    }));
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, age: 0, life: 0.78 });
  }

  function spawnCelebration(cx, cy) {
    const cols = ['#ff6b8b', '#ffd35a', '#fff1b4', '#8ef2ff'];
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
      const spd = 34 + Math.random() * 44;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 26,
        color: cols[i % cols.length],
        age: 0,
        life: 0.55 + Math.random() * 0.25,
      });
    }
  }

  function syncHud() {
    if (scoreHud) scoreHud.textContent = String(score);
    if (timeHud) timeHud.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    if (comboHud) {
      comboHud.textContent = `x${Math.max(1, combo)}`;
      comboHud.classList.toggle('hot', combo >= 2);
    }
    if (heartsHud) {
      heartsHud.textContent = '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(Math.max(0, MAX_HEARTS - hearts));
    }
    if (bestEl) bestEl.textContent = `สถิติสูงสุดของฉัน: ${myBest} คะแนน`;
    if (startBtn) startBtn.textContent = state === 'idle' ? 'เริ่มเกม' : 'เล่นใหม่';
    const isLocked = performance.now() < lockUntil;
    lockedUi = isLocked;
    for (const btn of serveBtns) btn.disabled = state !== 'playing' || isLocked;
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
    if (!community || typeof community.fetchBakeryLeaderboard !== 'function') {
      renderLeaderboard(myBest > 0 ? [{ playerName: 'ฉัน', bestScore: myBest, isSelf: true }] : []);
      return;
    }
    try {
      const res = await community.fetchBakeryLeaderboard({ limit: 5 });
      if (res) {
        if (res.source === 'supabase' && res.remoteChecked) {
          myBest = res.hasRemoteRow ? Math.max(0, Number(res.remoteBest) || 0) : 0;
          if (myBest > 0) writeLocalBest(myBest);
          else clearLocalBest();
        } else {
          myBest = Math.max(myBest, Number(res.myBest) || 0);
        }
        renderLeaderboard(res.leaderboard || []);
        syncHud();
      }
    } catch {
      renderLeaderboard(myBest > 0 ? [{ playerName: 'ฉัน', bestScore: myBest, isSelf: true }] : []);
    }
  }

  async function finishRound() {
    state = 'over';
    lastWasNewBest = score > myBest;
    if (score > myBest) {
      myBest = score;
      if (!community || typeof community.submitBakeryScore !== 'function') {
        writeLocalBest(myBest);
      }
    }
    const updateStatusText = () => {
      if (!statusEl) return;
      if (lastWasNewBest) {
        statusEl.textContent = `สถิติใหม่! ${score} คะแนน 🎉`;
      } else if (hearts <= 0) {
        statusEl.textContent = `หัวใจหมด! ได้ ${score} คะแนน`;
      } else {
        statusEl.textContent = `หมดเวลา! ได้ ${score} คะแนน`;
      }
      statusEl.hidden = false;
    };
    updateStatusText();
    if (audio && typeof audio.play === 'function') audio.play(lastWasNewBest ? 'decorate' : 'chime');
    syncHud();
    if (community && typeof community.submitBakeryScore === 'function' && score > 0) {
      let shouldSubmit = true;
      let knownRemoteBest = myBest;
      let remoteAuthoritative = false;
      if (typeof community.fetchBakeryLeaderboard === 'function') {
        try {
          const current = await community.fetchBakeryLeaderboard({ limit: 5 });
          if (current && current.source === 'supabase' && current.remoteChecked) {
            remoteAuthoritative = true;
            knownRemoteBest = Math.max(0, Number(current.remoteBest) || 0);
            shouldSubmit = !current.hasRemoteRow || score > knownRemoteBest;
          } else if (current && current.source === 'mock') {
            remoteAuthoritative = true;
            knownRemoteBest = Math.max(0, Number(current.remoteBest) || 0);
            shouldSubmit = !current.hasRemoteRow || score > knownRemoteBest;
          }
        } catch { /* fall through to submitBakeryScore */ }
      }
      if (shouldSubmit) {
        try {
          const saved = await community.submitBakeryScore(score);
          if (saved && saved.source === 'supabase') {
            if (saved.uploaded) {
              myBest = Math.max(score, Number(saved.bestScore) || 0);
              if (state === 'over') lastWasNewBest = true;
            } else {
              myBest = Math.max(0, Number(saved.bestScore) || 0);
              if (state === 'over') lastWasNewBest = false;
            }
          } else if (saved && saved.source === 'mock') {
            if (saved.uploaded) {
              myBest = Math.max(score, Number(saved.bestScore) || 0);
              if (state === 'over') lastWasNewBest = true;
            } else {
              myBest = Math.max(myBest, Number(saved.bestScore) || 0);
            }
          } else if (saved && Number(saved.bestScore) > myBest) {
            myBest = Number(saved.bestScore);
          }
        } catch {
          writeLocalBest(myBest);
        }
      } else if (remoteAuthoritative) {
        myBest = knownRemoteBest;
        if (state === 'over') lastWasNewBest = false;
      }
      if (state === 'over') updateStatusText();
      await refreshLeaderboard();
    } else {
      await refreshLeaderboard();
    }
    if (onGameOver) onGameOver({ score, isNewBest: lastWasNewBest });
  }

  function startRound() {
    state = 'playing';
    timeLeft = ROUND_SECONDS;
    hearts = MAX_HEARTS;
    score = 0;
    combo = 0;
    lockUntil = 0;
    lastInputAt = 0;
    lockedUi = false;
    shakeTimer = 0;
    lastWasNewBest = false;
    popups = [];
    particles = [];
    if (statusEl) statusEl.hidden = true;
    nextCustomer();
    if (audio && typeof audio.play === 'function') audio.play('chime');
    syncHud();
  }

  function handleServe(menuId) {
    if (state !== 'playing') return;
    const now = performance.now();
    if (now < lockUntil || (now - lastInputAt) < INPUT_COOLDOWN_MS) return;
    lastInputAt = now;

    const nextIdx = order.findIndex((item) => !item.served);
    if (nextIdx < 0) return;
    const target = order[nextIdx];
    if (target.id !== menuId) {
      // Strict sequence: wrong item deducts 1 heart, resets combo, shakes, and locks buttons for 600ms
      hearts = Math.max(0, hearts - 1);
      combo = 0;
      shakeTimer = 0.28;
      lockUntil = now + PENALTY_LOCK_MS;
      lockedUi = true;
      addPopup(GAME_W / 2, 162, 'ผิดออเดอร์!', '#ff8aa0');
      if (audio && typeof audio.play === 'function') audio.play('hit');
      if (hearts <= 0) {
        finishRound();
      } else {
        syncHud();
      }
      return;
    }
    target.served = true;
    const allServed = order.every((item) => item.served);
    if (allServed) {
      combo += 1;
      const bonus = combo >= 2 ? (combo - 1) * 5 : 0;
      const gained = 20 + bonus;
      score += gained;
      addPopup(GAME_W / 2, 114, combo >= 2 ? `+${gained} ❤️ x${combo}` : `+${gained} ❤️`, '#ffd35a');
      spawnCelebration(GAME_W / 2, 126);
      if (audio && typeof audio.play === 'function') audio.play(combo >= 3 ? 'star' : 'catch');
      nextCustomer();
    } else {
      if (audio && typeof audio.play === 'function') audio.play('catch');
    }
    syncHud();
  }

  function step(dt) {
    clock += dt;
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (customerEnter > 0) customerEnter = Math.max(0, customerEnter - dt * 5);
    if (lockedUi && performance.now() >= lockUntil) {
      syncHud();
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.age += dt;
      p.y -= 32 * dt;
      if (p.age >= p.life) popups.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 90 * dt;
      if (pt.age >= pt.life) particles.splice(i, 1);
    }

    if (state !== 'playing') return;
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      finishRound();
    } else {
      syncHud();
    }
  }

  function render() {
    if (!g) return;
    g.save();
    if (shakeTimer > 0) {
      const ox = Math.round(Math.sin(clock * 60) * 5 * (shakeTimer / 0.28));
      g.translate(ox, 0);
    }

    drawBakeryBackdrop(g, clock);

    // Villager customer standing at counter
    const sprites = getVillagerSprites();
    const sprite = sprites[customerIdx % Math.max(1, sprites.length)] || null;
    if (sprite) {
      g.save();
      g.imageSmoothingEnabled = false;
      const slideX = Math.round(customerEnter * 38);
      const bobY = Math.round(Math.sin(clock * 4) * 1.5);
      const sw = 66;
      const sh = 99;
      g.drawImage(sprite, Math.round(GAME_W / 2 - sw / 2) + slideX, 94 + bobY, sw, sh);
      g.restore();
    }

    drawCounter(g);

    // Order speech bubble above customer during active play
    if (state === 'playing' && order.length) {
      const slotW = 40;
      const bubW = Math.max(82, order.length * slotW + 24);
      const bubH = 44;
      const bubX = Math.round(GAME_W / 2 - bubW / 2);
      const bubY = 30;
      g.fillStyle = PAL.outline;
      g.fillRect(bubX - 3, bubY - 3, bubW + 6, bubH + 6);
      g.fillStyle = '#fff8e6';
      g.fillRect(bubX, bubY, bubW, bubH);
      // Bubble tail
      g.fillStyle = PAL.outline;
      g.fillRect(GAME_W / 2 - 5, bubY + bubH + 3, 10, 6);
      g.fillStyle = '#fff8e6';
      g.fillRect(GAME_W / 2 - 3, bubY + bubH, 6, 6);

      const startX = GAME_W / 2 - ((order.length - 1) * slotW) / 2;
      const nextIdx = order.findIndex((item) => !item.served);
      order.forEach((item, idx) => {
        const ix = Math.round(startX + idx * slotW);
        if (idx === nextIdx) {
          // Golden frame highlighting the exact next required item (left-to-right strict sequence)
          const pulse = Math.sin(clock * 10) > 0 ? '#ffd35a' : '#ffae2b';
          g.fillStyle = 'rgba(255, 224, 110, 0.28)';
          g.fillRect(ix - 17, bubY + 4, 34, 36);
          g.strokeStyle = pulse;
          g.lineWidth = 2.5;
          g.strokeRect(ix - 17, bubY + 4, 34, 36);
          // Small downward golden pointer arrow above the bubble slot
          const ay = bubY - 8 + Math.round(Math.sin(clock * 10) * 1.5);
          g.fillStyle = PAL.outline;
          g.fillRect(ix - 5, ay - 2, 10, 4);
          g.fillRect(ix - 3, ay + 2, 6, 3);
          g.fillRect(ix - 1, ay + 5, 2, 2);
          g.fillStyle = '#ffd35a';
          g.fillRect(ix - 4, ay - 1, 8, 2);
          g.fillRect(ix - 2, ay + 1, 4, 2);
          g.fillRect(ix - 1, ay + 3, 2, 2);
        }
        drawMenuIcon(g, item.id, ix, bubY + 23, item.served);
      });
    }

    // Celebration particles
    for (const pt of particles) {
      const a = Math.max(0, 1 - pt.age / pt.life);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = pt.color;
      g.fillRect(Math.round(pt.x) - 2, Math.round(pt.y) - 2, 4, 4);
      g.restore();
    }

    // Floating score popups (Safari-safe fillCenteredText)
    g.textBaseline = 'middle';
    g.font = '800 17px system-ui, -apple-system, sans-serif';
    for (const p of popups) {
      const a = Math.max(0, 1 - p.age / p.life);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = '#241639';
      fillCenteredText(g, p.text, p.x + 1, p.y + 1, 200);
      g.fillStyle = p.color;
      fillCenteredText(g, p.text, p.x, p.y, 200);
      g.restore();
    }

    // Idle / Game Over overlay (Safari-safe fillCenteredText)
    if (state !== 'playing') {
      const boxX = 18;
      const boxW = GAME_W - 36;
      const maxTextW = boxW - 20;
      g.fillStyle = 'rgba(20, 14, 48, 0.78)';
      g.fillRect(boxX, 74, boxW, 124);
      g.strokeStyle = '#ffd35a';
      g.lineWidth = 3;
      g.strokeRect(boxX, 74, boxW, 124);
      g.textBaseline = 'middle';
      if (state === 'idle') {
        g.font = '800 19px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#fff1b4';
        fillCenteredText(g, 'เสิร์ฟขนม Bakery 20 วิ!', GAME_W / 2, 110, maxTextW);
        g.font = '700 13px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#ffffff';
        fillCenteredText(g, '☕ โกโก้ร้อน  ·  🍪 คุกกี้ขิง  ·  🧁 คัพเค้ก', GAME_W / 2, 142, maxTextW);
        g.fillStyle = '#9ff5ff';
        fillCenteredText(g, 'เสิร์ฟตามลำดับซ้าย → ขวา · มีหัวใจ 3 ดวง', GAME_W / 2, 170, maxTextW);
      } else {
        g.font = '800 20px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#fff1b4';
        fillCenteredText(g, hearts <= 0 ? `หัวใจหมด! คะแนน: ${score}` : `หมดเวลา! คะแนน: ${score}`, GAME_W / 2, 112, maxTextW);
        g.font = '700 15px system-ui, -apple-system, sans-serif';
        g.fillStyle = lastWasNewBest ? '#ffd35a' : '#e8f0ff';
        fillCenteredText(g, lastWasNewBest ? 'สถิติใหม่! 🎉' : `สถิติสูงสุดของฉัน: ${myBest}`, GAME_W / 2, 146, maxTextW);
        g.font = '600 13px system-ui, -apple-system, sans-serif';
        g.fillStyle = '#9ff5ff';
        fillCenteredText(g, 'กด "เล่นใหม่" เพื่อทำคอมโบให้สูงขึ้น!', GAME_W / 2, 174, maxTextW);
      }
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

  for (const btn of serveBtns) {
    btn.addEventListener('click', () => handleServe(btn.dataset.bkServe));
  }
  if (startBtn) startBtn.addEventListener('click', startRound);

  window.addEventListener('keydown', (e) => {
    if (root.hidden || state !== 'playing') return;
    if (e.key === '1') { e.preventDefault(); handleServe('cocoa'); }
    else if (e.key === '2') { e.preventDefault(); handleServe('gingerbread'); }
    else if (e.key === '3') { e.preventDefault(); handleServe('cupcake'); }
  });

  function open() {
    myBest = readLocalBest();
    state = 'idle';
    timeLeft = ROUND_SECONDS;
    hearts = MAX_HEARTS;
    score = 0;
    combo = 0;
    lockUntil = 0;
    lastInputAt = 0;
    lockedUi = false;
    order = [];
    popups = [];
    particles = [];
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
