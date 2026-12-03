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
  const layers = LAYERS.map((layer) => Object.assign({
    flakes: Array.from({ length: Math.ceil(max * layer.share) }, () => ({
      x: rng(), y: rng(), phase: rng() * 6.28, speed: 0.75 + rng() * 0.5,
    })),
  }, layer));
  let clock = 0;
  let density = calm ? 0.35 : 1;
  let viewH = 600;

  return {
    // Called by the performance guard on slow devices.
    reduce() { density = Math.max(0.35, density * 0.6); },
    update(dt) {
      clock += dt;
      for (const layer of layers) {
        for (const f of layer.flakes) {
          f.y = (f.y + layer.fall * f.speed * dt * (calm ? 0.5 : 1) / viewH) % 1;
        }
      }
    },
    draw(ctx, left, top, w, h, grain = 1) {
      viewH = h;
      const total = Math.min(max, Math.max(min, w * h / areaPerFlake)) * density;
      const spanX = w + 20;
      ctx.fillStyle = '#eef4ff';
      for (const layer of layers) {
        ctx.globalAlpha = layer.alpha;
        const count = Math.min(layer.flakes.length, Math.round(total * layer.share));
        for (let n = 0; n < count; n++) {
          const f = layer.flakes[n];
          const wind = clock * 3 + Math.sin(clock * 0.8 + f.phase) * layer.sway;
          // Nearer flakes shift with the camera so panning feels deep.
          const raw = f.x * spanX + wind - left * layer.size * 0.5;
          const x = Math.round(((raw % spanX) + spanX) % spanX - 10);
          const yRaw = f.y * (h + 6) - top * layer.size * 0.25;
          const y = Math.round(((yRaw % (h + 6)) + h + 6) % (h + 6) - 3);
          ctx.fillRect(x, y, layer.size * grain, layer.size * grain);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
