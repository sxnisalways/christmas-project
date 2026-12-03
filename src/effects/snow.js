// Three depth layers of snow in screen space, wrapped around the view.
import { CONFIG } from '../config.js';
import { createRng } from '../art/painter.js';

const LAYERS = [
  { share: 0.55, size: 1, fall: 11, sway: 4, alpha: 0.5 },
  { share: 0.35, size: 1, fall: 18, sway: 7, alpha: 0.85 },
  { share: 0.10, size: 2, fall: 27, sway: 10, alpha: 0.92 },
];

export function createSnow(calm) {
  const rng = createRng(4242);
  const { areaPerFlake, max, min } = CONFIG.snow;
  const stormMax = Math.round(max * 1.85);
  const layers = LAYERS.map((layer) => Object.assign({
    flakes: Array.from({ length: Math.ceil(stormMax * layer.share) }, () => ({
      x: rng(), y: rng(), phase: rng() * 6.28, speed: 0.75 + rng() * 0.5,
    })),
  }, layer));
  let clock = 0;
  let windShift = 0;
  let density = calm ? 0.35 : 1;
  let viewH = 600;

  return {
    // Called by the performance guard on slow devices.
    reduce() { density = Math.max(0.35, density * 0.6); },
    update(dt, storm = 0) {
      clock += dt;
      const speedMult = 1 + (calm ? 0.35 : 1.35) * storm;
      windShift += dt * (3 + (calm ? 8 : 58) * storm);
      for (const layer of layers) {
        for (const f of layer.flakes) {
          f.y = (f.y + layer.fall * f.speed * dt * (calm ? 0.5 : 1) * speedMult / viewH) % 1;
        }
      }
    },
    draw(ctx, left, top, w, h, grain = 1, storm = 0) {
      viewH = h;
      const stormBoost = 1 + (calm ? 0.3 : 0.85) * storm;
      const cap = Math.round(max + (stormMax - max) * storm);
      const total = Math.min(cap, Math.max(min, w * h / areaPerFlake) * stormBoost) * density;
      const spanX = w + 20;
      ctx.fillStyle = '#eef4ff';
      for (const layer of layers) {
        ctx.globalAlpha = Math.min(0.96, layer.alpha + storm * 0.12);
        const count = Math.min(layer.flakes.length, Math.round(total * layer.share));
        const streak = !calm && storm > 0.35 && layer.size >= 2;
        for (let n = 0; n < count; n++) {
          const f = layer.flakes[n];
          const wind = windShift * (0.7 + layer.size * 0.35)
            + Math.sin(clock * (0.8 + storm * 1.1) + f.phase) * layer.sway * (1 + storm * 0.6);
          // Nearer flakes shift with the camera so panning feels deep.
          const raw = f.x * spanX + wind - left * layer.size * 0.5;
          const x = Math.round(((raw % spanX) + spanX) % spanX - 10);
          const yRaw = f.y * (h + 6) - top * layer.size * 0.25;
          const y = Math.round(((yRaw % (h + 6)) + h + 6) % (h + 6) - 3);
          const sz = layer.size * grain;
          ctx.fillRect(x, y, sz, sz);
          if (streak) ctx.fillRect(x - grain, y - grain, grain, grain);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
