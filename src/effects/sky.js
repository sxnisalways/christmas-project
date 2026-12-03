// Screen-space sky: night gradient, stars and a green curtain aurora.
// The sky scrolls slightly slower than the village for depth.
import { CONFIG } from '../config.js';
import { createSurface, createRng } from '../art/painter.js';
import { PAL } from '../art/palette.js';

const AURORA_W = 200;
const AURORA_H = 112;

export function createSky(calm) {
  const rng = createRng(CONFIG.seed + 7);
  const stars = Array.from({ length: 190 }, () => ({
    x: rng(), y: rng(), phase: rng() * 6.3, big: rng() < 0.07, gold: rng() < 0.12,
  }));
  const aurora = createSurface(AURORA_W, AURORA_H);
  let gradient = null;
  let gradientKey = '';
  let nextAurora = 0;

  // Redrawn a few times a second only; the motion is slow on purpose.
  function paintAurora(time) {
    const g = aurora.ctx;
    g.clearRect(0, 0, AURORA_W, AURORA_H);
    // A ribbon sweeping up to the right, with vertical rays rising from its hem.
    const ribbons = [
      { from: 6, to: 196, base: 92, climb: -26, wave: 8, speed: 0.11, shift: 0, power: 1 },
      { from: 70, to: 200, base: 68, climb: -16, wave: 6, speed: -0.08, shift: 2.4, power: 0.7 },
      { from: 0, to: 74, base: 62, climb: 12, wave: 5, speed: 0.07, shift: 4.1, power: 0.34 },
    ];
    for (const r of ribbons) {
      for (let x = r.from; x < r.to; x++) {
        const t = (x - r.from) / (r.to - r.from);
        const y = Math.round(r.base + r.climb * t
          + Math.sin(x * 0.06 + time * r.speed * 2 + r.shift) * r.wave
          + Math.sin(x * 0.17 - time * r.speed * 3) * 2.5);
        const fade = Math.min(1, Math.sin(t * Math.PI) * 1.8);
        const ray = 0.62 + 0.38 * Math.sin(x * 0.83 + Math.sin(x * 0.27 + time * 0.35) * 2.2 + r.shift);
        const a = Math.max(0, fade * ray * r.power);
        const tall = 22 + 18 * ray;
        const paint = (dy, hh, color, alpha) => {
          g.globalAlpha = Math.min(1, a * alpha);
          g.fillStyle = color;
          g.fillRect(x, y + dy, 1, hh);
        };
        paint(-1, 3, '#d4ffc4', 0.95);
        paint(-8, 7, '#62f57e', 0.82);
        paint(-18, 10, '#32d672', 0.58);
        paint(-tall - 8, tall - 10, '#22a874', 0.36);
        paint(-tall - 22, 14, '#5a4cc0', 0.2);
        paint(2, 4, '#2fc080', 0.26);
      }
    }
    g.globalAlpha = 1;
    feather(g);
  }

  // Fade the top and sides to nothing.
  function feather(g) {
    g.globalCompositeOperation = 'destination-in';
    for (const [x0, y0, x1, y1, stops] of [
      [0, 0, 0, AURORA_H, [[0, 0], [0.42, 1], [1, 1]]],
      [0, 0, AURORA_W, 0, [[0, 0], [0.2, 1], [0.88, 1], [1, 0]]],
    ]) {
      const fade = g.createLinearGradient(x0, y0, x1, y1);
      for (const [at, a] of stops) fade.addColorStop(at, `rgba(0,0,0,${a})`);
      g.fillStyle = fade;
      g.fillRect(0, 0, AURORA_W, AURORA_H);
    }
    g.globalCompositeOperation = 'source-over';
  }

  return {
    draw(ctx, left, top, w, h, time) {
      const horizon = CONFIG.horizon - top;
      const key = `${horizon}:${h}`;
      if (key !== gradientKey) {
        gradientKey = key;
        gradient = ctx.createLinearGradient(0, horizon - 360, 0, horizon);
        gradient.addColorStop(0, PAL.skyTop);
        gradient.addColorStop(0.6, PAL.skyMid);
        gradient.addColorStop(1, PAL.skyLow);
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      if (horizon <= -30) return;

      const skyTop = Math.min(0, horizon - 300);
      const drift = (left + w / 2 - CONFIG.focus.x) * 0.12;
      for (const star of stars) {
        const x = Math.round((((star.x * (w + 60) - drift) % (w + 60)) + w + 60) % (w + 60) - 30);
        const y = Math.round(skyTop + star.y * (horizon - skyTop - 24));
        if (y < 0 || y > h) continue;
        const glow = calm ? 0.7 : 0.55 + 0.45 * Math.sin(time * 1.3 + star.phase);
        ctx.globalAlpha = glow;
        ctx.fillStyle = star.gold ? '#ffd9a0' : '#e8efff';
        ctx.fillRect(x, y, 1, 1);
        if (star.big) {
          ctx.globalAlpha = glow * 0.65;
          ctx.fillRect(x - 3, y, 7, 1);
          ctx.fillRect(x, y - 3, 1, 7);
          ctx.fillRect(x - 1, y - 1, 3, 3);
        }
      }
      ctx.globalAlpha = 1;

      if (time >= nextAurora) {
        paintAurora(calm ? 0 : time);
        nextAurora = calm ? Infinity : time + 0.25;
      }
      // Hangs to the right of the church, sized to the sky this screen shows.
      const tall = Math.round(Math.min(330, Math.max(150, horizon - 4)));
      const wide = Math.round(Math.max(430, Math.min(640, w * 0.7)));
      ctx.globalAlpha = 0.9;
      ctx.drawImage(aurora.canvas, Math.round(w * 0.66 - wide / 2 - drift), horizon - tall - 4, wide, tall);
      ctx.globalAlpha = 1;
    },
  };
}
