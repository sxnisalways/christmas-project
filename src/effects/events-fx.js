// Special Event visual overlays on the `fx` layer (Phase 3 Steps 3–4):
// - Aurora: atmospheric reflection over the village
// - Meteor Shower: crisp pixel shooting stars (max 2 at once)
// - Santa Arrives: flying sleigh & reindeer with gold sparkle trail + villager reactions
// - Snowstorm: soft wind streaks + chilly atmosphere (without hiding characters)
import { CONFIG } from '../config.js';
import { makeSleighFrames } from '../art/sleigh.js';

const MAX_METEORS = 2;
const MAX_TRAIL = 18;

export function createEventsFx(calm) {
  const sleighFrames = makeSleighFrames();
  const meteors = [];
  const trail = [];
  let meteorCooldown = 0.6;
  let trailClock = 0;
  let clock = 0;
  let lite = false;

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

  return {
    reduce() { lite = true; },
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
