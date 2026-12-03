// Photo gallery (6 slots), full-size Memory Card viewer, and delete confirmation
// dialog (Phase 2 Step 3). Save-to-device PNG export is added in Step 4.
export function createGallery({
  galleryRoot,
  viewerRoot,
  confirmRoot,
  photos,
  onChange = null,
}) {
  const countBadge = galleryRoot.querySelector('.gallery-count');
  const grid = galleryRoot.querySelector('.gallery-grid');
  const closeBtn = galleryRoot.querySelector('[data-close]');

  const viewerImg = viewerRoot.querySelector('.mcard-photo img');
  const viewerName = viewerRoot.querySelector('.mcard-name');
  const viewerDate = viewerRoot.querySelector('.mcard-date');
  const viewerBackBtn = viewerRoot.querySelector('[data-viewer-back]');
  const viewerDeleteBtn = viewerRoot.querySelector('[data-viewer-delete]');

  const confirmCancelBtn = confirmRoot.querySelector('[data-confirm-cancel]');
  const confirmDeleteBtn = confirmRoot.querySelector('[data-confirm-delete]');

  let currentId = null;
  let pressed = null;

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

  function close() {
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
    viewerRoot.hidden = false;
    viewerBackBtn.focus({ preventScroll: true });
  }

  function closeViewer() {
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
    confirmRoot.hidden = true;
    viewerRoot.hidden = true;
    currentId = null;
    render();
    if (onChange) onChange();
    closeBtn.focus({ preventScroll: true });
  }

  closeBtn.addEventListener('click', close);
  viewerBackBtn.addEventListener('click', closeViewer);
  viewerDeleteBtn.addEventListener('click', openConfirm);
  confirmCancelBtn.addEventListener('click', () => {
    confirmRoot.hidden = true;
    viewerDeleteBtn.focus({ preventScroll: true });
  });
  confirmDeleteBtn.addEventListener('click', confirmDelete);

  // Allow backdrop taps to close gallery / viewer / confirm cleanly.
  for (const [el, handler] of [
    [galleryRoot, close],
    [viewerRoot, closeViewer],
    [confirmRoot, () => { confirmRoot.hidden = true; }],
  ]) {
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
    if (!confirmRoot.hidden) {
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
    get isOpen() { return !galleryRoot.hidden || !viewerRoot.hidden || !confirmRoot.hidden; },
    get isViewerOpen() { return !viewerRoot.hidden; },
    get isConfirmOpen() { return !confirmRoot.hidden; },
  };
}
