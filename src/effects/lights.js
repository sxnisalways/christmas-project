// Additive glow around lamps and windows (steady), plus twinkling bulbs (live).
// Glows are pre-rendered once per colour and radius: no per-frame gradients.
import { createSurface } from '../art/painter.js';
import { BULBS } from '../art/palette.js';

const STYLE = {
  window: { rgb: '255,150,50', alpha: 0.38 },
  shop: { rgb: '255,150,60', alpha: 0.30 },
  lamp: { rgb: '255,172,66', alpha: 0.50 },
  bulb: { rgb: '255,170,70', alpha: 0.42 },
  tree: { rgb: '255,172,70', alpha: 0.13 },
  halo: { rgb: '255,170,90', alpha: 0.13 },
  star: { rgb: '255,222,130', alpha: 0.78 },
};

function makeGlow(rgb, radius) {
  const size = radius * 2;
  const s = createSurface(size, size);
  const g = s.ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
  g.addColorStop(0, `rgba(${rgb},0.75)`);
  g.addColorStop(0.3, `rgba(${rgb},0.38)`);
  g.addColorStop(0.65, `rgba(${rgb},0.11)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  s.ctx.fillStyle = g;
  s.ctx.fillRect(0, 0, size, size);
  return s.canvas;
}

export function createLights(scene, calm) {
  const cache = new Map();
  const glowFor = (kind, r) => {
    const key = `${kind}:${r}`;
    if (!cache.has(key)) cache.set(key, makeGlow(STYLE[kind].rgb, r));
    return cache.get(key);
  };
  const glows = scene.lights.map((l) => ({
    x: Math.round(l.x), y: Math.round(l.y), r: Math.round(l.r),
    style: STYLE[l.kind], image: glowFor(l.kind, Math.round(l.r)), depth: l.depth,
  }));

  // A light is hidden when a nearer sprite covers its centre pixel.
  const masks = new Map();
  const opaqueAt = (o, x, y) => {
    const lx = Math.round(x - o.x);
    const ly = Math.round(y - o.y);
    const { width, height } = o.image;
    if (lx < 0 || ly < 0 || lx >= width || ly >= height) return false;
    if (!masks.has(o.image)) {
      masks.set(o.image, o.image.getContext('2d').getImageData(0, 0, width, height).data);
    }
    return masks.get(o.image)[(ly * width + lx) * 4 + 3] > 0;
  };
  const visible = (e) => !scene.objects.some((o) => o.depth > e.depth + 0.5 && opaqueAt(o, e.x, e.y));
  const shownGlows = glows.filter(visible);
  let bulbs = [];
  const rebuildBulbs = () => {
    bulbs = scene.bulbs.filter(visible).map((b, n) => Object.assign({ phase: n * 2.39 }, b,
      { x: Math.round(b.x), y: Math.round(b.y) }));
    masks.clear();
  };
  rebuildBulbs();

  const star = scene.treeStar;

  return {
    rebuildBulbs,
    // Glows are steady and part of the cached scene layer.
    drawGlows(ctx, left, top, w, h) {
      ctx.globalCompositeOperation = 'lighter';
      for (const g of shownGlows) {
        const x = g.x - left - g.r;
        const y = g.y - top - g.r;
        if (x > w || y > h || x + g.r * 2 < 0 || y + g.r * 2 < 0) continue;
        ctx.globalAlpha = g.style.alpha;
        ctx.drawImage(g.image, x, y);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },

    drawLive(ctx, left, top, w, h, time) {
      // Bulbs take turns flashing brighter.
      for (const b of bulbs) {
        const x = b.x - left;
        const y = b.y - top;
        if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
        const pulse = calm ? 0 : Math.sin(time * 1.8 + b.phase);
        if (pulse > 0.55) {
          ctx.globalAlpha = 0.35;
          ctx.fillStyle = b.color;
          ctx.fillRect(x - 1, y, b.size + 2, b.size);
          ctx.fillRect(x, y - 1, b.size, b.size + 2);
          ctx.globalAlpha = 1;
          ctx.fillStyle = BULBS[0];
          ctx.fillRect(x, y, 1, 1);
        } else if (pulse < -0.7) {
          ctx.globalAlpha = 0.45;
          ctx.fillStyle = '#10223f';
          ctx.fillRect(x, y, b.size, b.size);
        }
      }

      // Slow cross-shaped gleam on the tree star
      if (star) {
        const reach = Math.round(calm ? 24 : 24 + Math.sin(time * 1.4) * 5);
        const x = Math.round(star.x - left);
        const y = Math.round(star.y - top);
        ctx.fillStyle = '#fff0b0';
        ctx.globalAlpha = 0.45;
        ctx.fillRect(x - reach, y, reach * 2, 1);
        ctx.fillRect(x, y - reach, 1, reach * 2);
      }
      ctx.globalAlpha = 1;
    },
  };
}
