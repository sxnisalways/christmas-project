// Christmas Tree Decoration modal with live pixel-art preview and category tabs
// (Phase 3 Step 1). Keeps the exact 164x196 tree silhouette and updates the real
// village tree on confirmation.
import { createModal } from './modal.js';
import { createSurface, createRng, outline } from '../art/painter.js';
import { PAL } from '../art/palette.js';
import { decorateGiantTree, paintTreeOptionIcon } from '../art/trees.js';
import { DEFAULT_TREE, TREE_CATEGORIES } from '../world/decorations.js';
import {
  MAX_WISH_MESSAGE,
  WISH_ALIASES,
  clampWishMessage,
  clampWishRecipient,
  sanitizeWishMessage,
  sanitizeWishOrnament,
} from '../net/community.js';
import { checkTextSafety, UNSAFE_TEXT_NOTICE } from '../net/profanity.js';

const MARGIN = 6;

const WISH_IDEAS = [
  'ปี 2026 เหนื่อยหน่อยนะ ปี 2027 ขอให้เงินเข้าไม่หยุด งานเบาลง และนอนครบ 8 ชม.!',
  'คูปองเลี้ยงชานมไข่มุก 1 แก้ว ทักมารับสิทธิ์ได้หลังคริสต์มาสเลย 🧋',
  'คูปองเลี้ยงชาบู 1 มื้อ (ยกเว้นวันที่เราเงินเดือนยังไม่เข้า 😆)',
  'ขอให้ปี 2027 ไม่มีเรื่องให้ปวดหลัง ไม่ติดเดดไลน์ และได้คิวร้านอร่อยตลอด!',
  'ฝากเพลงฤดูหนาวไว้ในใจ ปีนี้ขอบคุณที่ยังอยู่คุยกันเสมอนะ 🎶',
  'ซานต้าคะ ปีนี้หนูเป็นเด็กดี... ขอโบนัสหนักๆ กับทริปเที่ยวญี่ปุ่นสักรอบนะคะ!',
  'ขอให้คนที่อ่านการ์ดใบนี้เจอแต่คนน่ารักและข่าวดีๆ ตลอดทั้งปีเลย ✨',
  'ปี 2026 สอนอะไรเราเยอะมาก ปี 2027 ขอให้ใจดีกับตัวเองเยอะๆ นะ',
  'สุ่มมาเจอคำอวยพรนี้ แปลว่าปีหน้าคุณจะโชคดีเรื่องความรักและงานสุดๆ!',
  'ปีใหม่นี้ขอให้ลืมคนเก่าได้สักที แล้วเจอคนที่พากินของอร่อยทุกวัน 🍜',
  'ขอบคุณที่ผ่านปีนี้มาด้วยกันนะ ส่งกอดอุ่นๆ ข้ามลมหนาวให้จากหมู่บ้านหิมะ 🤗',
  'ปี 2027 ขอให้ตื่นเช้ามาแล้วสดใส กาแฟอร่อย และไม่มีใครตามงานวันหยุด!',
  'อยากชวนไปดูไฟคริสต์มาสด้วยกันสักครั้ง ถ้าไม่ว่างก็เจอกันในหมู่บ้านนี้ก่อนนะ 🎄',
  'ขอให้สิ่งที่อธิษฐานไว้ตอนฝนดาวตกค่อยๆ เป็นจริงทีละข้อในปีหน้าเลย 💫',
];

const ORNAMENT_OPTIONS = [
  { id: 'star', label: 'ดาว' },
  { id: 'bell', label: 'ระฆัง' },
  { id: 'gift', label: 'ของขวัญ' },
  { id: 'flake', label: 'เกล็ดหิมะ' },
  { id: 'bauble', label: 'ลูกบอล' },
  { id: 'heart', label: 'หัวใจ' },
];
const ORNAMENT_MAP = new Map(ORNAMENT_OPTIONS.map((o) => [o.id, o]));

// 24 deterministic branch coordinates inside the 164x196 giant pine canopy
// (measured against TIERS in src/art/trees.js, centre x=82, base y=186).
const BRANCH_SLOTS = [
  [72, 57], [93, 55],
  [61, 76], [82, 72], [103, 77],
  [49, 97], [71, 93], [94, 96], [112, 95],
  [38, 118], [59, 115], [82, 119], [105, 114], [126, 119],
  [28, 141], [52, 137], [77, 142], [101, 136], [127, 141],
  [36, 160], [60, 158], [84, 162], [108, 158], [134, 160],
];

const ornamentIconCache = new Map();

// Crisp 18x18 pixel-art icons used on the Wish Tree stage, Gift Tag reader, and selector.
export function paintWishOrnamentIcon(ornamentId) {
  const id = ORNAMENT_MAP.has(ornamentId) ? ornamentId : 'star';
  if (ornamentIconCache.has(id)) return ornamentIconCache.get(id);

  const s = createSurface(18, 18);
  const cx = 9;
  const cy = 9;
  if (id === 'star') {
    const pts = Array.from({ length: 10 }, (_, n) => {
      const r = n % 2 ? 3.2 : 7.1;
      const a = -Math.PI / 2 + n * Math.PI / 5;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    s.poly(pts, PAL.goldDark);
    const inner = Array.from({ length: 10 }, (_, n) => {
      const r = n % 2 ? 2.5 : 6;
      const a = -Math.PI / 2 + n * Math.PI / 5;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    s.poly(inner, PAL.gold);
    s.rect(8, 7, 2, 3, PAL.warmHi);
    s.px(8, 6, PAL.white);
    s.px(9, 8, PAL.white);
  } else if (id === 'bell') {
    // Little red bow cap
    s.rect(7, 2, 4, 2, PAL.red);
    s.px(6, 3, PAL.redHi);
    s.px(11, 3, PAL.redDark);
    // Bell body
    s.poly([[7, 5], [11, 5], [13, 12], [5, 12]], PAL.gold);
    s.rect(4, 12, 10, 2, PAL.goldDark);
    s.rect(5, 11, 8, 2, PAL.gold);
    s.rect(6, 6, 2, 5, PAL.warmHi);
    s.px(7, 5, PAL.white);
    // Clapper
    s.rect(8, 14, 2, 2, PAL.goldDark);
    s.px(8, 14, PAL.warmHi);
  } else if (id === 'gift') {
    // Ribbon bow on top
    s.rect(6, 3, 2, 2, PAL.gold);
    s.rect(10, 3, 2, 2, PAL.gold);
    s.rect(8, 4, 2, 2, PAL.warmHi);
    // Box body
    s.rect(4, 6, 10, 9, PAL.red);
    s.rect(4, 6, 4, 9, PAL.redHi);
    s.rect(12, 6, 2, 9, PAL.redDark);
    // Lid lip
    s.rect(3, 6, 12, 3, PAL.red);
    s.rect(3, 6, 5, 2, PAL.redHi);
    // Gold ribbon cross
    s.rect(8, 6, 2, 9, PAL.gold);
    s.rect(3, 10, 12, 2, PAL.gold);
    s.px(8, 6, PAL.warmHi);
    s.px(8, 10, PAL.white);
  } else if (id === 'flake') {
    s.rect(8, 2, 2, 14, '#70c8ff');
    s.rect(2, 8, 14, 2, '#70c8ff');
    s.line(4, 4, 14, 14, '#8ef2ff', 1);
    s.line(14, 4, 4, 14, '#8ef2ff', 1);
    s.px(6, 3, '#e4fbff');
    s.px(11, 3, '#e4fbff');
    s.px(6, 14, '#e4fbff');
    s.px(11, 14, '#e4fbff');
    s.px(3, 6, '#e4fbff');
    s.px(3, 11, '#e4fbff');
    s.px(14, 6, '#e4fbff');
    s.px(14, 11, '#e4fbff');
    s.rect(7, 7, 4, 4, '#e4fbff');
    s.rect(8, 8, 2, 2, PAL.white);
  } else if (id === 'bauble') {
    // Gold hanger cap
    s.rect(7, 2, 4, 3, PAL.gold);
    s.px(8, 2, PAL.warmHi);
    // Ruby sphere
    s.ellipse(cx, 10, 5.2, 5.2, PAL.redDark);
    s.ellipse(cx, 10, 4.4, 4.4, PAL.red);
    // Diagonal festive stripe
    s.line(5, 11, 13, 8, PAL.gold, 1);
    s.line(6, 12, 12, 9, PAL.warmHi, 1);
    // Shine highlight
    s.rect(6, 7, 2, 2, PAL.white);
    s.px(7, 6, '#ffe8eb');
  } else if (id === 'heart') {
    s.ellipse(6, 7, 3.2, 3.2, PAL.red);
    s.ellipse(12, 7, 3.2, 3.2, PAL.redDark);
    s.poly([[3, 8], [15, 8], [9, 15]], PAL.red);
    s.poly([[9, 8], [15, 8], [9, 15]], PAL.redDark);
    s.rect(5, 6, 2, 2, '#f6a5c0');
    s.px(6, 5, PAL.white);
  }

  outline(s.canvas, [18, 12, 36]);
  ornamentIconCache.set(id, s.canvas);
  return s.canvas;
}

function makeOrnamentCanvas(ornamentId, className) {
  const c = document.createElement('canvas');
  c.className = className;
  c.width = 18;
  c.height = 18;
  c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(paintWishOrnamentIcon(ornamentId), 0, 0);
  return c;
}

function createStageSnow(w, h, count = 22) {
  const rng = createRng(20261225);
  return Array.from({ length: count }, () => ({
    x: rng() * w,
    y: rng() * h,
    speed: 10 + rng() * 14,
    drift: (rng() - 0.5) * 6,
    phase: rng() * Math.PI * 2,
    size: rng() < 0.25 ? 2 : 1,
    alpha: 0.45 + rng() * 0.45,
  }));
}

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
  onOpenShare = null,
} = {}) {
  const modeTabs = Array.from(root.querySelectorAll('[data-tree-mode]'));
  const wishPanels = Array.from(root.querySelectorAll('[data-tree-panel="wish"]'));
  const decoPanels = Array.from(root.querySelectorAll('[data-tree-panel="deco"]'));

  // Shared Wish Tree elements
  const wishStageEl = root.querySelector('[data-wish-stage]');
  const wishStageCanvas = root.querySelector('[data-wish-stage-canvas]');
  const wishCountEl = root.querySelector('[data-wish-count]');
  const wishHintEl = root.querySelector('[data-wish-hint]');
  const wishOverflowEl = root.querySelector('[data-wish-overflow]');
  const wishRandomBtn = root.querySelector('[data-wish-random]');
  const wishRefreshBtn = root.querySelector('[data-wish-refresh]');
  const wishShareBtn = root.querySelector('[data-wish-share]');
  const wishReaderEl = root.querySelector('[data-wish-reader]');
  const wishNavEl = root.querySelector('[data-wish-nav]');
  const wishPrevBtn = root.querySelector('[data-wish-prev]');
  const wishNextBtn = root.querySelector('[data-wish-next]');
  const wishIndexEl = root.querySelector('[data-wish-index]');
  const wishReactionsEl = root.querySelector('[data-wish-reactions]');
  const wishReactBtns = Array.from(root.querySelectorAll('[data-wish-react]'));
  const wishGridEl = root.querySelector('[data-wish-grid]');
  const wishToggleBtn = root.querySelector('[data-wish-toggle]');
  const wishFormEl = root.querySelector('[data-wish-form]');
  const wishOrnamentsEl = root.querySelector('[data-wish-ornaments]');
  const wishAnonCheck = root.querySelector('[data-wish-anon]');
  const wishAliasRerollBtn = root.querySelector('[data-wish-alias-reroll]');
  const wishAnonPreviewEl = root.querySelector('[data-wish-anon-preview]');
  const wishRecipientInput = root.querySelector('[data-wish-recipient]');
  const wishMessageInput = root.querySelector('[data-wish-message]');
  const wishMsgCountEl = root.querySelector('[data-wish-msg-count]');
  const wishIdeaBtn = root.querySelector('[data-wish-idea-btn]');
  const wishIdeaConfirmEl = root.querySelector('[data-wish-idea-confirm]');
  const wishIdeaYesBtn = root.querySelector('[data-wish-idea-yes]');
  const wishIdeaNoBtn = root.querySelector('[data-wish-idea-no]');
  const wishStatusEl = root.querySelector('[data-wish-status]');
  const wishSubmitBtn = root.querySelector('[data-wish-submit]');
  const wishCancelBtn = root.querySelector('[data-wish-cancel]');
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
  if (wishStageCanvas) {
    wishStageCanvas.width = W;
    wishStageCanvas.height = H;
  }
  const backdrop = paintBackdrop(W, H);
  const stageSnow = createStageSnow(W, H, 22);

  let activeMode = 'wish';
  let currentCat = TREE_CATEGORIES[0];
  let draft = { ...DEFAULT_TREE };
  let previewArt = decorateGiantTree(scene.treeBase, draft);
  let wishTreeArt = decorateGiantTree(scene.treeBase, getConfig ? getConfig() : DEFAULT_TREE);
  let clock = 0;

  // Wish Tree state
  let wishes = [];
  let reactionMap = {};
  let selectedWishId = null;
  let selectedOrnament = 'star';
  let anonEnabled = false;
  let anonAlias = WISH_ALIASES[0];
  let pendingIdea = '';
  let lastIdea = '';
  let loadingWishes = false;
  let savingWish = false;
  let wishError = '';
  let formPrefilled = false;
  let formOpen = false;
  let sparkles = []; // { x, y, vx, vy, age, life, color, size }
  const slotByUserId = new Map(); // userId -> [x, y] in stage canvas px

  const pickRandomAlias = (exclude = '') => {
    const pool = WISH_ALIASES.length > 1 ? WISH_ALIASES.filter((a) => a !== exclude) : WISH_ALIASES;
    return pool[Math.floor(Math.random() * pool.length)] || WISH_ALIASES[0];
  };

  const pickRandomIdea = () => {
    const pool = WISH_IDEAS.length > 1 ? WISH_IDEAS.filter((t) => t !== lastIdea) : WISH_IDEAS;
    const picked = pool[Math.floor(Math.random() * pool.length)] || WISH_IDEAS[0];
    lastIdea = picked;
    return picked;
  };

  function syncAnonUi() {
    if (wishAnonCheck) wishAnonCheck.checked = anonEnabled;
    if (wishAliasRerollBtn) wishAliasRerollBtn.hidden = !anonEnabled;
    if (wishAnonPreviewEl) {
      wishAnonPreviewEl.hidden = !anonEnabled;
      if (anonEnabled) wishAnonPreviewEl.textContent = `ส่งในนาม: ${anonAlias}`;
    }
  }

  function hideIdeaConfirm() {
    pendingIdea = '';
    if (wishIdeaConfirmEl) wishIdeaConfirmEl.hidden = true;
  }

  function applyIdea(text) {
    if (!wishMessageInput) return;
    wishMessageInput.value = clampWishMessage(text);
    syncWishCounter();
    hideIdeaConfirm();
    wishMessageInput.focus({ preventScroll: true });
  }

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

  function setFormOpen(nextOpen) {
    formOpen = Boolean(nextOpen);
    if (!formOpen) hideIdeaConfirm();
    if (wishFormEl) wishFormEl.hidden = !formOpen;
    if (wishToggleBtn) {
      wishToggleBtn.setAttribute('aria-expanded', String(formOpen));
      wishToggleBtn.hidden = formOpen;
    }
    if (formOpen && wishMessageInput) {
      requestAnimationFrame(() => wishMessageInput.focus({ preventScroll: true }));
    }
  }

  function spawnSparkles(x, y, { count = 14, color = PAL.warmHi } = {}) {
    if (still || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const colors = [PAL.white, PAL.warmHi, PAL.gold, color];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 16 + Math.random() * 28;
      sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 8,
        age: 0,
        life: 0.45 + Math.random() * 0.45,
        color: colors[i % colors.length],
        size: i % 3 === 0 ? 3 : 2,
      });
    }
  }

  function spawnSparklesForWish(userId, count = 16) {
    const pt = slotByUserId.get(userId);
    if (pt) spawnSparkles(pt[0], pt[1], { count });
    else spawnSparkles(W / 2, H * 0.52, { count });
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
      btn.title = opt.label;
      btn.append(makeOrnamentCanvas(opt.id, 'wish-orn-px'));
      btn.addEventListener('click', () => {
        selectedOrnament = opt.id;
        renderOrnamentButtons();
      });
      wishOrnamentsEl.append(btn);
    }
  }

  function renderReactions(wish) {
    if (!wishReactionsEl) return;
    if (!wish) {
      wishReactionsEl.hidden = true;
      return;
    }
    wishReactionsEl.hidden = false;
    const entry = reactionMap[wish.userId] || { heart: 0, tree: 0, sparkle: 0, mine: {} };
    for (const btn of wishReactBtns) {
      const emoji = btn.dataset.wishReact;
      const active = Boolean(entry.mine && entry.mine[emoji]);
      const count = Math.max(0, Number(entry[emoji]) || 0);
      btn.setAttribute('aria-pressed', String(active));
      const countEl = btn.querySelector(`[data-react-count="${emoji}"]`);
      if (countEl) countEl.textContent = String(count);
    }
  }

  function renderReader(slideDir = 0) {
    if (!wishReaderEl) return;
    wishReaderEl.textContent = '';
    const idx = wishes.findIndex((w) => w.userId === selectedWishId);
    const wish = idx >= 0 ? wishes[idx] : null;
    if (wishNavEl) {
      wishNavEl.hidden = wishes.length < 1;
      if (wishIndexEl) wishIndexEl.textContent = wish ? `${idx + 1} / ${wishes.length}` : '0 / 0';
      const disableNav = wishes.length < 2;
      if (wishPrevBtn) wishPrevBtn.disabled = disableNav;
      if (wishNextBtn) wishNextBtn.disabled = disableNav;
    }
    if (!wish) {
      const p = document.createElement('p');
      p.className = 'wish-reader-empty';
      p.textContent = loadingWishes
        ? 'กำลังโหลดคำอวยพรบนต้นคริสต์มาส...'
        : wishError
          ? wishError
          : 'แตะของประดับบนต้นไม้เพื่ออ่านคำอวยพร หรือแขวนคำอวยพรของคุณเองได้เลย';
      wishReaderEl.append(p);
      renderReactions(null);
      return;
    }
    const head = document.createElement('div');
    head.className = 'wish-reader-head';
    const headMain = document.createElement('div');
    headMain.className = 'wish-reader-head-main';
    headMain.append(makeOrnamentCanvas(wish.ornament, 'wish-reader-icon'));
    const to = document.createElement('strong');
    to.className = 'wish-reader-to';
    to.textContent = wish.recipient ? `ถึง ${wish.recipient}` : 'คำอวยพรคริสต์มาส';
    headMain.append(to);
    head.append(headMain);

    const badge = document.createElement('span');
    badge.className = 'wish-reader-badge';
    badge.textContent = `${idx + 1} / ${wishes.length}`;
    head.append(badge);

    const msg = document.createElement('p');
    msg.className = 'wish-reader-msg';
    msg.textContent = wish.message;

    const from = document.createElement('span');
    from.className = 'wish-reader-from';
    from.textContent = `จาก ${wish.name}${isOwnWish(wish) ? ' (ของฉัน)' : ''}`;

    wishReaderEl.append(head, msg, from);
    if (slideDir && !still) {
      wishReaderEl.classList.remove('wish-card-next', 'wish-card-prev');
      void wishReaderEl.offsetWidth;
      wishReaderEl.classList.add(slideDir > 0 ? 'wish-card-next' : 'wish-card-prev');
    }
    renderReactions(wish);
  }

  function selectWish(userId, { burst = false, slideDir = 0 } = {}) {
    selectedWishId = userId;
    if (wishGridEl) {
      for (const el of wishGridEl.querySelectorAll('.wish-node')) {
        el.setAttribute('aria-pressed', String(el.dataset.wishUser === selectedWishId));
      }
    }
    if (wishOverflowEl) {
      for (const el of wishOverflowEl.querySelectorAll('.wish-overflow-chip')) {
        el.setAttribute('aria-pressed', String(el.dataset.wishUser === selectedWishId));
      }
    }
    if (burst) spawnSparklesForWish(userId, 10);
    renderReader(slideDir);
  }

  function stepWish(delta) {
    if (wishes.length < 2) return;
    const cur = wishes.findIndex((w) => w.userId === selectedWishId);
    const start = cur >= 0 ? cur : 0;
    const nextIdx = (start + delta + wishes.length) % wishes.length;
    const target = wishes[nextIdx];
    if (target) selectWish(target.userId, { burst: true, slideDir: delta >= 0 ? 1 : -1 });
  }

  function renderWishes() {
    if (wishCountEl) {
      wishCountEl.textContent = `คำอวยพร ${wishes.length} ดวง`;
    }
    const own = wishes.find(isOwnWish) || null;
    if (wishToggleBtn) {
      wishToggleBtn.textContent = own ? 'แก้ไขคำอวยพรของฉัน' : 'แขวนคำอวยพรของฉัน';
    }
    if (wishSubmitBtn) {
      wishSubmitBtn.textContent = own ? 'บันทึกคำอวยพร' : 'แขวนคำอวยพร';
    }
    if (wishDeleteBtn) {
      wishDeleteBtn.hidden = !own;
    }
    if (wishRandomBtn) {
      wishRandomBtn.disabled = wishes.length < 1;
    }
    if (own && !formPrefilled) {
      formPrefilled = true;
      selectedOrnament = sanitizeWishOrnament(own.ornament);
      const usedAlias = WISH_ALIASES.includes(own.name);
      anonEnabled = Boolean(own.anonymous || usedAlias);
      anonAlias = usedAlias ? own.name : pickRandomAlias();
      syncAnonUi();
      if (wishRecipientInput) wishRecipientInput.value = own.recipient || '';
      if (wishMessageInput) wishMessageInput.value = own.message || '';
      syncWishCounter();
      renderOrnamentButtons();
    }

    if (wishHintEl) {
      if (loadingWishes && !wishes.length) wishHintEl.textContent = 'กำลังโหลดคำอวยพรบนต้นไม้...';
      else if (wishError && !wishes.length) wishHintEl.textContent = wishError;
      else if (!wishes.length) wishHintEl.textContent = 'ยังไม่มีคำอวยพร ลองแขวนดวงแรกบนต้นไม้เลย';
      else wishHintEl.textContent = 'แตะของประดับบนต้นไม้เพื่ออ่านคำอวยพร';
    }

    slotByUserId.clear();
    if (wishGridEl) wishGridEl.textContent = '';
    if (wishOverflowEl) {
      wishOverflowEl.textContent = '';
      wishOverflowEl.hidden = true;
    }

    if (!wishes.length) {
      renderReader();
      return;
    }

    if (!selectedWishId || !wishes.some((w) => w.userId === selectedWishId)) {
      selectedWishId = wishes[0].userId;
    }

    const onTree = wishes.slice(0, BRANCH_SLOTS.length);
    const overflow = wishes.slice(BRANCH_SLOTS.length);

    if (wishGridEl) {
      onTree.forEach((wish, idx) => {
        const [tx, ty] = BRANCH_SLOTS[idx];
        const sx = tx + MARGIN;
        const sy = ty + MARGIN;
        slotByUserId.set(wish.userId, [sx, sy]);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wish-node';
        if (isOwnWish(wish)) btn.classList.add('own');
        btn.dataset.wishUser = wish.userId;
        btn.style.left = `${((sx / W) * 100).toFixed(2)}%`;
        btn.style.top = `${((sy / H) * 100).toFixed(2)}%`;
        btn.style.animationDelay = `${-((idx * 0.43) % 3.2).toFixed(2)}s`;
        btn.setAttribute('aria-pressed', String(selectedWishId === wish.userId));
        btn.setAttribute('aria-label', `อ่านคำอวยพรจาก ${wish.name}`);
        btn.title = wish.name;

        btn.append(makeOrnamentCanvas(wish.ornament, 'wish-node-icon'));
        const nameTag = document.createElement('span');
        nameTag.className = 'wish-node-name';
        nameTag.textContent = wish.name;
        btn.append(nameTag);

        btn.addEventListener('click', () => selectWish(wish.userId, { burst: true }));
        wishGridEl.append(btn);
      });
    }

    if (wishOverflowEl && overflow.length) {
      wishOverflowEl.hidden = false;
      for (const wish of overflow) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'wish-overflow-chip';
        if (isOwnWish(wish)) chip.classList.add('own');
        chip.dataset.wishUser = wish.userId;
        chip.setAttribute('aria-pressed', String(selectedWishId === wish.userId));
        chip.append(makeOrnamentCanvas(wish.ornament, 'wish-chip-icon'));
        const nm = document.createElement('span');
        nm.textContent = wish.name;
        chip.append(nm);
        chip.addEventListener('click', () => selectWish(wish.userId, { burst: false }));
        wishOverflowEl.append(chip);
      }
    }

    renderReader();
  }

  function drawWishStage() {
    if (!wishStageCanvas) return;
    const g = wishStageCanvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(backdrop, 0, 0);
    g.drawImage(wishTreeArt.image, MARGIN, MARGIN);

    // Twinkling tree bulbs with soft warm glow
    wishTreeArt.bulbs.forEach((b, n) => {
      const wave = still ? 0.5 : Math.sin(clock * 3.6 + n * 1.7);
      if (wave < -0.35) return;
      if (wave > 0.35) {
        g.fillStyle = 'rgba(255, 241, 180, 0.22)';
        g.fillRect(b.x + MARGIN - 1, b.y + MARGIN - 1, b.size + 2, b.size + 2);
      }
      g.fillStyle = b.color;
      g.fillRect(b.x + MARGIN, b.y + MARGIN, b.size, b.size);
    });

    // Gentle falling snow over the stage
    for (const f of stageSnow) {
      const fx = Math.round((f.x + (still ? 0 : Math.sin(clock * 1.1 + f.phase) * 3) + W) % W);
      const fy = Math.round(f.y);
      g.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
      g.fillRect(fx, fy, f.size, f.size);
    }

    // Sparkle burst particles when hanging or selecting a wish
    for (const sp of sparkles) {
      const t = sp.age / sp.life;
      if (t >= 1) continue;
      const alpha = Math.max(0, 1 - t);
      const x = Math.round(sp.x);
      const y = Math.round(sp.y);
      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = sp.color;
      g.fillRect(x - Math.floor(sp.size / 2), y, sp.size, 1);
      g.fillRect(x, y - Math.floor(sp.size / 2), 1, sp.size);
      g.fillStyle = PAL.white;
      g.fillRect(x, y, 1, 1);
      g.restore();
    }
  }

  function updateWishStage(dt) {
    for (const f of stageSnow) {
      f.y += f.speed * dt;
      f.x += f.drift * dt;
      if (f.y > H) {
        f.y = -2;
        f.x = (f.x + W * 1.37) % W;
      }
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.age += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 32 * dt;
      if (sp.age >= sp.life) sparkles.splice(i, 1);
    }
    drawWishStage();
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
      const [rows, rx] = await Promise.all([
        community.fetchTreeWishes({ limit: 60 }),
        typeof community.fetchWishReactions === 'function'
          ? community.fetchWishReactions().catch(() => ({}))
          : Promise.resolve({}),
      ]);
      wishes = Array.isArray(rows) ? rows : [];
      if (rx && typeof rx === 'object') reactionMap = rx;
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
    } else {
      wishTreeArt = decorateGiantTree(scene.treeBase, getConfig ? getConfig() : DEFAULT_TREE);
      drawWishStage();
    }
  }

  for (const tab of modeTabs) {
    tab.addEventListener('click', () => setMode(tab.dataset.treeMode));
  }
  for (const btn of wishReactBtns) {
    btn.addEventListener('click', async () => {
      if (!selectedWishId || !community || typeof community.toggleWishReaction !== 'function') return;
      const wishId = selectedWishId;
      const emoji = btn.dataset.wishReact;
      const prev = reactionMap[wishId]
        ? {
          heart: reactionMap[wishId].heart || 0,
          tree: reactionMap[wishId].tree || 0,
          sparkle: reactionMap[wishId].sparkle || 0,
          mine: { ...(reactionMap[wishId].mine || {}) },
        }
        : { heart: 0, tree: 0, sparkle: 0, mine: { heart: false, tree: false, sparkle: false } };
      const next = { ...prev, mine: { ...prev.mine } };
      const turningOn = !next.mine[emoji];
      next.mine[emoji] = turningOn;
      next[emoji] = Math.max(0, (Number(next[emoji]) || 0) + (turningOn ? 1 : -1));
      reactionMap[wishId] = next;
      const currentWish = wishes.find((w) => w.userId === wishId) || null;
      renderReactions(currentWish);
      if (turningOn) spawnSparklesForWish(wishId, 12);
      try {
        const res = await community.toggleWishReaction(wishId, emoji);
        if (!res || !res.ok) {
          reactionMap[wishId] = prev;
          renderReactions(wishes.find((w) => w.userId === selectedWishId) || null);
        }
      } catch {
        reactionMap[wishId] = prev;
        renderReactions(wishes.find((w) => w.userId === selectedWishId) || null);
      }
    });
  }
  if (wishRefreshBtn) {
    wishRefreshBtn.addEventListener('click', () => refreshWishes());
  }
  if (wishShareBtn) {
    wishShareBtn.addEventListener('click', () => {
      if (onOpenShare) {
        onOpenShare({ wish: wishes.find(isOwnWish) || null, wishCount: wishes.length });
      }
    });
  }
  if (wishPrevBtn) wishPrevBtn.addEventListener('click', () => stepWish(-1));
  if (wishNextBtn) wishNextBtn.addEventListener('click', () => stepWish(1));
  if (wishReaderEl) {
    let swipeStartX = 0;
    let swipeStartY = 0;
    let trackingSwipe = false;
    wishReaderEl.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
      trackingSwipe = true;
    }, { passive: true });
    wishReaderEl.addEventListener('touchend', (e) => {
      if (!trackingSwipe || !e.changedTouches || !e.changedTouches.length) return;
      trackingSwipe = false;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 36) {
        stepWish(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
    wishReaderEl.addEventListener('touchcancel', () => { trackingSwipe = false; }, { passive: true });
  }
  if (wishRandomBtn) {
    wishRandomBtn.addEventListener('click', () => {
      if (!wishes.length) return;
      const candidates = wishes.length > 1 ? wishes.filter((w) => w.userId !== selectedWishId) : wishes;
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick) selectWish(pick.userId, { burst: true, slideDir: 1 });
    });
  }
  if (wishAnonCheck) {
    wishAnonCheck.addEventListener('change', () => {
      anonEnabled = Boolean(wishAnonCheck.checked);
      if (anonEnabled && !WISH_ALIASES.includes(anonAlias)) {
        anonAlias = pickRandomAlias();
      } else if (anonEnabled) {
        anonAlias = pickRandomAlias();
      }
      syncAnonUi();
    });
  }
  if (wishAliasRerollBtn) {
    wishAliasRerollBtn.addEventListener('click', () => {
      anonAlias = pickRandomAlias(anonAlias);
      syncAnonUi();
    });
  }
  if (wishIdeaBtn) {
    wishIdeaBtn.addEventListener('click', () => {
      const idea = pickRandomIdea();
      const hasText = Boolean(wishMessageInput && wishMessageInput.value.trim());
      if (!hasText) {
        applyIdea(idea);
      } else {
        pendingIdea = idea;
        if (wishIdeaConfirmEl) wishIdeaConfirmEl.hidden = false;
      }
    });
  }
  if (wishIdeaYesBtn) {
    wishIdeaYesBtn.addEventListener('click', () => {
      if (pendingIdea) applyIdea(pendingIdea);
      else hideIdeaConfirm();
    });
  }
  if (wishIdeaNoBtn) {
    wishIdeaNoBtn.addEventListener('click', hideIdeaConfirm);
  }
  if (wishToggleBtn) {
    wishToggleBtn.addEventListener('click', () => {
      setWishStatus('');
      setFormOpen(true);
    });
  }
  if (wishCancelBtn) {
    wishCancelBtn.addEventListener('click', () => {
      setWishStatus('');
      setFormOpen(false);
    });
  }
  if (wishRecipientInput) {
    wishRecipientInput.addEventListener('input', () => {
      const clamped = clampWishRecipient(wishRecipientInput.value);
      if (wishRecipientInput.value !== clamped) wishRecipientInput.value = clamped;
    });
  }
  if (wishMessageInput) {
    wishMessageInput.addEventListener('input', () => {
      hideIdeaConfirm();
      syncWishCounter();
    });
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
      if (!checkTextSafety(recipient).ok || !checkTextSafety(message).ok) {
        setWishStatus(UNSAFE_TEXT_NOTICE, true);
        return;
      }
      const authorNickname = anonEnabled ? anonAlias : null;
      savingWish = true;
      if (wishSubmitBtn) wishSubmitBtn.disabled = true;
      setWishStatus('กำลังแขวนคำอวยพร...');
      try {
        const res = await community.publishTreeWish({
          ornament: selectedOrnament,
          recipient,
          message,
          nickname: authorNickname,
        });
        if (!res || !res.ok) {
          setWishStatus('แขวนคำอวยพรไม่สำเร็จ ลองอีกครั้งนะ', true);
          return;
        }
        const saved = res.wish || {
          userId: community.userId || 'local-self',
          name: authorNickname || (getPlayerName ? getPlayerName() : 'You'),
          anonymous: Boolean(authorNickname),
          ornament: selectedOrnament,
          recipient,
          message,
          updatedAt: new Date().toISOString(),
        };
        selectedWishId = saved.userId;
        wishes = [saved, ...wishes.filter((w) => !isOwnWish(w))];
        formPrefilled = true;
        renderWishes();
        setFormOpen(false);
        spawnSparklesForWish(saved.userId, 20);
        drawWishStage();
        setWishStatus(res.source === 'local'
          ? 'บันทึกคำอวยพรไว้ในเครื่องแล้ว'
          : 'แขวนคำอวยพรบนต้นไม้แล้ว');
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
        anonEnabled = false;
        syncAnonUi();
        hideIdeaConfirm();
        if (wishRecipientInput) wishRecipientInput.value = '';
        if (wishMessageInput) wishMessageInput.value = '';
        syncWishCounter();
        renderWishes();
        setFormOpen(false);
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
  syncAnonUi();
  syncWishCounter();
  if (wishStageEl) drawWishStage();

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

  const modal = createModal(root, { scroller: root.querySelector('.wish-side-col') || gridEl });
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
    wishTreeArt = decorateGiantTree(scene.treeBase, finalConfig);
    modal.close();
    if (onSave) onSave(finalConfig);
  });

  window.addEventListener('resize', fit);

  function open({ mode = 'wish', openForm = false } = {}) {
    const cfg = getConfig ? { ...getConfig() } : { ...DEFAULT_TREE };
    draft = cfg;
    wishTreeArt = decorateGiantTree(scene.treeBase, cfg);
    clock = 0;
    sparkles = [];
    formPrefilled = false;
    setFormOpen(Boolean(openForm));
    setWishStatus('');
    rebuildPreview();
    renderOptions();
    setMode(mode);
    modal.open();
    if (activeMode === 'deco') {
      fit();
      requestAnimationFrame(fit);
    } else if (openForm && wishMessageInput) {
      setTimeout(() => {
        if (!root.hidden && formOpen) wishMessageInput.focus({ preventScroll: true });
      }, 150);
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
      if (root.hidden || still) return;
      clock += dt;
      if (activeMode === 'deco') draw();
      else updateWishStage(dt);
    },
  };
}
