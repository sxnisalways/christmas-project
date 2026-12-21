// Integer-scale pixel camera. One art pixel always covers `scale` device pixels.
import { CONFIG } from '../config.js';

export class Camera {
  constructor() {
    this.x = CONFIG.focus.x;
    this.y = CONFIG.focus.y;
    this.zoomStep = 0;   // offset from the default scale
    this.baseScale = 2;
    this.scale = 2;
    this.dpr = 1;
    this.viewW = 1;      // visible area in art pixels
    this.viewH = 1;
    this.photoMode = false;
  }

  setPhotoMode(active) {
    this.photoMode = Boolean(active);
    this.applyZoom();
  }

  resize(cssW, cssH, dpr) {
    this.dpr = dpr;
    this.cssW = cssW;
    this.cssH = cssH;
    const { frame, narrow } = CONFIG;
    const fit = Math.min(cssW * dpr / frame.w, cssH * dpr / frame.h);
    this.baseScale = Math.max(1, Math.floor(fit + frame.slack));
    if (cssW / cssH < narrow.aspect) this.baseScale = Math.max(this.baseScale, narrow.minScale);
    const atHome = this.isHome !== false;
    this.applyZoom();
    if (atHome) this.goHome();
  }

  // Never zoom out so far that the view is wider than the world, or mostly sky.
  get minScale() {
    const { world, maxSkyAbove, zoom } = CONFIG;
    const extraOut = this.photoMode ? 1 : 0;
    return Math.max(1, Math.ceil(this.cssW * this.dpr / world.w),
      Math.ceil(this.cssH * this.dpr / (world.h + maxSkyAbove + (this.photoMode ? 140 : 0))),
      this.baseScale - zoom.out - extraOut);
  }

  applyZoom() {
    const lowest = Math.min(0, this.minScale - this.baseScale);
    const highest = this.photoMode ? CONFIG.zoom.in + 2 : CONFIG.zoom.in;
    this.zoomStep = Math.min(highest, Math.max(lowest, this.zoomStep));
    this.scale = this.baseScale + this.zoomStep;
    this.viewW = Math.ceil(this.cssW * this.dpr / this.scale);
    this.viewH = Math.ceil(this.cssH * this.dpr / this.scale);
    this.clamp();
  }

  zoomBy(delta) {
    const before = this.scale;
    this.zoomStep += delta;
    this.applyZoom();
    // While the player has not panned (outside photo mode), keep centred on the village.
    if (this.isHome && !this.photoMode) this.goHome();
    return this.scale !== before;
  }

  // Drag distance arrives in CSS pixels.
  panByCss(dx, dy) {
    this.isHome = false;
    this.x -= dx * this.dpr / this.scale;
    this.y -= dy * this.dpr / this.scale;
    this.clamp();
  }

  // Home framing: centre on the composed core. Spare height is split so that
  // sky shows above and the stream and forest show below.
  goHome() {
    const { core, focus, extraAbove, world } = CONFIG;
    const spare = this.viewH - core.h;
    const top = spare > 0
      ? Math.min(core.y - spare * extraAbove, world.h - this.viewH)
      : focus.y - this.viewH / 2;      // zoomed in: look at the plaza
    this.x = focus.x;
    this.y = top + this.viewH / 2;
    this.isHome = true;
    this.clamp();
  }

  recenter() {
    this.zoomStep = 0;
    this.applyZoom();
    this.goHome();
  }

  setView(x, y, zoomStep = null) {
    const prevScale = this.scale;
    this.isHome = false;
    if (zoomStep !== null) {
      this.zoomStep = zoomStep;
      this.applyZoom();
    }
    this.x = x;
    this.y = y;
    this.clamp();
    return this.scale !== prevScale;
  }

  clamp() {
    const { world, horizon } = CONFIG;
    const halfW = this.viewW / 2;
    this.x = this.viewW >= world.w
      ? world.w / 2
      : Math.min(world.w - halfW, Math.max(halfW, this.x));
    // Never scroll past the bottom of the world. Sky may extend above it (more in photo mode).
    const bottom = world.h - this.viewH / 2;
    const topLimit = this.photoMode ? horizon - 140 : horizon;
    this.y = Math.min(bottom, Math.max(Math.min(topLimit, bottom), this.y));
  }

  // Top-left of the view in whole art pixels, so sprites never shimmer.
  get left() { return Math.round(this.x - this.viewW / 2); }
  get top() { return Math.round(this.y - this.viewH / 2); }
}
