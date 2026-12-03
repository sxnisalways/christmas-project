// Magic motes rising around the tree and soft chimney smoke.
// Fixed-size pools: nothing is allocated while the game runs.
import { createRng } from '../art/painter.js';

export function createParticles(scene, calm) {
  const rng = createRng(99);
  const tree = scene.treeStar;
  const colors = ['#fff0b0', '#9ff5ff', '#ffb8e0', '#baffcf'];

  const motes = Array.from({ length: calm ? 16 : 48 }, (_, n) => ({
    angle: rng() * 6.28, rise: rng(), radius: 30 + rng() * 66,
    speed: 0.018 + rng() * 0.03, color: colors[n % colors.length], phase: rng() * 6.28,
  }));

  const puffs = [];
  scene.chimneys.forEach((c) => {
    for (let n = 0; n < 6; n++) puffs.push({ source: c, age: n / 6 });
  });

  return {
    update(dt) {
      if (calm) return;
      for (const m of motes) {
        m.rise = (m.rise + m.speed * dt * 2) % 1;
        m.angle += dt * 0.22;
        m.phase += dt * 2.6;
      }
      for (const p of puffs) p.age = (p.age + dt * 0.16) % 1;
    },
    draw(ctx, left, top, w, h) {
      ctx.fillStyle = '#b9c4e8';
      for (const p of puffs) {
        const size = 3 + Math.round(p.age * 5);
        const x = Math.round(p.source.x - left + p.age * 16 + Math.sin(p.age * 9) * 2);
        const y = Math.round(p.source.y - top - p.age * 36);
        if (x < -8 || y < -8 || x > w || y > h) continue;
        ctx.globalAlpha = 0.3 * (1 - p.age);
        ctx.fillRect(x - (size >> 1), y, size, size - 2);
        ctx.fillRect(x - (size >> 1) + 1, y - 1, size - 2, size);
      }
      for (const m of motes) {
        // Orbit narrows as the mote climbs toward the star.
        const radius = m.radius * (1 - m.rise * 0.72);
        const x = Math.round(tree.x - left + Math.cos(m.angle) * radius);
        const y = Math.round(tree.y - top + 152 - m.rise * 166 + Math.sin(m.angle) * radius * 0.3);
        const shine = 0.5 + 0.5 * Math.sin(m.phase);
        ctx.globalAlpha = Math.sin(m.rise * Math.PI) * (0.35 + shine * 0.65);
        ctx.fillStyle = m.color;
        ctx.fillRect(x, y, 1, 1);
        if (shine > 0.8) {
          ctx.fillRect(x - 1, y, 3, 1);
          ctx.fillRect(x, y - 1, 1, 3);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
