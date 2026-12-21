// Photo mode HUD, captured Memory Card preview, and full/quota prompt (Phase 2 Step 3).
import { formatThaiDate, todayIso } from '../world/storage.js';

const JPEG_QUALITY = 0.90;

export function createPhotoMode({
  hudRoot,
  previewRoot,
  fullRoot,
  controls,
  captureFrame,
  getPlayerName,
  photos,
  onOpenGallery,
  onSaved,
  onCannotSave,
}) {
  const exitBtn = hudRoot.querySelector('[data-photo-exit]');
  const shutterBtn = hudRoot.querySelector('[data-photo-shutter]');
  const namesBtn = hudRoot.querySelector('[data-photo-names]');

  const previewImg = previewRoot.querySelector('.mcard-photo img');
  const previewName = previewRoot.querySelector('.mcard-name');
  const previewDate = previewRoot.querySelector('.mcard-date');
  const retakeBtn = previewRoot.querySelector('[data-photo-retake]');
  const saveBtn = previewRoot.querySelector('[data-photo-save]');

  const fullTitle = fullRoot.querySelector('#photo-full-title');
  const fullText = fullRoot.querySelector('.photo-full-text');
  const fullBackBtn = fullRoot.querySelector('[data-photo-full-back]');
  const fullGalleryBtn = fullRoot.querySelector('[data-photo-full-gallery]');

  let active = false;
  let showNames = true;
  let draft = null; // { dataUrl, width, height, name, date, dateText }

  function syncNamesBtn() {
    if (!namesBtn) return;
    namesBtn.textContent = showNames ? 'ชื่อ: เปิด' : 'ชื่อ: ปิด';
    namesBtn.setAttribute('aria-pressed', String(showNames));
  }
  syncNamesBtn();

  function syncControls() {
    controls.classList.toggle('photo-active', active);
  }

  function open() {
    if (active) return;
    active = true;
    draft = null;
    hudRoot.hidden = false;
    previewRoot.hidden = true;
    fullRoot.hidden = true;
    syncNamesBtn();
    syncControls();
  }

  function close() {
    if (!active && previewRoot.hidden && fullRoot.hidden) return;
    active = false;
    draft = null;
    hudRoot.hidden = true;
    previewRoot.hidden = true;
    fullRoot.hidden = true;
    syncNamesBtn();
    syncControls();
  }

  function takePhoto() {
    if (!active || !previewRoot.hidden) return;
    const shotCanvas = captureFrame();
    const dataUrl = shotCanvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const date = todayIso();
    draft = {
      dataUrl,
      width: shotCanvas.width,
      height: shotCanvas.height,
      name: getPlayerName(),
      date,
      dateText: formatThaiDate(date),
    };
    previewImg.src = draft.dataUrl;
    previewImg.style.aspectRatio = `${draft.width} / ${draft.height}`;
    previewName.textContent = draft.name;
    previewDate.textContent = draft.dateText;
    hudRoot.hidden = true;
    previewRoot.hidden = false;
    saveBtn.focus({ preventScroll: true });
  }

  function retake() {
    draft = null;
    previewRoot.hidden = true;
    fullRoot.hidden = true;
    hudRoot.hidden = false;
  }

  function showFullDialog(reason) {
    if (reason === 'quota') {
      fullTitle.textContent = 'พื้นที่เก็บข้อมูลไม่พอ';
      fullText.textContent = 'รูปนี้ยังไม่ได้เก็บ ลบรูปเก่าก่อน แล้วค่อยกดเก็บ';
    } else {
      fullTitle.textContent = `แกลเลอรีเต็มแล้ว (${photos.count}/${photos.max})`;
      fullText.textContent = 'รูปนี้ยังไม่ได้เก็บ ลบรูปเก่าก่อน แล้วค่อยกดเก็บ';
    }
    fullRoot.hidden = false;
    fullGalleryBtn.focus({ preventScroll: true });
  }

  function saveDraft() {
    if (!draft) return;
    const result = photos.add(draft);
    if (result.ok) {
      close();
      if (onSaved) onSaved(result.photo);
      return;
    }
    if (result.reason === 'full' || result.reason === 'quota') {
      showFullDialog(result.reason);
    } else if (onCannotSave) {
      onCannotSave();
    }
  }

  exitBtn.addEventListener('click', close);
  shutterBtn.addEventListener('click', takePhoto);
  if (namesBtn) {
    namesBtn.addEventListener('click', () => {
      showNames = !showNames;
      syncNamesBtn();
    });
  }
  retakeBtn.addEventListener('click', retake);
  saveBtn.addEventListener('click', saveDraft);

  fullBackBtn.addEventListener('click', () => {
    fullRoot.hidden = true;
    saveBtn.focus({ preventScroll: true });
  });
  fullGalleryBtn.addEventListener('click', () => {
    fullRoot.hidden = true;
    if (onOpenGallery) onOpenGallery();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!fullRoot.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      fullRoot.hidden = true;
      return;
    }
    if (!previewRoot.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      retake();
      return;
    }
    if (active) {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  }, true);

  return {
    open,
    close,
    takePhoto,
    saveDraft,
    get isActive() { return active; },
    get showNames() { return showNames; },
    get isPreviewOpen() { return !previewRoot.hidden; },
    get isFullOpen() { return !fullRoot.hidden; },
    get isBlockingCamera() { return !previewRoot.hidden || !fullRoot.hidden; },
    get draft() { return draft; },
  };
}
