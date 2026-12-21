// Wax-sealed Christmas wish letter modal opened via `/?wish=<id>`.
import { createModal } from './modal.js';
import { censorText } from '../net/profanity.js';
import { paintWishOrnamentIcon } from './tree-decorator.js';

export function createWishLetter(root, { community = null, onReply = null } = {}) {
  if (!root) {
    return { open() {}, close() {}, get isOpen() { return false; } };
  }
  const iconWrap = root.querySelector('[data-letter-icon]');
  const toEl = root.querySelector('[data-letter-to]');
  const msgEl = root.querySelector('[data-letter-msg]');
  const fromEl = root.querySelector('[data-letter-from]');
  const reactBtns = Array.from(root.querySelectorAll('[data-letter-react]'));
  const replyBtn = root.querySelector('[data-letter-reply]');
  const strollBtn = root.querySelector('[data-letter-stroll]');

  const modal = createModal(root);
  let currentWish = null;
  let reactionEntry = { heart: 0, tree: 0, sparkle: 0, mine: { heart: false, tree: false, sparkle: false } };

  function renderReactions() {
    for (const btn of reactBtns) {
      const emoji = btn.dataset.letterReact;
      const active = Boolean(reactionEntry.mine && reactionEntry.mine[emoji]);
      const count = Math.max(0, Number(reactionEntry[emoji]) || 0);
      btn.setAttribute('aria-pressed', String(active));
      const countEl = btn.querySelector(`[data-letter-react-count="${emoji}"]`);
      if (countEl) countEl.textContent = String(count);
    }
  }

  async function loadReactions(wishId) {
    reactionEntry = { heart: 0, tree: 0, sparkle: 0, mine: { heart: false, tree: false, sparkle: false } };
    renderReactions();
    if (!community || typeof community.fetchWishReactions !== 'function' || !wishId) return;
    try {
      const map = await community.fetchWishReactions();
      if (currentWish && currentWish.userId === wishId && map && map[wishId]) {
        const entry = map[wishId];
        reactionEntry = {
          heart: Number(entry.heart) || 0,
          tree: Number(entry.tree) || 0,
          sparkle: Number(entry.sparkle) || 0,
          mine: { ...(entry.mine || {}) },
        };
        renderReactions();
      }
    } catch { /* ignore */ }
  }

  for (const btn of reactBtns) {
    btn.addEventListener('click', async () => {
      if (!currentWish || !community || typeof community.toggleWishReaction !== 'function') return;
      const wishId = currentWish.userId;
      const emoji = btn.dataset.letterReact;
      const prev = {
        heart: reactionEntry.heart,
        tree: reactionEntry.tree,
        sparkle: reactionEntry.sparkle,
        mine: { ...reactionEntry.mine },
      };
      const turningOn = !reactionEntry.mine[emoji];
      reactionEntry = {
        ...prev,
        mine: { ...prev.mine, [emoji]: turningOn },
        [emoji]: Math.max(0, (Number(prev[emoji]) || 0) + (turningOn ? 1 : -1)),
      };
      renderReactions();
      try {
        const res = await community.toggleWishReaction(wishId, emoji);
        if (!res || !res.ok) {
          reactionEntry = prev;
          renderReactions();
        }
      } catch {
        reactionEntry = prev;
        renderReactions();
      }
    });
  }

  if (replyBtn) {
    replyBtn.addEventListener('click', () => {
      modal.close();
      if (onReply) onReply(currentWish);
    });
  }
  if (strollBtn) {
    strollBtn.addEventListener('click', () => modal.close());
  }

  function open(wish) {
    if (!wish) return;
    currentWish = wish;
    if (iconWrap) {
      iconWrap.textContent = '';
      const c = document.createElement('canvas');
      c.width = 18;
      c.height = 18;
      c.className = 'wish-letter-orn-canvas';
      c.setAttribute('aria-hidden', 'true');
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(paintWishOrnamentIcon(wish.ornament || 'star'), 0, 0);
      iconWrap.append(c);
    }
    const cleanRecipient = wish.recipient ? censorText(wish.recipient) : '';
    if (toEl) {
      toEl.textContent = cleanRecipient ? `ถึง ${cleanRecipient}` : '';
      toEl.hidden = !cleanRecipient;
    }
    if (msgEl) msgEl.textContent = censorText(wish.message || '');
    if (fromEl) fromEl.textContent = `จาก ${censorText(wish.name || 'เพื่อนในหมู่บ้าน')}`;
    modal.open();
    loadReactions(wish.userId);
  }

  return {
    open,
    close: modal.close,
    get isOpen() { return modal.isOpen; },
  };
}
