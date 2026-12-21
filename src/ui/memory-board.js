// The Memory Board window: displays the player's chosen Memory Cards (up to 6),
// with a picker to add photos from the gallery and a remove button that takes a
// photo off the board while keeping it in the gallery (Phase 2 Step 5).
import { createSurface } from '../art/painter.js';
import { drawText, textWidth } from '../art/font.js';
import { PAL } from '../art/palette.js';
import { createModal } from './modal.js';

import { compressBoardPhoto } from '../net/community.js';
import { checkTextSafety, UNSAFE_TEXT_NOTICE } from '../net/profanity.js';
import { MAX_BOARD_CAPTION, clampBoardCaption, sanitizeBoardCaption } from '../world/photos.js';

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

function makeThumbCard(item, { asButton = true, lazy = false, showCaption = false } = {}) {
  const el = document.createElement(asButton ? 'button' : 'div');
  if (asButton) el.type = 'button';
  el.className = 'mcard mcard-thumb board-card';

  const inner = document.createElement('span');
  inner.className = 'mcard-in';

  const frame = document.createElement('span');
  frame.className = 'mcard-photo';
  const img = document.createElement('img');
  if (lazy) img.loading = 'lazy';
  img.src = item.dataUrl || item.photoUrl;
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
  if (showCaption && item.caption) {
    const msg = document.createElement('span');
    msg.className = 'mcard-msg';
    msg.textContent = item.caption;
    cap.append(msg);
  }

  inner.append(frame, cap);
  el.append(inner);
  return el;
}

export function createMemoryBoard(root, {
  pickerRoot = null,
  photos = null,
  community = null,
  onBoardChange = null,
  onViewPhoto = null,
  onViewCommunityPhoto = null,
} = {}) {
  paintTitle(root.querySelector('h2 canvas'));
  const heading = root.querySelector('.board-heading');
  const syncStatus = root.querySelector('.board-sync-status');
  const grid = root.querySelector('.board-grid:not(.board-community-grid)');
  const communityTitle = root.querySelector('.board-community-title');
  const communityState = root.querySelector('.board-community-state');
  const communityGrid = root.querySelector('.board-community-grid');
  const refreshBtn = root.querySelector('[data-board-refresh]');

  const pickerGrid = pickerRoot ? pickerRoot.querySelector('.picker-grid') : null;
  const pickerTitle = pickerRoot ? pickerRoot.querySelector('#picker-title') : null;
  const pickerNote = pickerRoot ? pickerRoot.querySelector('.picker-note') : null;
  const pickerClose = pickerRoot ? pickerRoot.querySelector('[data-close]') : null;
  const pickerCaptionBox = pickerRoot ? pickerRoot.querySelector('.picker-caption-box') : null;
  const pickerCaptionInput = pickerRoot ? pickerRoot.querySelector('#board-caption-input') : null;
  const pickerCaptionCount = pickerRoot ? pickerRoot.querySelector('.picker-caption-count') : null;
  let pickerPressed = null;
  let pickerMode = 'add';
  let pickerReplacingId = null;

  let communityPosts = [];
  let loadingCommunity = false;
  let communityError = '';
  let syncSeq = 0;

  function syncPickerCounter() {
    if (!pickerCaptionInput) return '';
    const clamped = clampBoardCaption(pickerCaptionInput.value);
    if (pickerCaptionInput.value !== clamped) pickerCaptionInput.value = clamped;
    if (pickerCaptionCount) {
      pickerCaptionCount.textContent = `${Array.from(clamped).length}/${MAX_BOARD_CAPTION}`;
    }
    return clamped;
  }

  if (pickerCaptionInput) {
    pickerCaptionInput.maxLength = MAX_BOARD_CAPTION;
    pickerCaptionInput.addEventListener('input', () => {
      syncPickerCounter();
      if (pickerNote && pickerNote.classList.contains('error')) {
        pickerNote.classList.remove('error');
        pickerNote.textContent = pickerMode === 'replace'
          ? 'แก้ไขข้อความแล้วแตะรูปที่ต้องการแทนที่ (แตะรูปเดิมเพื่อแก้ข้อความได้)'
          : 'พิมพ์ข้อความ (ถ้าต้องการ) แล้วแตะรูปที่ต้องการเพิ่ม';
      }
    });
  }

  function setSyncNote(text, isError = false) {
    if (!syncStatus) return;
    syncStatus.textContent = text;
    syncStatus.hidden = !text;
    syncStatus.classList.toggle('error', isError);
  }

  async function syncPublish(photoId, caption = '') {
    if (!community || !community.isOnlineAvailable || !photos) return;
    const item = photos.get(photoId);
    if (!item) return;
    const seq = ++syncSeq;
    setSyncNote('กำลังแชร์รูปขึ้นบอร์ดหมู่บ้าน...');
    try {
      const prepared = await compressBoardPhoto(item.dataUrl);
      if (seq !== syncSeq) return;
      const res = await community.publishBoardPhoto({
        blob: prepared.blob,
        dataUrl: prepared.dataUrl,
        width: prepared.width,
        height: prepared.height,
        takenDate: item.date,
        caption: caption || item.caption || '',
      });
      if (seq !== syncSeq) return;
      if (!res || !res.ok) {
        setSyncNote('เก็บในเครื่องแล้ว แต่ยังอัปโหลดขึ้นบอร์ดชุมชนไม่สำเร็จ', true);
        return;
      }
      setSyncNote('แชร์รูปขึ้นบอร์ดหมู่บ้านแล้ว');
      await refreshCommunity();
    } catch {
      if (seq !== syncSeq) return;
      setSyncNote('เก็บในเครื่องแล้ว แต่ยังอัปโหลดขึ้นบอร์ดชุมชนไม่สำเร็จ', true);
    }
  }

  async function syncRemove() {
    if (!community || !community.isOnlineAvailable) return;
    const seq = ++syncSeq;
    setSyncNote('กำลังนำรูปออกจากบอร์ดหมู่บ้าน...');
    try {
      await community.removeBoardPhoto();
      if (seq !== syncSeq) return;
      setSyncNote('');
      await refreshCommunity();
    } catch {
      if (seq !== syncSeq) return;
      setSyncNote('นำออกจากเครื่องแล้ว แต่ยังอัปเดตบอร์ดชุมชนไม่สำเร็จ', true);
    }
  }

  function renderCommunity() {
    if (!communityGrid || !communityState) return;
    communityGrid.textContent = '';

    if (!community || community.mode === 'offline') {
      if (communityTitle) communityTitle.textContent = 'ความทรงจำของเพื่อนร่วมหมู่บ้าน';
      communityState.hidden = false;
      communityState.textContent = 'โหมดออฟไลน์ — เชื่อมต่อเซิร์ฟเวอร์ชุมชนเพื่อชมรูปที่เพื่อนร่วมหมู่บ้านแชร์ไว้ (หรือเปิด ?mock=1 เพื่อทดลอง)';
      return;
    }

    if (loadingCommunity && !communityPosts.length) {
      communityState.hidden = false;
      communityState.textContent = 'กำลังโหลดภาพความทรงจำของเพื่อนร่วมหมู่บ้าน...';
      return;
    }

    if (communityError) {
      communityState.hidden = false;
      communityState.textContent = communityError;
      return;
    }

    const selfId = community.userId;
    const visible = communityPosts.filter((p) => p.photoUrl && p.userId !== selfId);
    if (communityTitle) {
      communityTitle.textContent = `ความทรงจำของเพื่อนร่วมหมู่บ้าน (${visible.length})`;
    }

    if (!visible.length) {
      communityState.hidden = false;
      communityState.textContent = 'ยังไม่มีเพื่อนแชร์รูปบนบอร์ด ลองแชร์รูปแรกของหมู่บ้านดูนะ';
      return;
    }

    communityState.hidden = true;
    for (const post of visible) {
      const wrap = document.createElement('div');
      wrap.className = 'board-item community-board-item';
      wrap.dataset.communityUser = post.userId;

      const card = makeThumbCard(post, { asButton: true, lazy: true, showCaption: true });
      card.setAttribute('aria-label', `ดูรูปความทรงจำของ ${post.name} ${post.dateText}`);
      if (onViewCommunityPhoto) card.addEventListener('click', () => onViewCommunityPhoto(post));

      wrap.append(card);
      communityGrid.append(wrap);
    }
  }

  async function refreshCommunity() {
    if (!community || !community.isOnlineAvailable) {
      communityPosts = [];
      renderCommunity();
      return;
    }
    loadingCommunity = true;
    communityError = '';
    renderCommunity();
    try {
      communityPosts = await community.fetchBoardPosts({ limit: 50 });
    } catch {
      communityError = 'โหลดบอร์ดชุมชนไม่สำเร็จ ลองกดรีเฟรชอีกครั้งนะ';
    } finally {
      loadingCommunity = false;
      renderCommunity();
    }
  }

  function render() {
    if (!photos || !grid) return;
    const items = photos.boardList();
    if (heading) heading.textContent = `รูปของฉัน (${items.length}/${photos.boardMax})`;
    grid.textContent = '';

    for (const item of items) {
      const wrap = document.createElement('div');
      wrap.className = 'board-item';

      const card = makeThumbCard(item, { asButton: true, showCaption: true });
      card.setAttribute('aria-label', `ดูรูป ${item.name} ${item.dateText}`);
      if (onViewPhoto) card.addEventListener('click', () => onViewPhoto(item.id));

      const replaceBtn = document.createElement('button');
      replaceBtn.type = 'button';
      replaceBtn.className = 'board-replace';
      replaceBtn.setAttribute('aria-label', `เปลี่ยนรูปหรือข้อความของ ${item.name} บนบอร์ด`);
      replaceBtn.textContent = 'เปลี่ยนรูป';
      replaceBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openPicker({ mode: 'replace', replaceId: item.id, initialCaption: item.caption || '' });
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'board-remove';
      removeBtn.setAttribute('aria-label', `เอารูป ${item.name} ออกจากบอร์ด`);
      removeBtn.textContent = '\u2715';
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        photos.removeFromBoard(item.id);
        if (onBoardChange) onBoardChange();
        render();
        syncRemove();
      });

      wrap.append(card, replaceBtn, removeBtn);
      grid.append(wrap);
    }

    if (items.length < photos.boardMax) {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'board-add';
      addBtn.innerHTML = '<span class="board-add-plus" aria-hidden="true">+</span><span>เพิ่มรูป</span>';
      addBtn.addEventListener('click', () => openPicker());
      grid.append(addBtn);
    }

    renderCommunity();
  }

  function renderPicker() {
    if (!photos || !pickerGrid) return;
    const all = photos.list();
    pickerGrid.textContent = '';

    if (all.length === 0) {
      if (pickerCaptionBox) pickerCaptionBox.hidden = true;
      if (pickerNote) pickerNote.textContent = 'ยังไม่มีรูปในแกลเลอรี ลองกดปุ่มกล้องเพื่อถ่ายรูปก่อนนะ';
      return;
    }

    const isReplace = pickerMode === 'replace';
    if (pickerCaptionBox) pickerCaptionBox.hidden = false;
    if (pickerNote) {
      pickerNote.textContent = isReplace
        ? 'แก้ไขข้อความแล้วแตะรูปที่ต้องการแทนที่ (แตะรูปเดิมเพื่อแก้ข้อความได้)'
        : 'พิมพ์ข้อความ (ถ้าต้องการ) แล้วแตะรูปที่ต้องการเพิ่ม';
    }
    for (const item of all) {
      const already = photos.isOnBoard(item.id);
      const isCurrent = isReplace && item.id === pickerReplacingId;
      const card = makeThumbCard(item, { asButton: true });
      card.classList.add('picker-slot');
      if (already && !isReplace) {
        card.disabled = true;
        card.classList.add('on-board');
        const tag = document.createElement('span');
        tag.className = 'picker-tag';
        tag.textContent = 'อยู่บนบอร์ดแล้ว';
        card.append(tag);
      } else {
        if (isCurrent) {
          const tag = document.createElement('span');
          tag.className = 'picker-tag';
          tag.textContent = 'รูปปัจจุบัน';
          card.append(tag);
        }
        card.setAttribute('aria-label', isReplace
          ? `แทนที่รูปบนบอร์ดด้วยรูป ${item.name}`
          : `เพิ่มรูป ${item.name} ขึ้นบอร์ด`);
        card.addEventListener('click', () => {
          const caption = sanitizeBoardCaption(pickerCaptionInput ? pickerCaptionInput.value : '');
          if (!checkTextSafety(caption).ok) {
            if (pickerNote) {
              pickerNote.classList.add('error');
              pickerNote.textContent = UNSAFE_TEXT_NOTICE;
            }
            if (pickerCaptionInput) pickerCaptionInput.focus({ preventScroll: true });
            return;
          }
          if (isReplace) {
            photos.replaceBoardPhoto(item.id, caption);
          } else {
            photos.addToBoard(item.id, caption);
          }
          if (onBoardChange) onBoardChange();
          closePicker();
          render();
          syncPublish(item.id, caption);
        });
      }
      pickerGrid.append(card);
    }
  }

  function openPicker({ mode = 'add', replaceId = null, initialCaption = '' } = {}) {
    if (!pickerRoot) return;
    pickerMode = mode === 'replace' ? 'replace' : 'add';
    pickerReplacingId = pickerMode === 'replace' ? replaceId : null;
    if (pickerTitle) {
      pickerTitle.textContent = pickerMode === 'replace' ? 'เปลี่ยนรูปบนบอร์ด' : 'เลือกรูปขึ้นบอร์ด';
    }
    if (pickerCaptionInput) {
      pickerCaptionInput.value = pickerMode === 'replace' ? clampBoardCaption(initialCaption) : '';
    }
    if (pickerNote) pickerNote.classList.remove('error');
    syncPickerCounter();
    renderPicker();
    pickerRoot.hidden = false;
    if (pickerClose) pickerClose.focus({ preventScroll: true });
  }

  function closePicker() {
    if (!pickerRoot || pickerRoot.hidden) return;
    pickerRoot.hidden = true;
    pickerMode = 'add';
    pickerReplacingId = null;
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => refreshCommunity());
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
    onOpen() {
      setSyncNote('');
      render();
      refreshCommunity();
    },
    onClose: closePicker,
  });

  return {
    open: modal.open,
    close: modal.close,
    render,
    refreshCommunity,
    syncRemove,
    openPicker,
    closePicker,
    get isOpen() { return modal.isOpen || Boolean(pickerRoot && !pickerRoot.hidden); },
    get isPickerOpen() { return Boolean(pickerRoot && !pickerRoot.hidden); },
    get communityCount() {
      const selfId = community ? community.userId : null;
      return communityPosts.filter((p) => p.photoUrl && p.userId !== selfId).length;
    },
  };
}
