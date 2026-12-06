// Christmas Tree Decoration modal with live pixel-art preview and category tabs
// (Phase 3 Step 1). Keeps the exact 164x196 tree silhouette and updates the real
// village tree on confirmation.
import { createModal } from './modal.js';
import { createSurface, createRng } from '../art/painter.js';
import { PAL } from '../art/palette.js';
import { decorateGiantTree, paintTreeOptionIcon } from '../art/trees.js';
import { DEFAULT_TREE, TREE_CATEGORIES } from '../world/decorations.js';

const MARGIN = 6;

function paintBackdrop(w, h) {
  const s = createSurface(w, h);
  s.rect(0, 0, w, h, PAL.skyTop);
  const rng = createRng(w * h + 13);
  for (let n = 0; n < w * h / 420; n++) {
    s.px(Math.floor(rng() * w), Math.floor(rng() * h * 0.72), n % 5 ? PAL.mtFarSnow : PAL.white);
  }
  s.ellipse(w / 2, h - 9, w * 0.44, 7, PAL.snowShade);
  s.ellipse(w / 2, h - 10, w * 0.4, 5, PAL.snow);
  return s.canvas;
}

export function createTreeDecorator(root, scene, {
  still = false,
  getConfig,
  onSave,
} = {}) {
  const previewWrap = root.querySelector('.deco-preview');
  const canvas = previewWrap.querySelector('canvas');
  const tabsEl = root.querySelector('.deco-tabs');
  const gridEl = root.querySelector('.deco-options');
  const resetBtn = root.querySelector('[data-tree-reset]');
  const saveBtn = root.querySelector('[data-tree-save]');

  const W = scene.treeBase.width + MARGIN * 2;
  const H = scene.treeBase.height + MARGIN * 2;
  canvas.width = W;
  canvas.height = H;
  const backdrop = paintBackdrop(W, H);

  let currentCat = TREE_CATEGORIES[0];
  let draft = { ...DEFAULT_TREE };
  let previewArt = decorateGiantTree(scene.treeBase, draft);
  let clock = 0;

  function fit() {
    if (root.hidden) return;
    const dpr = window.devicePixelRatio || 1;
    const box = previewWrap.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const exact = Math.min(box.width / W, box.height / H) * dpr;
    const scale = (exact >= 1 ? Math.floor(exact) : exact) / dpr;
    canvas.style.width = `${W * scale}px`;
    canvas.style.height = `${H * scale}px`;
  }

  function draw() {
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(backdrop, 0, 0);
    g.drawImage(previewArt.image, MARGIN, MARGIN);
    previewArt.bulbs.forEach((b, n) => {
      if (!still && Math.sin(clock * 4 + n * 1.7) < -0.3) return;
      g.fillStyle = b.color;
      g.fillRect(b.x + MARGIN, b.y + MARGIN, b.size, b.size);
    });
  }

  function rebuildPreview() {
    previewArt = decorateGiantTree(scene.treeBase, draft);
    draw();
  }

  function renderOptions() {
    for (const tab of tabsEl.children) {
      tab.setAttribute('aria-pressed', String(tab.dataset.id === currentCat.id));
    }
    gridEl.textContent = '';
    for (const opt of currentCat.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'deco-option';
      btn.dataset.optionId = opt.id;
      btn.setAttribute('aria-pressed', String(draft[currentCat.id] === opt.id));

      const icon = document.createElement('canvas');
      icon.className = 'deco-icon';
      icon.width = 40;
      icon.height = 40;
      icon.setAttribute('aria-hidden', 'true');
      const ictx = icon.getContext('2d');
      ictx.imageSmoothingEnabled = false;
      ictx.drawImage(paintTreeOptionIcon(currentCat.id, opt.id), 0, 0);
      const label = document.createElement('span');
      label.className = 'deco-label';
      label.textContent = opt.label;
      btn.append(icon, label);

      btn.addEventListener('click', () => {
        draft = { ...draft, [currentCat.id]: opt.id };
        rebuildPreview();
        renderOptions();
      });
      gridEl.append(btn);
    }
  }

  for (const cat of TREE_CATEGORIES) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'deco-tab';
    tab.dataset.id = cat.id;
    tab.textContent = cat.label;
    tab.addEventListener('click', () => {
      currentCat = cat;
      renderOptions();
    });
    tabsEl.append(tab);
  }

  const modal = createModal(root, { scroller: gridEl });
  const randomBtn = root.querySelector('[data-tree-random]');

  resetBtn.addEventListener('click', () => {
    draft = { ...DEFAULT_TREE };
    rebuildPreview();
    renderOptions();
  });

  if (randomBtn) {
    randomBtn.addEventListener('click', () => {
      const next = {};
      for (const cat of TREE_CATEGORIES) {
        next[cat.id] = cat.options[Math.floor(Math.random() * cat.options.length)].id;
      }
      draft = next;
      rebuildPreview();
      renderOptions();
    });
  }

  saveBtn.addEventListener('click', () => {
    const finalConfig = { ...draft };
    modal.close();
    if (onSave) onSave(finalConfig);
  });

  window.addEventListener('resize', fit);

  function open() {
    draft = getConfig ? { ...getConfig() } : { ...DEFAULT_TREE };
    clock = 0;
    rebuildPreview();
    renderOptions();
    modal.open();
    fit();
    requestAnimationFrame(fit);
  }

  return {
    open,
    close: modal.close,
    get isOpen() { return modal.isOpen; },
    get draft() { return { ...draft }; },
    update(dt) {
      if (root.hidden || still) return;
      clock += dt;
      draw();
    },
  };
}
