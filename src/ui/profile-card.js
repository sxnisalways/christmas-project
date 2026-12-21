// The card that opens when the user's character is tapped. It shows the current
// outfit and whatever `profile` says (see world/profile.js).
import { createModal } from './modal.js';
import { paintIcon, paintPortraitBackdrop, paintMemoryPhoto, PHOTO } from '../art/card-art.js';

// Hearts and sparks round the portrait: icon, left %, top %, CSS px per art px.
const DECOR = [['heart', 8, 18, 3], ['heart', 83, 22, 3], ['heart', 86, 44, 2], ['spark', 20, 8, 3],
  ['spark', 72, 7, 2], ['spark', 8, 52, 2], ['spark', 80, 66, 3]];

const SMALLEST = 84;      // CSS px: the narrowest the photo goes to sit beside the words

export function createProfileCard(root, scene, {
  onEditName = null,
  onEditBio = null,
  onOpenGallery = null,
} = {}) {
  const find = (selector) => root.querySelector(selector);
  const picture = find('.card-pic');
  const backdrop = find('.card-backdrop');
  const portrait = find('.card-me');
  const photo = find('.card-photo canvas');
  const latestImg = find('.card-photo img');
  const moment = find('.card-moment');
  const info = find('.card-info');
  const titleRow = find('.card-title');
  const nameHeading = find('#card-name');
  const editButton = find('.card-title .card-edit');
  const bioEditButton = find('.card-bio-edit');
  const captionSpan = find('.card-caption .card-bio-text') || find('.card-caption span');
  const galleryButton = find('.card-gallery-btn');
  const removeVisitorButton = find('.card-visitor-remove');
  const note = find('.card-note');
  let onRemoveVisitor = null;

  // True when the photo leaves the words beside it too little room.
  const spills = () => {
    const edge = moment.getBoundingClientRect().right - 4;
    return [...moment.querySelectorAll('.card-words p, .card-words p > *')]
      .some((el) => el.getBoundingClientRect().right > edge);
  };

  for (const canvas of root.querySelectorAll('canvas[data-icon]')) {
    paintIcon(canvas, canvas.dataset.icon, Number(canvas.dataset.scale));
  }
  for (const [name, left, top, scale] of DECOR) {
    const canvas = document.createElement('canvas');
    canvas.className = 'card-decor';
    canvas.setAttribute('aria-hidden', 'true');
    paintIcon(canvas, name, scale);
    canvas.style.left = `${left}%`;
    canvas.style.top = `${top}%`;
    picture.append(canvas);
  }

  // Shrink the nickname font size if a long (up to 16-char) name would overflow.
  function fitName() {
    nameHeading.style.fontSize = '';
    const base = parseFloat(getComputedStyle(nameHeading).fontSize) || 24;
    const limit = info.getBoundingClientRect().right - 2;
    let size = base;
    while (size > 13 && (titleRow.scrollWidth > titleRow.clientWidth + 1
      || titleRow.getBoundingClientRect().right > limit)) {
      size -= 1;
      nameHeading.style.fontSize = `${size}px`;
    }
  }

  // Both pictures use whole device pixels per art pixel, so nothing smears.
  function fit() {
    if (root.hidden) return;
    const dpr = window.devicePixelRatio || 1;
    const { size } = scene.actors;
    const css = (el, w, h) => {
      el.style.width = `${w / dpr}px`;
      el.style.height = `${h / dpr}px`;
    };
    css(portrait, 0, 0);            // measure the frame without the old picture in it
    const k = Math.max(1, Math.floor(Math.min((picture.clientHeight - 10) * dpr / size.h,
      (picture.clientWidth - 40) * dpr / size.w)));    // room for the hearts beside it
    css(portrait, size.w * k, size.h * k);
    const narrow = window.innerWidth;
    const wanted = narrow < 360 ? 118 : narrow < 400 ? 138 : window.innerHeight < 500 ? 150 : 172;
    const n = Math.max(1, Math.floor(wanted * dpr / PHOTO.w + 0.25));
    const media = latestImg && !latestImg.hidden ? latestImg : photo;
    moment.classList.remove('stacked');
    css(media, PHOTO.w * n, PHOTO.h * n);
    // Make the photo smaller while that keeps it readable; if the words still
    // do not fit, they go under it instead.
    let m = n;
    while (spills() && m > 1 && PHOTO.w * (m - 1) / dpr >= SMALLEST) {
      m -= 1;
      css(media, PHOTO.w * m, PHOTO.h * m);
    }
    if (spills()) {
      moment.classList.add('stacked');
      css(media, PHOTO.w * n, PHOTO.h * n);
    }
    paintPortraitBackdrop(backdrop, Math.ceil(picture.clientWidth / 3), Math.ceil(picture.clientHeight / 3));
    fitName();
  }

  const modal = createModal(root, { scroller: find('.card-in') });
  window.addEventListener('resize', fit);

  if (editButton && onEditName) {
    editButton.addEventListener('click', () => onEditName());
  }
  if (bioEditButton && onEditBio) {
    bioEditButton.addEventListener('click', () => onEditBio());
  }
  if (galleryButton && onOpenGallery) {
    galleryButton.addEventListener('click', () => onOpenGallery());
  }
  if (removeVisitorButton) {
    removeVisitorButton.addEventListener('click', () => {
      const cb = onRemoveVisitor;
      modal.close();
      if (cb) cb();
    });
  }

  function updateNote(profile) {
    if (profile.sample) {
      note.hidden = false;
      note.innerHTML = '<em>ตัวอย่าง</em> ชื่อ วันที่ และรูปนี้ยังไม่ใช่ข้อมูลจริง';
    } else if (profile.canSave === false) {
      note.hidden = false;
      note.textContent = 'เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ ข้อมูลจะหายเมื่อปิดหน้านี้';
    } else {
      note.hidden = true;
    }
  }

  let lastPortraitCanvas = null;
  if (latestImg) {
    latestImg.addEventListener('error', () => {
      latestImg.hidden = true;
      latestImg.removeAttribute('src');
      photo.hidden = false;
      paintMemoryPhoto(photo, scene, lastPortraitCanvas);
    });
  }

  function applyPhoto(profile) {
    lastPortraitCanvas = profile.portraitCanvas || null;
    if (galleryButton) {
      galleryButton.hidden = Boolean(profile.sample || profile.visitor || !onOpenGallery);
      galleryButton.textContent = `แกลเลอรี (${profile.photoCount || 0}/${profile.photoMax || 6})`;
    }
    if (latestImg && profile.latestPhoto) {
      latestImg.src = profile.latestPhoto.dataUrl;
      latestImg.hidden = false;
      photo.hidden = true;
    } else {
      if (latestImg) {
        latestImg.hidden = true;
        latestImg.removeAttribute('src');
      }
      photo.hidden = false;
      paintMemoryPhoto(photo, scene, lastPortraitCanvas);
    }
  }

  function show(profile) {
    onRemoveVisitor = typeof profile.onRemoveVisitor === 'function' ? profile.onRemoveVisitor : null;
    nameHeading.textContent = profile.name;
    find('.card-tag span').textContent = profile.tag;
    find('.card-date strong').textContent = profile.joined;
    if (captionSpan) captionSpan.textContent = profile.caption;
    if (editButton) editButton.hidden = Boolean(profile.sample || profile.visitor || !onEditName);
    if (bioEditButton) bioEditButton.hidden = Boolean(profile.sample || profile.visitor || !onEditBio);
    if (removeVisitorButton) removeVisitorButton.hidden = !Boolean(profile.visitor && onRemoveVisitor);
    updateNote(profile);
    // Painted on every opening, so a new outfit shows.
    const { size } = scene.actors;
    portrait.width = size.w;
    portrait.height = size.h;
    portrait.getContext('2d').drawImage(profile.portraitCanvas || scene.player.frames.stand, 0, 0);
    applyPhoto(profile);
    modal.open();
    fit();
    requestAnimationFrame(fit);
  }

  function refresh(profile) {
    if (root.hidden) return;
    nameHeading.textContent = profile.name;
    find('.card-date strong').textContent = profile.joined;
    if (captionSpan) captionSpan.textContent = profile.caption;
    updateNote(profile);
    applyPhoto(profile);
    fit();
  }

  return { show, refresh, close: modal.close, get isOpen() { return modal.isOpen; } };
}
