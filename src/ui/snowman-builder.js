// Build Your Snowman modal with live pixel-art preview, 7 part categories,
// nickname & short message inputs (Phase 3 Step 2).
import { createModal } from './modal.js';
import { createSurface, createRng } from '../art/painter.js';
import { PAL } from '../art/palette.js';
import { makeCustomSnowman, paintSnowmanOptionIcon } from '../art/snowman.js';
import {
  DEFAULT_SNOWMAN_NAME,
  DEFAULT_SNOWMAN_PARTS,
  MAX_SNOWMAN_MESSAGE,
  MAX_SNOWMAN_NAME,
  SNOWMAN_CATEGORIES,
} from '../world/decorations.js';
import { checkTextSafety, UNSAFE_TEXT_NOTICE } from '../net/profanity.js';

const MARGIN = 6;
const W = 66 + MARGIN * 2;
const H = 90 + MARGIN * 2;

function paintBackdrop(w, h) {
  const s = createSurface(w, h);
  s.rect(0, 0, w, h, PAL.skyTop);
  const rng = createRng(w * h + 29);
  for (let n = 0; n < w * h / 220; n++) {
    s.px(Math.floor(rng() * w), Math.floor(rng() * h * 0.72), n % 5 ? PAL.mtFarSnow : PAL.white);
  }
  s.ellipse(w / 2, h - 8, w * 0.44, 6, PAL.snowShade);
  s.ellipse(w / 2, h - 9, w * 0.4, 4, PAL.snow);
  return s.canvas;
}

export function createSnowmanBuilder(root, { getData, onSave } = {}) {
  const previewWrap = root.querySelector('.snowman-canvas-box');
  const canvas = previewWrap.querySelector('canvas');
  const plaqueName = root.querySelector('.snowman-plaque strong');
  const plaqueMsg = root.querySelector('.snowman-plaque span');
  const tabsEl = root.querySelector('.deco-tabs');
  const gridEl = root.querySelector('.deco-options');
  const textBox = root.querySelector('.snowman-text-panel');
  const nameInput = textBox.querySelector('[data-snowman-name]');
  const msgInput = textBox.querySelector('[data-snowman-msg]');
  let safetyNote = textBox.querySelector('.snowman-safety-note');
  if (!safetyNote) {
    safetyNote = document.createElement('p');
    safetyNote.className = 'snowman-safety-note';
    safetyNote.hidden = true;
    textBox.append(safetyNote);
  }
  const resetBtn = root.querySelector('[data-snowman-reset]');
  const saveBtn = root.querySelector('[data-snowman-save]');

  canvas.width = W;
  canvas.height = H;
  const backdrop = paintBackdrop(W, H);

  let currentTab = SNOWMAN_CATEGORIES[0].id;
  let draft = {
    name: DEFAULT_SNOWMAN_NAME,
    message: '',
    parts: { ...DEFAULT_SNOWMAN_PARTS },
  };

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

  function syncPlaque() {
    const shownName = (draft.name || '').trim() || DEFAULT_SNOWMAN_NAME;
    const shownMsg = (draft.message || '').trim();
    plaqueName.textContent = shownName;
    plaqueMsg.textContent = shownMsg;
    plaqueMsg.hidden = !shownMsg;
  }

  function draw() {
    const art = makeCustomSnowman(draft.parts);
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(backdrop, 0, 0);
    g.drawImage(art.image, MARGIN, MARGIN);
  }

  function renderPanel() {
    for (const tab of tabsEl.children) {
      tab.setAttribute('aria-pressed', String(tab.dataset.id === currentTab));
    }
    if (currentTab === 'text') {
      gridEl.hidden = true;
      textBox.hidden = false;
      nameInput.value = draft.name;
      msgInput.value = draft.message;
      return;
    }
    textBox.hidden = true;
    gridEl.hidden = false;
    const cat = SNOWMAN_CATEGORIES.find((c) => c.id === currentTab) || SNOWMAN_CATEGORIES[0];
    gridEl.textContent = '';
    for (const opt of cat.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'deco-option';
      btn.dataset.optionId = opt.id;
      btn.setAttribute('aria-pressed', String(draft.parts[cat.id] === opt.id));

      const icon = document.createElement('canvas');
      icon.className = 'deco-icon';
      icon.width = 40;
      icon.height = 40;
      icon.setAttribute('aria-hidden', 'true');
      const ictx = icon.getContext('2d');
      ictx.imageSmoothingEnabled = false;
      ictx.drawImage(paintSnowmanOptionIcon(cat.id, opt.id), 0, 0);
      const label = document.createElement('span');
      label.className = 'deco-label';
      label.textContent = opt.label;
      btn.append(icon, label);

      btn.addEventListener('click', () => {
        draft = { ...draft, parts: { ...draft.parts, [cat.id]: opt.id } };
        draw();
        renderPanel();
      });
      gridEl.append(btn);
    }
  }

  for (const tabInfo of [...SNOWMAN_CATEGORIES, { id: 'text', label: 'ชื่อ/ข้อความ' }]) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'deco-tab';
    tab.dataset.id = tabInfo.id;
    tab.textContent = tabInfo.label;
    tab.addEventListener('click', () => {
      currentTab = tabInfo.id;
      renderPanel();
    });
    tabsEl.append(tab);
  }

  nameInput.maxLength = MAX_SNOWMAN_NAME;
  msgInput.maxLength = MAX_SNOWMAN_MESSAGE;
  nameInput.addEventListener('input', () => {
    draft.name = Array.from(nameInput.value).slice(0, MAX_SNOWMAN_NAME).join('');
    if (nameInput.value !== draft.name) nameInput.value = draft.name;
    safetyNote.hidden = true;
    syncPlaque();
  });
  msgInput.addEventListener('input', () => {
    draft.message = Array.from(msgInput.value).slice(0, MAX_SNOWMAN_MESSAGE).join('');
    if (msgInput.value !== draft.message) msgInput.value = draft.message;
    safetyNote.hidden = true;
    syncPlaque();
  });

  const modal = createModal(root, { scroller: gridEl });
  const randomBtn = root.querySelector('[data-snowman-random]');

  resetBtn.addEventListener('click', () => {
    draft = {
      name: DEFAULT_SNOWMAN_NAME,
      message: '',
      parts: { ...DEFAULT_SNOWMAN_PARTS },
    };
    draw();
    syncPlaque();
    renderPanel();
  });

  if (randomBtn) {
    randomBtn.addEventListener('click', () => {
      const parts = {};
      for (const cat of SNOWMAN_CATEGORIES) {
        parts[cat.id] = cat.options[Math.floor(Math.random() * cat.options.length)].id;
      }
      draft = { ...draft, parts };
      draw();
      renderPanel();
    });
  }

  saveBtn.addEventListener('click', () => {
    if (!checkTextSafety(draft.name).ok || !checkTextSafety(draft.message).ok) {
      currentTab = 'text';
      renderPanel();
      safetyNote.textContent = UNSAFE_TEXT_NOTICE;
      safetyNote.hidden = false;
      return;
    }
    const finalData = {
      name: draft.name,
      message: draft.message,
      parts: { ...draft.parts },
    };
    modal.close();
    if (onSave) onSave(finalData);
  });

  window.addEventListener('resize', fit);

  function open() {
    const saved = getData ? getData() : null;
    draft = saved
      ? { name: saved.name, message: saved.message, parts: { ...saved.parts } }
      : { name: DEFAULT_SNOWMAN_NAME, message: '', parts: { ...DEFAULT_SNOWMAN_PARTS } };
    safetyNote.hidden = true;
    draw();
    syncPlaque();
    renderPanel();
    modal.open();
    fit();
    requestAnimationFrame(fit);
  }

  return {
    open,
    close: modal.close,
    get isOpen() { return modal.isOpen; },
    get draft() { return { name: draft.name, message: draft.message, parts: { ...draft.parts } }; },
  };
}
