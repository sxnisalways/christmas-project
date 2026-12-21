// Special Event visual overlays on the `fx` layer (Phase 3 Steps 3–4 + v0.15.4):
// - Aurora: atmospheric reflection over the village
// - Meteor Shower: crisp pixel shooting stars (max 2 at once)
// - Santa Arrives: flying sleigh & reindeer with gold sparkle trail + villager reactions
// - Snowstorm: soft wind streaks + chilly atmosphere (without hiding characters)
// - Fireworks: crisp pixel bursts in gold/red/green/blue above the mountains
//   (scheduled in events.js queue, plus lightweight triggerCelebrationFireworks)
import { CONFIG } from '../config.js';
import { makeSleighFrames } from '../art/sleigh.js';

const MAX_METEORS = 2;
const MAX_TRAIL = 18;
const MAX_FIREWORKS = 3;
const MAX_CELEBRATION_QUEUE = 6;
const FIREWORK_PALETTES = [
  ['#fff6c2', '#ffd35a', '#ff9f2e'], // gold
  ['#ffd0d8', '#ff6470', '#e0314a'], // red
  ['#d4ffd8', '#62f57e', '#28c76f'], // green
  ['#d8f4ff', '#70c8ff', '#3898ff'], // blue
];

function buildFireworkParticles(count, palette) {
  const particles = [];
  const ringCount = Math.max(12, Math.round(count * 0.78));
  for (let i = 0; i < count; i++) {
    const isRing = i < ringCount;
    const baseAngle = isRing
      ? (Math.PI * 2 * i) / ringCount
      : Math.random() * Math.PI * 2;
    const angle = baseAngle + (Math.random() - 0.5) * (isRing ? 0.24 : 0.6);
    const speed = isRing
      ? 34 + Math.random() * 20
      : 12 + Math.random() * 18;
    particles.push({
      dx: 0,
      dy: 0,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: i % 4 === 0 ? 2 : 1,
      twinkle: Math.random() * 6.28,
      palette,
    });
  }
  return particles;
}

export function createEventsFx(calm, { onBurst = null } = {}) {
  const sleighFrames = makeSleighFrames();
  const meteors = [];
  const trail = [];
  const fireworks = [];
  const celebrationQueue = [];
  let meteorCooldown = 0.6;
  let fireworkCooldown = 0.5;
  let trailClock = 0;
  let clock = 0;
  let lite = false;
  let lastPaletteIdx = -1;

  function pickPalette() {
    let idx = Math.floor(Math.random() * FIREWORK_PALETTES.length);
    if (idx === lastPaletteIdx) idx = (idx + 1) % FIREWORK_PALETTES.length;
    lastPaletteIdx = idx;
    return FIREWORK_PALETTES[idx];
  }

  function spawnFirework({ x = null, y = null, celebration = false } = {}) {
    const palette = pickPalette();
    const count = lite ? 20 : (26 + Math.floor(Math.random() * 9)); // 26–34 particles (<=35)
    fireworks.push({
      x: x !== null ? x : 0.16 + Math.random() * 0.68,
      y: y !== null ? y : 0.18 + Math.random() * 0.34,
      palette,
      celebration,
      phase: 'rise', // 'rise' | 'burst'
      age: 0,
      riseLife: 0.44 + Math.random() * 0.18,
      burstLife: 1.25 + Math.random() * 0.35,
      particles: buildFireworkParticles(count, palette),
    });
  }

  function triggerCelebrationFireworks({ count = 3 } = {}) {
    const n = Math.max(2, Math.min(3, Math.round(count)));
    if (calm) {
      if (onBurst) onBurst({ celebration: true });
      return;
    }
    const slots = n === 2 ? [0.34, 0.66] : [0.24, 0.5, 0.76];
    for (let i = 0; i < n; i++) {
      if (celebrationQueue.length >= MAX_CELEBRATION_QUEUE) break;
      const jitterX = (Math.random() - 0.5) * 0.08;
      celebrationQueue.push({
        delay: i * 0.48 + (i === 0 ? 0.02 : Math.random() * 0.12),
        x: Math.max(0.14, Math.min(0.86, slots[i] + jitterX)),
        y: 0.2 + Math.random() * 0.24,
      });
    }
  }

  function spawnMeteor() {
    meteors.push({
      x: 0.18 + Math.random() * 0.72,
      y: 0.06 + Math.random() * 0.34,
      vx: -(125 + Math.random() * 55),
      vy: 48 + Math.random() * 28,
      age: 0,
      life: 0.85 + Math.random() * 0.35,
      gold: Math.random() < 0.35,
    });
  }

  function sleighPos(progress, w, horizon) {
    const startX = -120;
    const endX = w + 120;
    const x = startX + (endX - startX) * progress;
    const baseY = Math.max(22, Math.min(horizon - 42, 130));
    const arc = Math.sin(progress * Math.PI) * 28;
    const bob = calm ? 0 : Math.sin(progress * Math.PI * 10) * 3;
    return { x, y: baseY - arc + bob };
  }

  function drawStaticBurst(ctx, bx, by, radius, palette, alpha, horizon) {
    const rays = 12;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < rays; i++) {
      const a = (Math.PI * 2 * i) / rays;
      const px = Math.round(bx + Math.cos(a) * radius);
      const py = Math.round(by + Math.sin(a) * radius);
      if (py > horizon - 6) continue;
      ctx.fillStyle = palette[1];
      ctx.fillRect(px, py, 2, 2);
      const mx = Math.round(bx + Math.cos(a) * (radius * 0.55));
      const my = Math.round(by + Math.sin(a) * (radius * 0.55));
      if (my <= horizon - 6) {
        ctx.fillStyle = palette[0];
        ctx.fillRect(mx, my, 1, 1);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 1, by - 1, 2, 2);
    ctx.globalAlpha = 1;
  }

  return {
    reduce() { lite = true; },
    triggerCelebrationFireworks,
    get activeFireworks() { return fireworks.length + celebrationQueue.length; },
    update(dt, eventState) {
      clock += dt;
      const isMeteor = eventState && eventState.id === 'meteor' && eventState.strength > 0.2;
      if (isMeteor && !calm) {
        meteorCooldown -= dt;
        if (meteorCooldown <= 0 && meteors.length < (lite ? 1 : MAX_METEORS)) {
          spawnMeteor();
          meteorCooldown = 2.2 + Math.random() * 2.0;
        }
      } else if (!isMeteor) {
        meteorCooldown = 0.6;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        meteors[i].age += dt;
        if (meteors[i].age >= meteors[i].life) meteors.splice(i, 1);
      }

      // Scheduled fireworks sky event
      const isFireworks = eventState && eventState.id === 'fireworks' && eventState.strength > 0.15;
      if (isFireworks && !calm) {
        fireworkCooldown -= dt;
        if (fireworkCooldown <= 0 && fireworks.length < (lite ? 2 : MAX_FIREWORKS)) {
          spawnFirework({ celebration: false });
          fireworkCooldown = 1.7 + Math.random() * 1.1;
        }
      } else if (!isFireworks) {
        fireworkCooldown = 0.5;
      }

      // Queued celebration fireworks (2–3 light shots without overriding sky events)
      for (let i = celebrationQueue.length - 1; i >= 0; i--) {
        celebrationQueue[i].delay -= dt;
        if (celebrationQueue[i].delay <= 0) {
          const item = celebrationQueue.splice(i, 1)[0];
          spawnFirework({ x: item.x, y: item.y, celebration: true });
        }
      }

      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        fw.age += dt;
        if (fw.phase === 'rise') {
          if (fw.age >= fw.riseLife) {
            fw.phase = 'burst';
            fw.age = 0;
            if (fw.celebration && onBurst) onBurst(fw);
          }
        } else {
          const drag = Math.max(0.5, 1 - 1.35 * dt);
          for (const p of fw.particles) {
            p.dx += p.vx * dt;
            p.dy += p.vy * dt;
            p.vx *= drag;
            p.vy = p.vy * drag + 24 * dt;
          }
          if (fw.age >= fw.burstLife) fireworks.splice(i, 1);
        }
      }

      // Gold stardust trail behind Santa's sleigh
      const isSanta = eventState && eventState.id === 'santa';
      if (isSanta && !calm) {
        trailClock += dt;
        const maxTrail = lite ? 8 : MAX_TRAIL;
        if (trailClock >= (lite ? 0.16 : 0.09) && trail.length < maxTrail) {
          trailClock = 0;
          trail.push({
            progress: eventState.progress,
            dy: (Math.random() - 0.5) * 10,
            age: 0,
            life: 0.75 + Math.random() * 0.35,
          });
        }
      }
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        if (trail[i].age >= trail[i].life) trail.splice(i, 1);
      }
    },

    draw(ctx, left, top, w, h, eventState, { scene = null, clean = false } = {}) {
      if (!eventState) return;
      const horizon = CONFIG.horizon - top;

      // Aurora: soft green-violet atmospheric reflection over the village
      if (eventState.id === 'aurora' && eventState.strength > 0.01) {
        const alpha = (calm ? 0.06 : 0.11) * eventState.strength;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `rgba(98, 245, 160, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(116, 150, 255, ${(alpha * 0.7).toFixed(3)})`);
        grad.addColorStop(1, `rgba(160, 110, 240, ${(alpha * 0.28).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Snowstorm: crisp cold atmosphere + diagonal wind streaks (never hiding characters)
      if (eventState.id === 'snowstorm' && eventState.strength > 0.01) {
        ctx.fillStyle = `rgba(170, 206, 255, ${(0.11 * eventState.strength).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        if (!calm) {
          ctx.fillStyle = '#eef6ff';
          ctx.globalAlpha = 0.24 * eventState.strength;
          const streakCount = lite ? 6 : 14;
          for (let i = 0; i < streakCount; i++) {
            const sx = Math.round(((clock * (200 + i * 17) + i * 113) % (w + 180)) - 90);
            const sy = Math.round(((i * 67 + clock * 48) % (h + 40)) - 20);
            const len = 30 + (i % 3) * 14;
            ctx.fillRect(sx, sy, len, 1);
            ctx.fillRect(sx + 10, sy + 2, Math.round(len * 0.65), 1);
          }
          ctx.globalAlpha = 1;
        }
      }

      // Meteor Shower: crisp pixel shooting stars above the horizon
      if (horizon > 20 && meteors.length > 0) {
        const skySpan = Math.min(h, Math.max(40, horizon - 12));
        for (const m of meteors) {
          const t = m.age / m.life;
          const alpha = Math.sin(t * Math.PI);
          const hx = Math.round(m.x * w + m.vx * m.age);
          const hy = Math.round(m.y * skySpan + m.vy * m.age);
          if (hy > horizon - 8) continue;

          const tailSteps = 10;
          for (let s = tailSteps; s >= 1; s--) {
            const frac = s / tailSteps;
            const tx = Math.round(hx - m.vx * 0.016 * s);
            const ty = Math.round(hy - m.vy * 0.016 * s);
            ctx.globalAlpha = alpha * (1 - frac) * 0.75;
            ctx.fillStyle = m.gold ? '#ffd9a0' : '#9ff5ff';
            ctx.fillRect(tx, ty, s < 4 ? 2 : 1, s < 4 ? 2 : 1);
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(hx - 1, hy - 1, 2, 2);
          ctx.fillRect(hx - 3, hy, 6, 1);
          ctx.fillRect(hx, hy - 3, 1, 6);
        }
        ctx.globalAlpha = 1;
      }

      if (calm && eventState.id === 'meteor' && eventState.strength > 0.2 && horizon > 40) {
        const hx = Math.round(w * 0.62);
        const hy = Math.round(Math.min(horizon - 28, h * 0.18));
        ctx.globalAlpha = 0.85 * eventState.strength;
        for (let s = 8; s >= 1; s--) {
          ctx.fillStyle = '#9ff5ff';
          ctx.fillRect(hx + s * 3, hy - s, 2, 1);
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(hx - 1, hy - 1, 2, 2);
        ctx.globalAlpha = 1;
      }

      // Pixel Fireworks above the mountains (also captured in Photo Mode)
      if (horizon > 24 && fireworks.length > 0) {
        const skySpan = Math.min(h, Math.max(44, horizon - 14));
        for (const fw of fireworks) {
          const bx = Math.round(fw.x * w);
          const by = Math.round(Math.min(horizon - 16, Math.max(14, fw.y * skySpan)));
          if (fw.phase === 'rise') {
            const u = fw.age / fw.riseLife;
            const eased = 1 - ((1 - u) ** 2);
            const launchY = Math.round(horizon - 6);
            const ry = Math.round(launchY + (by - launchY) * eased);
            for (let s = 0; s < 4; s++) {
              const ty = ry + s * 4;
              if (ty > horizon - 6) break;
              ctx.globalAlpha = (1 - s * 0.24) * 0.85;
              ctx.fillStyle = s === 0 ? '#ffffff' : fw.palette[1];
              ctx.fillRect(bx, ty, s === 0 ? 2 : 1, 2);
            }
          } else {
            const t = fw.age / fw.burstLife;
            const baseAlpha = t < 0.35 ? 1 : Math.max(0, 1 - (t - 0.35) / 0.65);
            if (t < 0.16) {
              ctx.globalAlpha = (1 - t / 0.16) * 0.9;
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(bx - 1, by - 1, 2, 2);
              ctx.fillRect(bx - 4, by, 8, 1);
              ctx.fillRect(bx, by - 4, 1, 8);
            }
            for (const p of fw.particles) {
              const px = Math.round(bx + p.dx);
              const py = Math.round(by + p.dy);
              if (py > horizon - 6 || py < -4 || px < -4 || px > w + 4) continue;
              const flicker = t > 0.55 ? (0.55 + 0.45 * Math.sin(clock * 18 + p.twinkle)) : 1;
              ctx.globalAlpha = baseAlpha * flicker;
              ctx.fillStyle = t < 0.22 ? p.palette[0] : t < 0.62 ? p.palette[1] : p.palette[2];
              const sz = t > 0.72 ? 1 : p.size;
              ctx.fillRect(px, py, sz, sz);
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      if (calm && eventState.id === 'fireworks' && eventState.strength > 0.2 && horizon > 40) {
        const skySpan = Math.min(h, Math.max(48, horizon - 14));
        drawStaticBurst(ctx, Math.round(w * 0.32), Math.round(skySpan * 0.34), 18, FIREWORK_PALETTES[0], 0.85 * eventState.strength, horizon);
        drawStaticBurst(ctx, Math.round(w * 0.68), Math.round(skySpan * 0.28), 16, FIREWORK_PALETTES[3], 0.8 * eventState.strength, horizon);
      }

      // Santa Arrives: flying sleigh across the night sky with gold stardust
      if (eventState.id === 'santa') {
        const pos = sleighPos(eventState.progress, w, Math.max(80, horizon));
        for (const p of trail) {
          const sp = sleighPos(p.progress, w, Math.max(80, horizon));
          const fade = 1 - p.age / p.life;
          ctx.globalAlpha = fade * 0.85;
          ctx.fillStyle = p.age < 0.3 ? '#fff8d0' : '#ffd35a';
          const px = Math.round(sp.x + 8 - p.age * 16);
          const py = Math.round(sp.y + 22 + p.dy + p.age * 10);
          ctx.fillRect(px, py, 2, 2);
        }
        ctx.globalAlpha = 1;
        const frame = calm ? sleighFrames[0] : sleighFrames[(clock * 4 | 0) % sleighFrames.length];
        ctx.drawImage(frame, Math.round(pos.x), Math.round(pos.y));
      }

      // Small reaction marks over villagers during events (omitted in clean photo mode)
      if (!clean && scene && eventState.id && eventState.strength > 0.25) {
        const targets = eventState.id === 'santa'
          ? scene.actors.list.filter((a) => a.mode !== 'skate')
          : scene.actors.list.slice(0, 2);
        const bob = calm ? 0 : Math.round(Math.sin(clock * 4) * 1.5);
        for (const a of targets) {
          const ax = Math.round(a.x - left);
          const ay = Math.round(a.y - 44 - top + bob);
          if (ax < -8 || ay < -8 || ax > w + 8 || ay > h + 8) continue;
          if (eventState.id === 'santa') {
            ctx.fillStyle = '#241830';
            ctx.fillRect(ax - 2, ay - 6, 4, 11);
            ctx.fillStyle = '#ffd35a';
            ctx.fillRect(ax - 1, ay - 5, 2, 5);
            ctx.fillRect(ax - 1, ay + 2, 2, 2);
          } else if (eventState.id === 'snowstorm') {
            ctx.fillStyle = '#241830';
            ctx.fillRect(ax - 3, ay - 1, 7, 3);
            ctx.fillRect(ax - 1, ay - 3, 3, 7);
            ctx.fillStyle = '#b8f4ff';
            ctx.fillRect(ax - 2, ay, 5, 1);
            ctx.fillRect(ax, ay - 2, 1, 5);
          } else {
            ctx.fillStyle = '#241830';
            ctx.fillRect(ax - 3, ay - 1, 7, 3);
            ctx.fillRect(ax - 1, ay - 3, 3, 7);
            ctx.fillStyle = '#fff1b4';
            ctx.fillRect(ax - 2, ay, 5, 1);
            ctx.fillRect(ax, ay - 2, 1, 5);
          }
        }
      }
    },
  };
}
