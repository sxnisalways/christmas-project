// Christmas Tree Decoration modal with live pixel-art preview and category tabs
// (Phase 3 Step 1). Keeps the exact 164x196 tree silhouette and updates the real
// village tree on confirmation.
import { createModal } from './modal.js';
import { createSurface, createRng } from '../art/painter.js';
import { PAL } from '../art/palette.js';
import { decorateGiantTree, paintTreeOptionIcon } from '../art/trees.js';
import { DEFAULT_TREE, TREE_CATEGORIES } from '../world/decorations.js';
import {
  MAX_WISH_MESSAGE,
  clampWishMessage,
  clampWishRecipient,
  sanitizeWishMessage,
  sanitizeWishOrnament,
} from '../net/community.js';

const MARGIN = 6;

const ORNAMENT_OPTIONS = [
  { id: 'star', icon: '⭐', label: 'ดาว' },
  { id: 'bell', icon: '🔔', label: 'ระฆัง' },
  { id: 'gift', icon: '🎁', label: 'ของขวัญ' },
  { id: 'flake', icon: '❄️', label: 'เกล็ดหิมะ' },
  { id: 'bauble', icon: '🔴', label: 'ลูกบอล' },
  { id: 'heart', icon: '💖', label: 'หัวใจ' },
];
const ORNAMENT_MAP = new Map(ORNAMENT_OPTIONS.map((o) => [o.id, o]));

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
  community = null,
  getPlayerName = null,
  onWishPosted = null,
} = {}) {
  const modeTabs = Array.from(root.querySelectorAll('[data-tree-mode]'));
  const wishPanels = Array.from(root.querySelectorAll('[data-tree-panel="wish"]'));
  const decoPanels = Array.from(root.querySelectorAll('[data-tree-panel="deco"]'));

  // Shared Wish Tree elements
  const wishCountEl = root.querySelector('[data-wish-count]');
  const wishRefreshBtn = root.querySelector('[data-wish-refresh]');
  const wishReaderEl = root.querySelector('[data-wish-reader]');
  const wishGridEl = root.querySelector('[data-wish-grid]');
  const wishFormEl = root.querySelector('[data-wish-form]');
  const wishOrnamentsEl = root.querySelector('[data-wish-ornaments]');
  const wishRecipientInput = root.querySelector('[data-wish-recipient]');
  const wishMessageInput = root.querySelector('[data-wish-message]');
  const wishMsgCountEl = root.querySelector('[data-wish-msg-count]');
  const wishStatusEl = root.querySelector('[data-wish-status]');
  const wishSubmitBtn = root.querySelector('[data-wish-submit]');
  const wishDeleteBtn = root.querySelector('[data-wish-delete]');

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

  let activeMode = 'wish';
  let currentCat = TREE_CATEGORIES[0];
  let draft = { ...DEFAULT_TREE };
  let previewArt = decorateGiantTree(scene.treeBase, draft);
  let clock = 0;

  // Wish Tree state
  let wishes = [];
  let selectedWishId = null;
  let selectedOrnament = 'star';
  let loadingWishes = false;
  let savingWish = false;
  let wishError = '';
  let formPrefilled = false;

  const isOwnWish = (wish) => {
    if (!wish) return false;
    const selfId = community && community.userId ? community.userId : 'local-self';
    return wish.userId === selfId || wish.userId === 'local-self';
  };

  function setWishStatus(text = '', isError = false) {
    if (!wishStatusEl) return;
    wishStatusEl.textContent = text;
    wishStatusEl.hidden = !text;
    wishStatusEl.classList.toggle('error', isError);
  }

  function syncWishCounter() {
    if (!wishMessageInput) return '';
    const clamped = clampWishMessage(wishMessageInput.value);
    if (wishMessageInput.value !== clamped) wishMessageInput.value = clamped;
    if (wishMsgCountEl) {
      wishMsgCountEl.textContent = `${Array.from(clamped).length}/${MAX_WISH_MESSAGE}`;
    }
    return clamped;
  }

  function renderOrnamentButtons() {
    if (!wishOrnamentsEl) return;
    wishOrnamentsEl.textContent = '';
    for (const opt of ORNAMENT_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wish-orn-btn';
      btn.dataset.ornament = opt.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(selectedOrnament === opt.id));
      btn.setAttribute('aria-label', opt.label);
      btn.textContent = opt.icon;
      btn.addEventListener('click', () => {
        selectedOrnament = opt.id;
        renderOrnamentButtons();
      });
      wishOrnamentsEl.append(btn);
    }
  }

  function renderReader() {
    if (!wishReaderEl) return;
    wishReaderEl.textContent = '';
    const wish = wishes.find((w) => w.userId === selectedWishId) || null;
    if (!wish) {
      const p = document.createElement('p');
      p.className = 'wish-reader-empty';
      p.textContent = loadingWishes
        ? 'กำลังโหลดคำอวยพรบนต้นคริสต์มาส...'
        : 'แตะของประดับด้านล่างเพื่ออ่านคำอวยพร หรือแขวนคำอวยพรของคุณเองได้เลย';
      wishReaderEl.append(p);
      return;
    }
    const meta = ORNAMENT_MAP.get(wish.ornament) || ORNAMENT_OPTIONS[0];
    const head = document.createElement('div');
    head.className = 'wish-reader-head';
    const icon = document.createElement('span');
    icon.className = 'wish-reader-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = meta.icon;
    head.append(icon);
    if (wish.recipient) {
      const to = document.createElement('strong');
      to.className = 'wish-reader-to';
      to.textContent = `ถึง ${wish.recipient}`;
      head.append(to);
    } else {
      const to = document.createElement('strong');
      to.className = 'wish-reader-to';
      to.textContent = 'คำอวยพรคริสต์มาส';
      head.append(to);
    }
    const msg = document.createElement('p');
    msg.className = 'wish-reader-msg';
    msg.textContent = wish.message;
    const from = document.createElement('span');
    from.className = 'wish-reader-from';
    from.textContent = `— ${wish.name}${isOwnWish(wish) ? ' (ของฉัน)' : ''}`;
    wishReaderEl.append(head, msg, from);
  }

  function renderWishes() {
    if (wishCountEl) {
      wishCountEl.textContent = `คำอวยพรทั้งหมด ${wishes.length} ดวง`;
    }
    const own = wishes.find(isOwnWish) || null;
    if (wishSubmitBtn) {
      wishSubmitBtn.textContent = own ? 'บันทึกคำอวยพร' : 'แขวนคำอวยพร';
    }
    if (wishDeleteBtn) {
      wishDeleteBtn.hidden = !own;
    }
    if (own && !formPrefilled) {
      formPrefilled = true;
      selectedOrnament = sanitizeWishOrnament(own.ornament);
      if (wishRecipientInput) wishRecipientInput.value = own.recipient || '';
      if (wishMessageInput) wishMessageInput.value = own.message || '';
      syncWishCounter();
      renderOrnamentButtons();
    }

    if (!wishGridEl) return;
    wishGridEl.textContent = '';

    if (loadingWishes && !wishes.length) {
      const note = document.createElement('p');
      note.className = 'wish-empty';
      note.textContent = 'กำลังโหลดคำอวยพร...';
      wishGridEl.append(note);
      renderReader();
      return;
    }

    if (wishError && !wishes.length) {
      const note = document.createElement('p');
      note.className = 'wish-empty';
      note.textContent = wishError;
      wishGridEl.append(note);
      renderReader();
      return;
    }

    if (!wishes.length) {
      const note = document.createElement('p');
      note.className = 'wish-empty';
      note.textContent = 'ยังไม่มีคำอวยพรบนต้นไม้ ลองแขวนคำอวยพรดวงแรกเลย!';
      wishGridEl.append(note);
      renderReader();
      return;
    }

    if (!selectedWishId || !wishes.some((w) => w.userId === selectedWishId)) {
      selectedWishId = wishes[0].userId;
    }

    for (const wish of wishes) {
      const meta = ORNAMENT_MAP.get(wish.ornament) || ORNAMENT_OPTIONS[0];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'wish-card';
      if (isOwnWish(wish)) card.classList.add('own');
      card.dataset.wishUser = wish.userId;
      card.setAttribute('aria-pressed', String(selectedWishId === wish.userId));
      card.setAttribute('aria-label', `อ่านคำอวยพรจาก ${wish.name}`);

      const icon = document.createElement('span');
      icon.className = 'wish-card-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = meta.icon;

      const label = document.createElement('span');
      label.className = 'wish-card-name';
      label.textContent = wish.name;

      card.append(icon, label);
      card.addEventListener('click', () => {
        selectedWishId = wish.userId;
        for (const el of wishGridEl.querySelectorAll('.wish-card')) {
          el.setAttribute('aria-pressed', String(el.dataset.wishUser === selectedWishId));
        }
        renderReader();
      });
      wishGridEl.append(card);
    }

    renderReader();
  }

  async function refreshWishes() {
    if (!community || typeof community.fetchTreeWishes !== 'function') {
      renderWishes();
      return;
    }
    loadingWishes = true;
    wishError = '';
    renderWishes();
    try {
      const rows = await community.fetchTreeWishes({ limit: 60 });
      wishes = Array.isArray(rows) ? rows : [];
    } catch {
      wishError = 'โหลดคำอวยพรไม่สำเร็จ ลองกดรีเฟรชอีกครั้งนะ';
    } finally {
      loadingWishes = false;
      renderWishes();
    }
  }

  function setMode(nextMode) {
    activeMode = nextMode === 'deco' ? 'deco' : 'wish';
    for (const tab of modeTabs) {
      tab.setAttribute('aria-selected', String(tab.dataset.treeMode === activeMode));
    }
    for (const el of wishPanels) el.hidden = activeMode !== 'wish';
    for (const el of decoPanels) el.hidden = activeMode !== 'deco';
    if (activeMode === 'deco') {
      fit();
      draw();
      requestAnimationFrame(fit);
    }
  }

  for (const tab of modeTabs) {
    tab.addEventListener('click', () => setMode(tab.dataset.treeMode));
  }
  if (wishRefreshBtn) {
    wishRefreshBtn.addEventListener('click', () => refreshWishes());
  }
  if (wishRecipientInput) {
    wishRecipientInput.addEventListener('input', () => {
      const clamped = clampWishRecipient(wishRecipientInput.value);
      if (wishRecipientInput.value !== clamped) wishRecipientInput.value = clamped;
    });
  }
  if (wishMessageInput) {
    wishMessageInput.addEventListener('input', syncWishCounter);
  }
  if (wishFormEl) {
    wishFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (savingWish || !community || typeof community.publishTreeWish !== 'function') return;
      const recipient = wishRecipientInput ? clampWishRecipient(wishRecipientInput.value) : '';
      const message = wishMessageInput ? sanitizeWishMessage(wishMessageInput.value) : '';
      if (!message) {
        setWishStatus('กรุณาพิมพ์คำอวยพรก่อนแขวนนะ', true);
        if (wishMessageInput) wishMessageInput.focus({ preventScroll: true });
        return;
      }
      savingWish = true;
      if (wishSubmitBtn) wishSubmitBtn.disabled = true;
      setWishStatus('กำลังแขวนคำอวยพร...');
      try {
        const res = await community.publishTreeWish({
          ornament: selectedOrnament,
          recipient,
          message,
        });
        if (!res || !res.ok) {
          setWishStatus('แขวนคำอวยพรไม่สำเร็จ ลองอีกครั้งนะ', true);
          return;
        }
        const saved = res.wish || {
          userId: community.userId || 'local-self',
          name: getPlayerName ? getPlayerName() : 'You',
          ornament: selectedOrnament,
          recipient,
          message,
          updatedAt: new Date().toISOString(),
        };
        selectedWishId = saved.userId;
        wishes = [saved, ...wishes.filter((w) => !isOwnWish(w))];
        formPrefilled = true;
        renderWishes();
        setWishStatus(res.source === 'local'
          ? 'บันทึกคำอวยพรไว้ในเครื่องแล้ว'
          : 'แขวนคำอวยพรบนต้นไม้แล้ว ✨');
        if (onWishPosted) onWishPosted(saved);
      } catch {
        setWishStatus('แขวนคำอวยพรไม่สำเร็จ ลองอีกครั้งนะ', true);
      } finally {
        savingWish = false;
        if (wishSubmitBtn) wishSubmitBtn.disabled = false;
      }
    });
  }
  if (wishDeleteBtn) {
    wishDeleteBtn.addEventListener('click', async () => {
      if (savingWish || !community || typeof community.deleteTreeWish !== 'function') return;
      savingWish = true;
      wishDeleteBtn.disabled = true;
      setWishStatus('กำลังลบคำอวยพร...');
      try {
        await community.deleteTreeWish();
        wishes = wishes.filter((w) => !isOwnWish(w));
        selectedWishId = wishes.length ? wishes[0].userId : null;
        formPrefilled = false;
        if (wishRecipientInput) wishRecipientInput.value = '';
        if (wishMessageInput) wishMessageInput.value = '';
        syncWishCounter();
        renderWishes();
        setWishStatus('ลบคำอวยพรของฉันแล้ว');
      } catch {
        setWishStatus('ลบคำอวยพรไม่สำเร็จ ลองอีกครั้งนะ', true);
      } finally {
        savingWish = false;
        wishDeleteBtn.disabled = false;
      }
    });
  }
  renderOrnamentButtons();
  syncWishCounter();

  function fit() {
    if (root.hidden || activeMode !== 'deco') return;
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

  const modal = createModal(root, { scroller: wishGridEl || gridEl });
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

  function open({ mode = 'wish' } = {}) {
    draft = getConfig ? { ...getConfig() } : { ...DEFAULT_TREE };
    clock = 0;
    formPrefilled = false;
    setWishStatus('');
    rebuildPreview();
    renderOptions();
    setMode(mode);
    modal.open();
    if (activeMode === 'deco') {
      fit();
      requestAnimationFrame(fit);
    }
    refreshWishes();
  }

  return {
    open,
    close: modal.close,
    setMode,
    refreshWishes,
    get isOpen() { return modal.isOpen; },
    get mode() { return activeMode; },
    get draft() { return { ...draft }; },
    get wishCount() { return wishes.length; },
    update(dt) {
      if (root.hidden || still || activeMode !== 'deco') return;
      clock += dt;
      draw();
    },
  };
}
