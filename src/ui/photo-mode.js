// Photo mode HUD, free camera, 4 tone filters, aspect-ratio crop frames,
// player pose switcher, captured Memory Card preview, and full/quota prompt.
import { formatThaiDate, todayIso } from '../world/storage.js';

const JPEG_QUALITY = 0.90;
const FRAME_ORDER = [
  { id: 'full', label: 'กรอบ: เต็มจอ' },
  { id: '1:1', label: 'กรอบ: 1:1' },
  { id: '9:16', label: 'กรอบ: 9:16' },
];
const POSE_ORDER = [
  { id: 'normal', label: 'ท่า: ปกติ' },
  { id: 'wave', label: 'ท่า: โบกมือ' },
  { id: 'heart', label: 'ท่า: หัวใจ' },
];

export function createPhotoMode({
  hudRoot,
  previewRoot,
  fullRoot,
  controls,
  stage = null,
  camera = null,
  player = null,
  onSyncCamera = null,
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
  const frameBtn = hudRoot.querySelector('[data-photo-frame]');
  const poseBtn = hudRoot.querySelector('[data-photo-pose]');
  const filterBtns = Array.from(hudRoot.querySelectorAll('[data-photo-filter]'));
  const cropOverlay = hudRoot.querySelector('[data-photo-crop]');
  const cropFrameEl = hudRoot.querySelector('[data-photo-crop-frame]');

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
  let filter = 'normal';
  let frameIdx = 0;
  let poseIdx = 0;
  let draft = null; // { dataUrl, width, height, name, date, dateText }

  const currentFrame = () => FRAME_ORDER[frameIdx].id;
  const currentPose = () => POSE_ORDER[poseIdx].id;

  function syncNamesBtn() {
    if (!namesBtn) return;
    namesBtn.textContent = showNames ? 'ชื่อ: เปิด' : 'ชื่อ: ปิด';
    namesBtn.setAttribute('aria-pressed', String(showNames));
  }

  function syncFilterUi() {
    for (const btn of filterBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.photoFilter === filter));
    }
    if (stage) {
      if (active && filter !== 'normal') stage.dataset.photoFilter = filter;
      else delete stage.dataset.photoFilter;
    }
  }

  function syncCropOverlay() {
    const mode = currentFrame();
    if (frameBtn) {
      frameBtn.textContent = FRAME_ORDER[frameIdx].label;
      frameBtn.setAttribute('aria-pressed', String(mode !== 'full'));
    }
    if (!cropOverlay || !cropFrameEl) return;
    if (!active || mode === 'full') {
      cropOverlay.hidden = true;
      return;
    }
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const maxW = vw * 0.92;
    const maxH = Math.max(120, vh - 210);
    let fw = maxW;
    let fh = maxH;
    if (mode === '1:1') {
      const s = Math.min(maxW, maxH);
      fw = s;
      fh = s;
    } else if (mode === '9:16') {
      fh = maxH;
      fw = fh * (9 / 16);
      if (fw > maxW) {
        fw = maxW;
        fh = fw * (16 / 9);
      }
    }
    cropFrameEl.style.width = `${Math.round(fw)}px`;
    cropFrameEl.style.height = `${Math.round(fh)}px`;
    cropOverlay.hidden = false;
  }

  function syncPoseUi() {
    const p = currentPose();
    if (poseBtn) {
      poseBtn.textContent = POSE_ORDER[poseIdx].label;
      poseBtn.setAttribute('aria-pressed', String(p !== 'normal'));
    }
    if (player) player.photoPose = active ? p : 'normal';
  }

  function syncControls() {
    controls.classList.toggle('photo-active', active);
  }

  syncNamesBtn();
  syncFilterUi();
  syncCropOverlay();
  syncPoseUi();

  function open() {
    if (active) return;
    active = true;
    draft = null;
    filter = 'normal';
    frameIdx = 0;
    poseIdx = 0;
    if (camera && typeof camera.setPhotoMode === 'function') {
      camera.setPhotoMode(true);
      if (onSyncCamera) onSyncCamera();
    }
    hudRoot.hidden = false;
    previewRoot.hidden = true;
    fullRoot.hidden = true;
    syncNamesBtn();
    syncFilterUi();
    syncCropOverlay();
    syncPoseUi();
    syncControls();
  }

  function close() {
    if (!active && previewRoot.hidden && fullRoot.hidden) return;
    active = false;
    draft = null;
    filter = 'normal';
    if (camera && typeof camera.setPhotoMode === 'function') {
      camera.setPhotoMode(false);
      if (onSyncCamera) onSyncCamera();
    }
    hudRoot.hidden = true;
    previewRoot.hidden = true;
    fullRoot.hidden = true;
    syncNamesBtn();
    syncFilterUi();
    syncCropOverlay();
    syncPoseUi();
    syncControls();
  }

  function takePhoto() {
    if (!active || !previewRoot.hidden) return;
    const shotCanvas = captureFrame({
      showNames,
      filter,
      frame: currentFrame(),
    });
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
    syncCropOverlay();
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
  for (const btn of filterBtns) {
    btn.addEventListener('click', () => {
      filter = btn.dataset.photoFilter || 'normal';
      syncFilterUi();
    });
  }
  if (frameBtn) {
    frameBtn.addEventListener('click', () => {
      frameIdx = (frameIdx + 1) % FRAME_ORDER.length;
      syncCropOverlay();
    });
  }
  if (poseBtn) {
    poseBtn.addEventListener('click', () => {
      poseIdx = (poseIdx + 1) % POSE_ORDER.length;
      syncPoseUi();
    });
  }
  window.addEventListener('resize', () => { if (active) syncCropOverlay(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { if (active) syncCropOverlay(); }, 250));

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
    get filter() { return filter; },
    get frame() { return currentFrame(); },
    get pose() { return currentPose(); },
    get isPreviewOpen() { return !previewRoot.hidden; },
    get isFullOpen() { return !fullRoot.hidden; },
    get isBlockingCamera() { return !previewRoot.hidden || !fullRoot.hidden; },
    get draft() { return draft; },
  };
}
