// The Memory Board window: displays the player's chosen Memory Cards (up to 6),
// with a picker to add photos from the gallery and a remove button that takes a
// photo off the board while keeping it in the gallery (Phase 2 Step 5).
import { createSurface } from '../art/painter.js';
import { drawText, textWidth } from '../art/font.js';
import { PAL } from '../art/palette.js';
import { createModal } from './modal.js';

const TITLE = 'Memory Board';

// The title uses the same bitmap letters as the sign in the village.
function paintTitle(canvas) {
  const w = textWidth(TITLE) + 2;
  const s = createSurface(w, 11);
  drawText(s, TITLE, 2, 2, PAL.woodDeep);
  drawText(s, TITLE, 1, 1, PAL.warmHi);
  canvas.width = w;
  canvas.height = 11;
  canvas.getContext('2d').drawImage(s.canvas, 0, 0);
}

function makeThumbCard(item, { asButton = true } = {}) {
  const el = document.createElement(asButton ? 'button' : 'div');
  if (asButton) el.type = 'button';
  el.className = 'mcard mcard-thumb board-card';

  const inner = document.createElement('span');
  inner.className = 'mcard-in';

  const frame = document.createElement('span');
  frame.className = 'mcard-photo';
  const img = document.createElement('img');
  img.src = item.dataUrl;
  img.alt = '';
  frame.append(img);

  const cap = document.createElement('span');
  cap.className = 'mcard-cap';
  const nm = document.createElement('strong');
  nm.className = 'mcard-name';
  nm.textContent = item.name;
  const dt = document.createElement('span');
  dt.className = 'mcard-date';
  dt.textContent = item.dateText;
  cap.append(nm, dt);

  inner.append(frame, cap);
  el.append(inner);
  return el;
}

export function createMemoryBoard(root, {
  pickerRoot = null,
  photos = null,
  onViewPhoto = null,
} = {}) {
  paintTitle(root.querySelector('h2 canvas'));
  const heading = root.querySelector('.board-heading');
  const grid = root.querySelector('.board-grid');

  const pickerGrid = pickerRoot ? pickerRoot.querySelector('.picker-grid') : null;
  const pickerNote = pickerRoot ? pickerRoot.querySelector('.picker-note') : null;
  const pickerClose = pickerRoot ? pickerRoot.querySelector('[data-close]') : null;
  let pickerPressed = null;

  function render() {
    if (!photos || !grid) return;
    const items = photos.boardList();
    if (heading) heading.textContent = `รูปของฉัน (${items.length}/${photos.boardMax})`;
    grid.textContent = '';

    for (const item of items) {
      const wrap = document.createElement('div');
      wrap.className = 'board-item';

      const card = makeThumbCard(item, { asButton: true });
      card.setAttribute('aria-label', `ดูรูป ${item.name} ${item.dateText}`);
      if (onViewPhoto) card.addEventListener('click', () => onViewPhoto(item.id));

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'board-remove';
      removeBtn.setAttribute('aria-label', `เอารูป ${item.name} ออกจากบอร์ด`);
      removeBtn.textContent = '\u2715';
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        photos.removeFromBoard(item.id);
        render();
      });

      wrap.append(card, removeBtn);
      grid.append(wrap);
    }

    if (items.length < photos.boardMax) {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'board-add';
      addBtn.innerHTML = '<span class="board-add-plus" aria-hidden="true">+</span><span>เพิ่มรูป</span>';
      addBtn.addEventListener('click', openPicker);
      grid.append(addBtn);
    }
  }

  function renderPicker() {
    if (!photos || !pickerGrid) return;
    const all = photos.list();
    pickerGrid.textContent = '';

    if (all.length === 0) {
      if (pickerNote) pickerNote.textContent = 'ยังไม่มีรูปในแกลเลอรี ลองกดปุ่มกล้องเพื่อถ่ายรูปก่อนนะ';
      return;
    }

    if (pickerNote) pickerNote.textContent = 'แตะรูปที่ต้องการเพิ่ม';
    for (const item of all) {
      const already = photos.isOnBoard(item.id);
      const card = makeThumbCard(item, { asButton: true });
      card.classList.add('picker-slot');
      if (already) {
        card.disabled = true;
        card.classList.add('on-board');
        const tag = document.createElement('span');
        tag.className = 'picker-tag';
        tag.textContent = 'อยู่บนบอร์ดแล้ว';
        card.append(tag);
      } else {
        card.setAttribute('aria-label', `เพิ่มรูป ${item.name} ขึ้นบอร์ด`);
        card.addEventListener('click', () => {
          photos.addToBoard(item.id);
          closePicker();
          render();
        });
      }
      pickerGrid.append(card);
    }
  }

  function openPicker() {
    if (!pickerRoot) return;
    renderPicker();
    pickerRoot.hidden = false;
    if (pickerClose) pickerClose.focus({ preventScroll: true });
  }

  function closePicker() {
    if (!pickerRoot || pickerRoot.hidden) return;
    pickerRoot.hidden = true;
  }

  if (pickerRoot) {
    if (pickerClose) pickerClose.addEventListener('click', closePicker);
    pickerRoot.addEventListener('pointerdown', (e) => {
      pickerPressed = { target: e.target, x: e.clientX, y: e.clientY };
    });
    pickerRoot.addEventListener('click', (e) => {
      const started = pickerPressed;
      pickerPressed = null;
      if (e.target === pickerRoot && started && started.target === pickerRoot
        && Math.hypot(e.clientX - started.x, e.clientY - started.y) < 10) {
        closePicker();
      }
    });
    window.addEventListener('keydown', (e) => {
      if (pickerRoot.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closePicker();
      }
    }, true);
  }

  const modal = createModal(root, {
    scroller: root.querySelector('.memory-scroll'),
    onOpen: render,
    onClose: closePicker,
  });

  return {
    open: modal.open,
    close: modal.close,
    render,
    openPicker,
    closePicker,
    get isOpen() { return modal.isOpen || Boolean(pickerRoot && !pickerRoot.hidden); },
    get isPickerOpen() { return Boolean(pickerRoot && !pickerRoot.hidden); },
  };
}
