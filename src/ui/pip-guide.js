// Pip's Village Guide shortcut modal (`#pip-guide-modal`).
// Opens whenever the player taps Pip in the village.
import { createModal } from './modal.js';
import { paintChibi } from '../art/characters.js';

const PIP_FALLBACK_LOOK = {
  hair: '#6b3a2e',
  coat: '#2fa6b8',
  legs: '#3a3560',
  style: 'short',
  hat: 'santa',
  happy: true,
  scarf: '#ffd35a',
};

export function createPipGuide(root, scene, {
  onOpenTree = null,
  onOpenFortune = null,
  onOpenRink = null,
  onOpenBakery = null,
  onOpenStack = null,
  onOpenFlappy = null,
} = {}) {
  if (!root) {
    return { open() {}, close() {}, get isOpen() { return false; } };
  }
  const portraitCanvas = root.querySelector('[data-pip-guide-avatar]');
  const treeBtn = root.querySelector('[data-guide-tree]');
  const fortuneBtn = root.querySelector('[data-guide-fortune]');
  const rinkBtn = root.querySelector('[data-guide-rink]');
  const bakeryBtn = root.querySelector('[data-guide-bakery]');
  const stackBtn = root.querySelector('[data-guide-stack]');
  const flappyBtn = root.querySelector('[data-guide-flappy]');

  const modal = createModal(root);

  function paintPortrait() {
    if (!portraitCanvas) return;
    const g = portraitCanvas.getContext('2d');
    g.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
    g.imageSmoothingEnabled = false;
    const sprite = (scene && scene.pip && scene.pip.frames && scene.pip.frames.stand)
      || (scene && scene.pip && scene.pip.image)
      || paintChibi(PIP_FALLBACK_LOOK);
    const scale = Math.min(portraitCanvas.width / sprite.width, portraitCanvas.height / sprite.height);
    const w = sprite.width * scale;
    const h = sprite.height * scale;
    g.drawImage(sprite, Math.round((portraitCanvas.width - w) / 2), Math.round(portraitCanvas.height - h), w, h);
  }

  if (treeBtn) {
    treeBtn.addEventListener('click', () => {
      modal.close();
      if (onOpenTree) onOpenTree();
    });
  }
  if (fortuneBtn) {
    fortuneBtn.addEventListener('click', () => {
      modal.close();
      if (onOpenFortune) onOpenFortune();
    });
  }
  if (rinkBtn) {
    rinkBtn.addEventListener('click', () => {
      modal.close();
      if (onOpenRink) onOpenRink();
    });
  }
  if (bakeryBtn) {
    bakeryBtn.addEventListener('click', () => {
      modal.close();
      if (onOpenBakery) onOpenBakery();
    });
  }
  if (stackBtn) {
    stackBtn.addEventListener('click', () => {
      modal.close();
      if (onOpenStack) onOpenStack();
    });
  }
  if (flappyBtn) {
    flappyBtn.addEventListener('click', () => {
      modal.close();
      if (onOpenFlappy) onOpenFlappy();
    });
  }

  function open() {
    paintPortrait();
    modal.open();
  }

  return {
    open,
    close: modal.close,
    get isOpen() { return modal.isOpen; },
  };
}
