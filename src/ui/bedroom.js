// The player's bedroom and wardrobe: a full-screen HTML layer over the village.
// It sits outside #stage, so touches on it never reach the camera. It edits the
// real player object; nothing is stored, so a reload brings back the first outfit.
import { createSurface } from '../art/painter.js';
import { drawText, textWidth } from '../art/font.js';
import { paintChibi, CHIBI } from '../art/characters.js';
import { createRoom, ROOM, WARDROBE_BOX } from '../art/room.js';
import { WARDROBE, isWorn } from '../world/outfit.js';
import { PAL } from '../art/palette.js';

const TITLE = 'My Bedroom';

function paintTitle(canvas) {
  const w = textWidth(TITLE) + 2;
  const s = createSurface(w, 11);
  drawText(s, TITLE, 2, 2, PAL.woodDeep);
  drawText(s, TITLE, 1, 1, PAL.warmHi);
  canvas.width = w;
  canvas.height = 11;
  canvas.getContext('2d').drawImage(s.canvas, 0, 0);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function createBedroom(root, player, { calm = false, onOutfitChange = null, onClose = null } = {}) {
  const view = root.querySelector('.room-view');
  const canvas = view.querySelector('canvas');
  const panel = root.querySelector('.wardrobe');
  const tabs = panel.querySelector('.wardrobe-tabs');
  const grid = panel.querySelector('.wardrobe-options');
  const toggle = root.querySelector('[data-wardrobe]');
  const back = root.querySelector('[data-leave]');
  canvas.width = ROOM.w;
  canvas.height = ROOM.h;
  const g = canvas.getContext('2d');
  const drawRoom = createRoom();
  paintTitle(root.querySelector('h2 canvas'));

  let current = WARDROBE[0];
  let cards = [];
  let clock = 0;
  let pressed = null;     // see memory-board.js: ignores the click that opened us
  let returnFocus = null;

  const draw = () => drawRoom(g, player, calm ? 0 : clock);

  // Largest scale where one art pixel is a whole number of device pixels.
  function fit() {
    if (root.hidden) return;
    const dpr = window.devicePixelRatio || 1;
    const room = view.getBoundingClientRect();
    if (!room.width || !room.height) return;
    const exact = Math.min(room.width / ROOM.w, room.height / ROOM.h) * dpr;
    const scale = (exact >= 1 ? Math.floor(exact) : exact) / dpr;
    canvas.style.width = `${ROOM.w * scale}px`;
    canvas.style.height = `${ROOM.h * scale}px`;
  }

  function markWorn() {
    for (const { button, option } of cards) {
      button.setAttribute('aria-pressed', String(isWorn(player.look, option.patch)));
    }
  }

  // Each card shows the player as they would look after choosing it.
  function paintCards() {
    for (const { preview, option } of cards) {
      const ctx = preview.getContext('2d');
      ctx.clearRect(0, 0, CHIBI.w, CHIBI.h);
      ctx.drawImage(paintChibi({ ...player.look, ...option.patch }), 0, 0);
    }
  }

  function wear(option) {
    player.setLook(option.patch);
    paintCards();
    markWorn();
    draw();
    if (onOutfitChange) onOutfitChange(player.look);
  }

  function showCategory(category) {
    current = category;
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.dataset.id === category.id));
    grid.textContent = '';
    cards = category.options.map((option) => {
      const button = element('button', 'outfit-card');
      button.type = 'button';
      const preview = element('canvas');
      preview.width = CHIBI.w;
      preview.height = CHIBI.h;
      preview.setAttribute('aria-hidden', 'true');
      button.append(preview, element('span', '', option.label));
      button.addEventListener('click', (e) => { if (isReal(e)) wear(option); });
      grid.append(button);
      return { button, preview, option };
    });
    grid.scrollTop = 0;
    paintCards();
    markWorn();
  }

  function setWardrobe(open) {
    panel.hidden = !open;
    root.classList.toggle('dressing', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'เสร็จแล้ว' : 'แต่งตัว';
    if (open) showCategory(current);
    fit();
  }

  const isReal = (e) => e.detail === 0 || pressed !== null;

  for (const category of WARDROBE) {
    const tab = element('button', 'wardrobe-tab', category.label);
    tab.type = 'button';
    tab.dataset.id = category.id;
    tab.addEventListener('click', (e) => { if (isReal(e)) showCategory(category); });
    tabs.append(tab);
  }
  const randBtn = element('button', 'wardrobe-tab wardrobe-rand', 'สุ่มชุด');
  randBtn.type = 'button';
  randBtn.addEventListener('click', (e) => {
    if (!isReal(e)) return;
    const pick = (id) => {
      const cat = WARDROBE.find((c) => c.id === id);
      return cat.options[Math.floor(Math.random() * cat.options.length)].patch;
    };
    const patch = Object.assign({}, ...['hat', 'coat', 'scarf', 'legs', 'style', 'hair', 'acc'].map(pick));
    wear({ patch });
  });
  tabs.append(randBtn);

  root.addEventListener('pointerdown', (e) => { pressed = { x: e.clientX, y: e.clientY }; }, true);
  toggle.addEventListener('click', (e) => { if (isReal(e)) setWardrobe(panel.hidden); });
  back.addEventListener('click', (e) => { if (isReal(e)) close(); });

  // Tapping the wardrobe in the room also opens the outfit window.
  const onWardrobe = (e) => {
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) * ROOM.w / box.width;
    const y = (e.clientY - box.top) * ROOM.h / box.height;
    const b = WARDROBE_BOX;
    return x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  };
  canvas.addEventListener('click', (e) => {
    if (pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 10 && onWardrobe(e)) {
      setWardrobe(true);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') canvas.style.cursor = onWardrobe(e) ? 'pointer' : '';
  });

  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 250));

  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (panel.hidden) close();
      else { setWardrobe(false); toggle.focus(); }
    } else if (e.key === 'Tab') {
      // Keep keyboard focus inside the room.
      e.preventDefault();
      const stops = Array.from(root.querySelectorAll('button')).filter((b) => b.offsetParent !== null);
      const at = stops.indexOf(document.activeElement);
      const next = at < 0 ? 0 : (at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length;
      stops[next].focus();
    }
  });

  function open({ wardrobe = false } = {}) {
    if (!root.hidden) {
      if (wardrobe && panel.hidden) setWardrobe(true);
      return;
    }
    returnFocus = document.activeElement;
    pressed = null;
    root.hidden = false;
    setWardrobe(Boolean(wardrobe));
    draw();
    toggle.focus({ preventScroll: true });
    setTimeout(() => { if (!root.hidden && !pressed) toggle.focus({ preventScroll: true }); }, 120);
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    if (returnFocus && returnFocus !== document.body && returnFocus.focus) {
      returnFocus.focus({ preventScroll: true });
    }
    if (onClose) onClose();
  }

  return {
    open,
    close,
    get isOpen() { return !root.hidden; },
    update(dt) {
      clock += dt;
      if (!calm) player.update(dt);
      draw();
    },
  };
}
