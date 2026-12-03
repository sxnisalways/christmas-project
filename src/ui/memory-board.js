// The Memory Board window: an HTML dialog drawn over the canvases (see modal.js).
import { createSurface } from '../art/painter.js';
import { drawText, textWidth } from '../art/font.js';
import { PAL } from '../art/palette.js';
import { MEMORIES } from './memories.js';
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

function fill(list) {
  for (const memory of MEMORIES) {
    const item = document.createElement('li');
    const icon = document.createElement('span');
    icon.className = 'memory-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = memory.icon;
    const body = document.createElement('div');
    const text = document.createElement('p');
    text.textContent = memory.text;
    const from = document.createElement('small');
    from.textContent = `— ${memory.from}`;
    body.append(text, from);
    item.append(icon, body);
    list.append(item);
  }
}

export function createMemoryBoard(root, options = {}) {
  paintTitle(root.querySelector('canvas'));
  fill(root.querySelector('ul'));
  return createModal(root, { ...options, scroller: root.querySelector('.memory-scroll') });
}
