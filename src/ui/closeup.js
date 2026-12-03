// A close look at one thing in the village: its own sprite, enlarged by a whole
// number, with a short burst of sparkles. Decorating is not part of this window yet.
import { createModal } from './modal.js';
import { createSurface, createRng } from '../art/painter.js';
import { PAL } from '../art/palette.js';

const MARGIN = 4;               // art pixels of night sky around the sprite
const NIGHT = PAL.skyTop;       // same colour as the frame behind it, so no edge shows
const BURST = 2.6;              // seconds of sparkling after opening
const SPARKS = 22;

function paintBackdrop(w, h) {
  const s = createSurface(w, h);
  s.rect(0, 0, w, h, NIGHT);
  const rng = createRng(w * h);
  for (let n = 0; n < w * h / 420; n++) {
    s.px(Math.floor(rng() * w), Math.floor(rng() * h * 0.75), n % 5 ? PAL.mtFarSnow : PAL.white);
  }
  // A mound of snow to stand on
  s.ellipse(w / 2, h - 9, w * 0.46, 7, PAL.snowShade);
  s.ellipse(w / 2, h - 10, w * 0.42, 5, PAL.snow);
  return s.canvas;
}

export function createCloseup(root, { still = false } = {}) {
  const canvas = root.querySelector('canvas');
  const frame = root.querySelector('.closeup-view');
  const heading = root.querySelector('h2');
  let subject = null;
  let backdrop = null;
  let sparks = [];
  let age = 0;

  const modal = createModal(root, { onClose: () => { subject = null; } });

  // Whole device pixels per art pixel, as large as the space allows.
  function fit() {
    if (!subject) return;
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.floor(Math.min(frame.clientWidth * dpr / canvas.width,
      frame.clientHeight * dpr / canvas.height)));
    canvas.style.width = `${canvas.width * k / dpr}px`;
    canvas.style.height = `${canvas.height * k / dpr}px`;
  }

  function draw() {
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(backdrop, 0, 0);
    g.drawImage(subject.image, MARGIN, MARGIN);
    subject.bulbs.forEach((b, n) => {
      if (!still && Math.sin(age * 4 + n * 1.7) < -0.3) return;
      g.fillStyle = b.color;
      g.fillRect(b.x + MARGIN, b.y + MARGIN, b.size, b.size);
    });
    for (const spark of sparks) {
      const t = still ? 0.5 : (age - spark.delay) / spark.life;
      if (t < 0 || t > 1) continue;
      const arm = t < 0.25 || t > 0.75 ? 1 : 3;
      g.fillStyle = spark.color;
      g.fillRect(spark.x - arm, spark.y, arm * 2 + 1, 1);
      g.fillRect(spark.x, spark.y - arm, 1, arm * 2 + 1);
    }
  }

  function show(title, object) {
    subject = object;
    age = 0;
    heading.textContent = title;
    canvas.width = object.image.width + MARGIN * 2;
    canvas.height = object.image.height + MARGIN * 2;
    canvas.setAttribute('aria-label', `ภาพ${title}แบบใกล้`);
    backdrop = paintBackdrop(canvas.width, canvas.height);
    sparks = Array.from({ length: still ? 8 : SPARKS }, () => ({
      x: 4 + Math.floor(Math.random() * (canvas.width - 8)),
      y: 4 + Math.floor(Math.random() * (canvas.height - MARGIN - 8)),
      delay: Math.random() * (BURST - 0.7),
      life: 0.5 + Math.random() * 0.2,
      color: Math.random() < 0.6 ? PAL.warmHi : PAL.white,
    }));
    modal.open();
    fit();
    draw();
  }

  window.addEventListener('resize', fit);

  return {
    show,
    close: modal.close,
    get isOpen() { return modal.isOpen; },
    // Called by the game loop while the window is open.
    update(dt) {
      if (!subject || still) return;
      age += dt;
      draw();
    },
  };
}
