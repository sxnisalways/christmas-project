// Special Event visual overlays on the `fx` layer (Phase 3 Step 3: Aurora
// ambient reflection + Meteor Shower shooting stars; Step 4 adds Santa & Snowstorm).
import { CONFIG } from '../config.js';

const MAX_METEORS = 2;

export function createEventsFx(calm) {
  const meteors = [];
  let meteorCooldown = 0.6;

  function spawnMeteor() {
    meteors.push({
      // Normalized sky position (0..1 across current viewport)
      x: 0.18 + Math.random() * 0.72,
      y: 0.06 + Math.random() * 0.34,
      vx: -(125 + Math.random() * 55),
      vy: 48 + Math.random() * 28,
      age: 0,
      life: 0.85 + Math.random() * 0.35,
      gold: Math.random() < 0.35,
    });
  }

  return {
    update(dt, eventState) {
      const isMeteor = eventState && eventState.id === 'meteor' && eventState.strength > 0.2;
      if (isMeteor && !calm) {
        meteorCooldown -= dt;
        if (meteorCooldown <= 0 && meteors.length < MAX_METEORS) {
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
    },

    draw(ctx, left, top, w, h, eventState) {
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
          // Bright pixel head + tiny sparkle cross
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(hx - 1, hy - 1, 2, 2);
          ctx.fillRect(hx - 3, hy, 6, 1);
          ctx.fillRect(hx, hy - 3, 1, 6);
        }
        ctx.globalAlpha = 1;
      }

      // Reduced-motion static shooting star accent during Meteor Shower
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
    },
  };
}
