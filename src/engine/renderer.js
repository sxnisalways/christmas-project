// Three stacked canvases keep the per-frame cost low on large views:
//   sky    redrawn a few times a second (stars, moon, aurora)
//   scene  ground, sorted objects and glows; redrawn only when the view changes
//   fx     transparent; bulbs, motes, smoke and snow, redrawn every frame
// Villagers and the player are drawn on `fx`. Where a nearer sprite covers one, those pixels are
// erased from the villager, so the cached scene (and its glow) shows through.
import { CONFIG } from '../config.js';
import { paintRing } from '../art/ring.js';
import { fillCenteredText } from '../ui/canvas-text.js';

const SKY_INTERVAL = 0.28;   // seconds

// WebKit/iPad Safari-safe pixel filter (never relies on ctx.filter).
function applyPhotoFilter(canvas, filterId) {
  if (!filterId || filterId === 'normal') return canvas;
  const g = canvas.getContext('2d');
  const { width, height } = canvas;
  const img = g.getImageData(0, 0, width, height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const gr = d[i + 1];
    const b = d[i + 2];
    if (filterId === 'warm') {
      d[i] = Math.min(255, Math.round(r * 1.08 + gr * 0.06 + 10));
      d[i + 1] = Math.min(255, Math.round(r * 0.04 + gr * 1.0 + 4));
      d[i + 2] = Math.max(0, Math.round(b * 0.82 - 4));
    } else if (filterId === 'pastel') {
      d[i] = Math.min(255, Math.round(r * 0.86 + 32));
      d[i + 1] = Math.min(255, Math.round(gr * 0.86 + 26));
      d[i + 2] = Math.min(255, Math.round(b * 0.88 + 30));
    } else if (filterId === 'bw') {
      const l = 0.299 * r + 0.587 * gr + 0.114 * b;
      const v = Math.max(0, Math.min(255, Math.round((l - 128) * 1.14 + 128)));
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

function cropCanvasToAspect(srcCanvas, frameMode) {
  if (!frameMode || frameMode === 'full') return srcCanvas;
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  let cw = sw;
  let ch = sh;
  if (frameMode === '1:1') {
    const size = Math.min(sw, sh);
    cw = size;
    ch = size;
  } else if (frameMode === '9:16') {
    cw = Math.min(sw, Math.round((sh * 9) / 16));
    ch = Math.min(sh, Math.round((cw * 16) / 9));
  } else {
    return srcCanvas;
  }
  const sx = Math.round((sw - cw) / 2);
  const sy = Math.round((sh - ch) / 2);
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const g = out.getContext('2d', { alpha: false });
  g.imageSmoothingEnabled = false;
  g.drawImage(srcCanvas, sx, sy, cw, ch, 0, 0, cw, ch);
  return out;
}

function drawPixelHeart(g, cx, cy) {
  const x = Math.round(cx - 4);
  const y = Math.round(cy - 4);
  g.fillStyle = '#241639';
  g.fillRect(x + 1, y, 2, 1);
  g.fillRect(x + 5, y, 2, 1);
  g.fillRect(x, y + 1, 8, 4);
  g.fillRect(x + 1, y + 5, 6, 1);
  g.fillRect(x + 2, y + 6, 4, 1);
  g.fillRect(x + 3, y + 7, 2, 1);

  g.fillStyle = '#ff4d72';
  g.fillRect(x + 1, y + 1, 2, 2);
  g.fillRect(x + 5, y + 1, 2, 2);
  g.fillRect(x + 1, y + 2, 6, 2);
  g.fillRect(x + 2, y + 4, 4, 1);
  g.fillRect(x + 3, y + 5, 2, 1);

  g.fillStyle = '#ffd0dc';
  g.fillRect(x + 1, y + 1, 1, 1);
  g.fillRect(x + 2, y + 2, 1, 1);
}

export class Renderer {
  constructor(canvases, camera) {
    this.camera = camera;
    this.skyCanvas = canvases.sky;
    this.canvases = [canvases.sky, canvases.scene, canvases.fx];
    this.sky = canvases.sky.getContext('2d', { alpha: false });
    this.scene = canvases.scene.getContext('2d');
    this.fx = canvases.fx.getContext('2d');
    this.sprites = new Map();   // villager -> composed canvas
    this.invalidate();
  }

  invalidate() {
    this.viewKey = '';
    this.skipped = false;
    this.nextSky = 0;
  }

  // Backing stores are art resolution; CSS scales them by a whole number.
  syncSize() {
    const { viewW, viewH, scale, dpr } = this.camera;
    for (const canvas of this.canvases) {
      if (canvas.width !== viewW) canvas.width = viewW;
      if (canvas.height !== viewH) canvas.height = viewH;
      canvas.style.width = `${viewW * scale / dpr}px`;
      canvas.style.height = `${viewH * scale / dpr}px`;
      canvas.getContext('2d').imageSmoothingEnabled = false;
    }
    this.invalidate();
  }

  draw(scene, effects, time, { clean = false, eventState = null } = {}) {
    const { left, top, viewW: w, viewH: h, scale, dpr } = this.camera;
    const key = `${left},${top},${w},${h}`;
    const moved = key !== this.viewKey;

    if (moved) {
      this.viewKey = key;
      this.drawStatic(scene, effects, left, top, w, h);
    }
    if (moved) this.fitSky(top, h);
    if (!this.skyCanvas.hidden && (moved || time >= this.nextSky)) {
      this.nextSky = time + SKY_INTERVAL;
      effects.sky.draw(this.sky, left, top, w, h, time, eventState);
    }

    // Camera moves always redraw; otherwise large views take every other frame.
    this.skipped = !moved && w * h > CONFIG.largeViewPixels && !this.skipped;
    if (this.skipped) return;

    const storm = eventState && eventState.id === 'snowstorm' ? eventState.strength : 0;
    this.fx.clearRect(0, 0, w, h);
    effects.lights.drawLive(this.fx, left, top, w, h, time);
    if (!clean) effects.badges.draw(this.fx, left, top, time);
    this.drawActors(scene, left, top, w, h, clean, time);
    if (!clean && effects.visitMark) effects.visitMark.draw(this.fx, left, top);
    effects.particles.draw(this.fx, left, top, w, h);
    if (effects.eventsFx) effects.eventsFx.draw(this.fx, left, top, w, h, eventState, { scene, clean });
    // On dense screens a 1px flake at scale 1 is too small to see.
    effects.snow.draw(this.fx, left, top, w, h, scale === 1 && dpr > 1 ? 2 : 1, storm);
  }

  // Captures the current viewport at art resolution without UI markers (badges,
  // visit mark, or Pip's speech icon); character aura rings stay visible.
  capture(scene, effects, time, {
    eventState = null,
    showNames = false,
    playerName = '',
    filter = 'normal',
    frame = 'full',
  } = {}) {
    const { left, top, viewW: w, viewH: h, scale, dpr } = this.camera;
    const storm = eventState && eventState.id === 'snowstorm' ? eventState.strength : 0;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const g = out.getContext('2d', { alpha: false });
    g.imageSmoothingEnabled = false;
    // Draw a fresh clean frame onto the stacked canvases first so sky, scene
    // and fx are all aligned to the exact camera view.
    this.drawStatic(scene, effects, left, top, w, h);
    this.viewKey = `${left},${top},${w},${h}`;
    this.fitSky(top, h);
    if (!this.skyCanvas.hidden) {
      effects.sky.draw(this.sky, left, top, w, h, time, eventState);
      g.drawImage(this.skyCanvas, 0, 0);
    } else {
      g.fillStyle = '#0d1045';
      g.fillRect(0, 0, w, h);
    }
    g.drawImage(this.canvases[1], 0, 0);
    this.fx.clearRect(0, 0, w, h);
    effects.lights.drawLive(this.fx, left, top, w, h, time);
    this.drawActors(scene, left, top, w, h, true, time);
    effects.particles.draw(this.fx, left, top, w, h);
    if (effects.eventsFx) effects.eventsFx.draw(this.fx, left, top, w, h, eventState, { scene, clean: true });
    effects.snow.draw(this.fx, left, top, w, h, scale === 1 && dpr > 1 ? 2 : 1, storm);
    g.drawImage(this.canvases[2], 0, 0);
    if (showNames) {
      this.drawNameTags(g, scene, left, top, w, h, playerName);
    }
    applyPhotoFilter(out, filter);
    return cropCanvasToAspect(out, frame);
  }

  // Draws small pixel-styled translucent name tags above the player and
  // visible visitors on a captured photo without touching aura rings.
  drawNameTags(g, scene, left, top, w, h, playerName = '') {
    const tags = [];
    if (scene.visitors) {
      for (const v of scene.visitors.list) {
        if (v && v.name) tags.push({ actor: v, text: String(v.name), isSelf: false });
      }
    }
    if (scene.player && playerName) {
      tags.push({ actor: scene.player, text: String(playerName), isSelf: true });
    }
    if (!tags.length) return;

    g.save();
    g.imageSmoothingEnabled = false;
    g.font = '700 8px system-ui, -apple-system, sans-serif';
    g.textBaseline = 'middle';

    const placed = [];
    for (const { actor, text, isSelf } of tags) {
      const cx = Math.round(actor.x - left);
      const anchorY = Math.round(actor.y - top - 42);
      if (cx < -48 || cx > w + 48 || anchorY < -14 || anchorY > h + 14) continue;
      const tw = Math.ceil(g.measureText(text).width);
      const bw = tw + 6;
      const bh = 12;
      const bx = Math.round(cx - bw / 2);
      let by = Math.round(anchorY - bh);
      for (let pass = 0; pass < 3; pass++) {
        const hit = placed.some((p) => (
          bx < p.bx + p.bw + 2
          && bx + bw + 2 > p.bx
          && by < p.by + p.bh + 1
          && by + bh + 1 > p.by
        ));
        if (!hit) break;
        by -= 12;
      }
      placed.push({ bx, by, bw, bh });

      // Pixel-stepped translucent pill (1px clipped corners, crisp border).
      g.fillStyle = isSelf ? 'rgba(255, 211, 90, 0.85)' : 'rgba(142, 242, 255, 0.72)';
      g.fillRect(bx + 1, by, bw - 2, bh);
      g.fillRect(bx, by + 1, bw, bh - 2);
      g.fillStyle = 'rgba(12, 20, 56, 0.68)';
      g.fillRect(bx + 1, by + 1, bw - 2, bh - 2);

      g.fillStyle = '#fff8e6';
      fillCenteredText(g, text, bx + bw / 2, by + bh / 2 + 0.5, bw - 2);
    }
    g.restore();
  }

  // Each villager is composed on a small canvas of its own and only redone when
  // it moves or changes pose, so standing villagers cost one blit per frame.
  drawActors(scene, left, top, w, h, clean = false, time = 0) {
    const { size, list } = scene.actors;
    const pad = 3;
    const sw = size.w + pad * 2;
    const sh = size.h + pad * 2;
    // Pip, the player, and displayed visitors share the villagers' depth order and occlusion.
    const visitors = scene.visitors ? scene.visitors.list : [];
    const activeSet = new Set([...list, scene.pip, scene.player, ...visitors]);
    for (const cachedActor of this.sprites.keys()) {
      if (!activeSet.has(cachedActor)) this.sprites.delete(cachedActor);
    }
    for (const a of [...list, scene.pip, scene.player, ...visitors].sort((p, q) => p.y - q.y)) {
      const x = Math.round(a.x) - size.ax - pad;
      const y = Math.round(a.y) - size.ay - pad;
      if (x - left > w || y - top > h || x + sw < left || y + sh < top) continue;
      const pose = a === scene.player && a.photoPose ? a.photoPose : 'normal';
      const drawFrame = pose === 'wave' && Math.sin(time * 7) > 0 && a.frames && a.frames.stepA
        ? 'stepA'
        : a.frame;
      const poseDy = pose === 'wave' || pose === 'heart'
        ? -Math.round(Math.abs(Math.sin(time * 5.5)) * 2)
        : 0;
      const key = `${x},${y},${drawFrame},${a.flip},${a.rev || 0},${clean ? 1 : 0}`;
      let cached = this.sprites.get(a);
      if (!cached) {
        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        cached = { canvas, key: '' };
        this.sprites.set(a, cached);
      }
      if (cached.key !== key) {
        cached.key = key;
        this.composeActor(cached.canvas.getContext('2d'), scene, a, x, y, pad, clean, drawFrame);
      }
      this.fx.drawImage(cached.canvas, x - left, y - top + poseDy);
      if (pose === 'heart') {
        const bob = Math.round(Math.sin(time * 4.5) * 1.5);
        drawPixelHeart(this.fx, Math.round(a.x - left), Math.round(a.y - top - 46 + bob + poseDy));
      } else if (pose === 'wave') {
        const sx = Math.round(a.x - left + 12);
        const sy = Math.round(a.y - top - 28 + Math.round(Math.sin(time * 9) * 2) + poseDy);
        this.fx.fillStyle = '#ffd35a';
        this.fx.fillRect(sx - 1, sy, 3, 1);
        this.fx.fillRect(sx, sy - 1, 1, 3);
        this.fx.fillStyle = '#fffdf2';
        this.fx.fillRect(sx, sy, 1, 1);
      }
    }
  }

  composeActor(g, scene, a, x, y, pad, clean = false, frameOverride = null) {
    const { size } = scene.actors;
    const { width: sw, height: sh } = g.canvas;
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, sw, sh);
    // Soft contact shadow
    g.fillStyle = 'rgba(50,30,100,0.3)';
    g.fillRect(pad + 7, pad + size.ay - 1, 14, 3);
    g.fillRect(pad + 9, pad + size.ay - 2, 10, 5);
    // Under the sprite, and erased with it where something nearer is in front.
    if (a.ring) paintRing(g, pad + size.ax, pad + size.ay, a.ring === 'visitor' ? 'visitor' : 'player');
    g.save();
    if (a.flip) {
      g.translate(sw, 0);
      g.scale(-1, 1);
    }
    const frames = clean && a.cleanFrames ? a.cleanFrames : a.frames;
    const useFrame = frameOverride && frames[frameOverride] ? frameOverride : a.frame;
    g.drawImage(frames[useFrame], pad, pad);
    g.restore();
    g.globalCompositeOperation = 'destination-out';
    for (const o of scene.objects) {
      if (o.depth <= a.y + 0.5) continue;
      if (o.x > x + sw || o.y > y + sh || o.x + o.image.width < x || o.y + o.image.height < y) continue;
      g.drawImage(o.image, o.x - x, o.y - y);
    }
  }

  // The snowfield hides everything below the horizon, so the sky canvas only
  // needs to reach just past it. Fewer pixels to composite every frame.
  fitSky(top, h) {
    const { scale, dpr } = this.camera;
    const reach = CONFIG.horizon - top + 24;   // mountains sit on top of it
    this.skyCanvas.hidden = reach <= 0;
    // Round up in steps so dragging does not reallocate on every frame.
    const height = Math.min(h, Math.max(1, Math.ceil(reach / 64) * 64));
    if (this.skyCanvas.height !== height) {
      this.skyCanvas.height = height;
      this.sky.imageSmoothingEnabled = false;
    }
    this.skyCanvas.style.height = `${height * scale / dpr}px`;
  }

  drawStatic(scene, effects, left, top, w, h) {
    const ctx = this.scene;
    ctx.clearRect(0, 0, w, h);
    // Copy only the part of the large ground canvas that is on screen.
    const sx = Math.max(0, left);
    const sy = Math.max(0, top);
    const sw = Math.min(scene.ground.width, left + w) - sx;
    const sh = Math.min(scene.ground.height, top + h) - sy;
    if (sw > 0 && sh > 0) ctx.drawImage(scene.ground, sx, sy, sw, sh, sx - left, sy - top, sw, sh);

    for (const o of scene.objects) {
      const x = o.x - left;
      const y = o.y - top;
      if (x > w || y > h || x + o.image.width < 0 || y + o.image.height < 0) continue;
      ctx.drawImage(o.image, x, y);
    }
    effects.lights.drawGlows(ctx, left, top, w, h);
  }
}
