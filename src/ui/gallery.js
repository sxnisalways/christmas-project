// Photo gallery (6 slots), full-size Memory Card viewer, PNG save-to-device,
// and delete confirmation dialog (Phase 2 Steps 3–4).
export function createGallery({
  galleryRoot,
  viewerRoot,
  confirmRoot,
  fallbackRoot = null,
  photos,
  onSavePhoto = null,
  onChange = null,
}) {
  const countBadge = galleryRoot.querySelector('.gallery-count');
  const grid = galleryRoot.querySelector('.gallery-grid');
  const closeBtn = galleryRoot.querySelector('[data-close]');

  const viewerImg = viewerRoot.querySelector('.mcard-photo img');
  const viewerName = viewerRoot.querySelector('.mcard-name');
  const viewerDate = viewerRoot.querySelector('.mcard-date');
  const viewerMsg = viewerRoot.querySelector('.mcard-viewer-msg');
  const viewerBackBtn = viewerRoot.querySelector('[data-viewer-back]');
  const viewerSaveBtn = viewerRoot.querySelector('[data-viewer-save]');
  const viewerDeleteBtn = viewerRoot.querySelector('[data-viewer-delete]');

  const confirmCancelBtn = confirmRoot.querySelector('[data-confirm-cancel]');
  const confirmDeleteBtn = confirmRoot.querySelector('[data-confirm-delete]');

  const fallbackImg = fallbackRoot ? fallbackRoot.querySelector('img') : null;
  const fallbackCloseBtn = fallbackRoot ? fallbackRoot.querySelector('[data-close]') : null;

  let currentId = null;
  let pressed = null;
  let saving = false;

  function render() {
    const items = photos.list();
    countBadge.textContent = `${items.length}/${photos.max}`;
    grid.textContent = '';

    for (let i = 0; i < photos.max; i++) {
      const item = items[i];
      if (item) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gallery-slot mcard mcard-thumb';
        btn.setAttribute('aria-label', `ดูรูป ${item.name} ${item.dateText}`);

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
        btn.append(inner);
        btn.addEventListener('click', () => openViewer(item.id));
        grid.append(btn);
      } else {
        const empty = document.createElement('div');
        empty.className = 'gallery-empty';
        empty.textContent = 'ว่าง';
        grid.append(empty);
      }
    }
  }

  function open() {
    render();
    galleryRoot.hidden = false;
    closeBtn.focus({ preventScroll: true });
  }

  function closeFallback() {
    if (fallbackRoot) fallbackRoot.hidden = true;
  }

  function close() {
    closeFallback();
    confirmRoot.hidden = true;
    viewerRoot.hidden = true;
    galleryRoot.hidden = true;
    currentId = null;
  }

  function openViewer(id) {
    const item = photos.get(id);
    if (!item) return;
    currentId = id;
    viewerImg.src = item.dataUrl;
    viewerImg.style.aspectRatio = `${item.width} / ${item.height}`;
    viewerName.textContent = item.name;
    viewerDate.textContent = item.dateText;
    if (viewerMsg) {
      const text = item.caption || '';
      viewerMsg.textContent = text;
      viewerMsg.hidden = !text;
    }
    if (viewerSaveBtn) {
      viewerSaveBtn.hidden = false;
      viewerSaveBtn.disabled = false;
      viewerSaveBtn.textContent = 'บันทึกลงเครื่อง';
    }
    if (viewerDeleteBtn) viewerDeleteBtn.hidden = false;
    viewerRoot.hidden = false;
    viewerBackBtn.focus({ preventScroll: true });
  }

  function openCommunityViewer(post) {
    if (!post || !post.photoUrl) return;
    currentId = null;
    viewerImg.src = post.photoUrl;
    viewerImg.style.aspectRatio = `${post.width || 4} / ${post.height || 3}`;
    viewerName.textContent = post.name || '';
    viewerDate.textContent = post.dateText || '';
    if (viewerMsg) {
      const text = post.caption || '';
      viewerMsg.textContent = text;
      viewerMsg.hidden = !text;
    }
    if (viewerSaveBtn) viewerSaveBtn.hidden = true;
    if (viewerDeleteBtn) viewerDeleteBtn.hidden = true;
    viewerRoot.hidden = false;
    viewerBackBtn.focus({ preventScroll: true });
  }

  function closeViewer() {
    closeFallback();
    confirmRoot.hidden = true;
    viewerRoot.hidden = true;
    currentId = null;
  }

  function openConfirm() {
    if (!currentId) return;
    confirmRoot.hidden = false;
    confirmCancelBtn.focus({ preventScroll: true });
  }

  function confirmDelete() {
    if (!currentId) return;
    photos.remove(currentId);
    closeFallback();
    confirmRoot.hidden = true;
    viewerRoot.hidden = true;
    currentId = null;
    render();
    if (onChange) onChange();
    if (!galleryRoot.hidden) closeBtn.focus({ preventScroll: true });
  }

  async function saveCurrentPhoto() {
    if (!currentId || !onSavePhoto || saving) return;
    const item = photos.get(currentId);
    if (!item) return;
    saving = true;
    if (viewerSaveBtn) {
      viewerSaveBtn.disabled = true;
      viewerSaveBtn.textContent = 'กำลังบันทึก...';
    }
    try {
      const result = await onSavePhoto(item);
      if (result && result.method === 'fallback' && fallbackRoot && fallbackImg) {
        fallbackImg.src = result.dataUrl;
        fallbackRoot.hidden = false;
        if (fallbackCloseBtn) fallbackCloseBtn.focus({ preventScroll: true });
      }
    } catch (err) {
      console.error('Failed to save photo:', err);
    } finally {
      saving = false;
      if (viewerSaveBtn) {
        viewerSaveBtn.disabled = false;
        viewerSaveBtn.textContent = 'บันทึกลงเครื่อง';
      }
    }
  }

  closeBtn.addEventListener('click', close);
  viewerBackBtn.addEventListener('click', closeViewer);
  if (viewerSaveBtn) viewerSaveBtn.addEventListener('click', saveCurrentPhoto);
  viewerDeleteBtn.addEventListener('click', openConfirm);
  if (fallbackCloseBtn) fallbackCloseBtn.addEventListener('click', closeFallback);
  confirmCancelBtn.addEventListener('click', () => {
    confirmRoot.hidden = true;
    viewerDeleteBtn.focus({ preventScroll: true });
  });
  confirmDeleteBtn.addEventListener('click', confirmDelete);

  // Allow backdrop taps to close gallery / viewer / confirm / fallback cleanly.
  const backdrops = [
    [galleryRoot, close],
    [viewerRoot, closeViewer],
    [confirmRoot, () => { confirmRoot.hidden = true; }],
  ];
  if (fallbackRoot) backdrops.push([fallbackRoot, closeFallback]);
  for (const [el, handler] of backdrops) {
    el.addEventListener('pointerdown', (e) => {
      pressed = { el, target: e.target, x: e.clientX, y: e.clientY };
    });
    el.addEventListener('click', (e) => {
      const started = pressed;
      pressed = null;
      if (e.target === el && started && started.el === el && started.target === el
        && Math.hypot(e.clientX - started.x, e.clientY - started.y) < 10) {
        handler();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (fallbackRoot && !fallbackRoot.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeFallback();
    } else if (!confirmRoot.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      confirmRoot.hidden = true;
    } else if (!viewerRoot.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeViewer();
    } else if (!galleryRoot.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  }, true);

  return {
    open,
    close,
    render,
    openViewer,
    openCommunityViewer,
    saveCurrentPhoto,
    get isOpen() {
      return !galleryRoot.hidden || !viewerRoot.hidden || !confirmRoot.hidden
        || Boolean(fallbackRoot && !fallbackRoot.hidden);
    },
    get isViewerOpen() { return !viewerRoot.hidden; },
    get isConfirmOpen() { return !confirmRoot.hidden; },
    get isFallbackOpen() { return Boolean(fallbackRoot && !fallbackRoot.hidden); },
  };
}
