// Nickname entry modal (used during first-time onboarding and when editing from
// the character card) and a compact notice modal (shown when storage cannot save).
import {
  clampBioInput,
  clampNameInput,
  DEFAULT_BIO,
  DEFAULT_NAME,
  MAX_BIO_LENGTH,
  MAX_NAME_LENGTH,
} from '../world/storage.js';
import { checkTextSafety, UNSAFE_TEXT_NOTICE } from '../net/profanity.js';

export function createNameModal(root) {
  const title = root.querySelector('#name-title');
  const lead = root.querySelector('.name-lead');
  const form = root.querySelector('form');
  const input = root.querySelector('input');
  const hint = root.querySelector('.name-hint');
  const count = root.querySelector('.name-count');
  const cancelBtn = root.querySelector('[data-cancel]');
  const okBtn = root.querySelector('[data-ok]');

  let mode = 'first';
  let onSubmit = null;
  let onCancel = null;
  let pressed = null;
  let returnFocus = null;
  let defaultHint = '';

  function syncCount() {
    const isBio = mode === 'bio';
    const maxLen = isBio ? MAX_BIO_LENGTH : MAX_NAME_LENGTH;
    const clamped = isBio ? clampBioInput(input.value) : clampNameInput(input.value);
    if (clamped !== input.value) input.value = clamped;
    count.textContent = `${Array.from(input.value).length}/${maxLen}`;
  }

  function clearSafetyError() {
    if (hint.classList.contains('error')) {
      hint.classList.remove('error');
      hint.textContent = defaultHint;
    }
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    if (document.activeElement && root.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    if (returnFocus && returnFocus !== document.body && returnFocus.focus) {
      returnFocus.focus({ preventScroll: true });
    }
  }

  function finishSubmit() {
    const value = input.value;
    const check = checkTextSafety(value);
    if (!check.ok) {
      hint.classList.add('error');
      hint.textContent = UNSAFE_TEXT_NOTICE;
      input.focus({ preventScroll: true });
      return;
    }
    const cb = onSubmit;
    close();
    if (cb) cb(value);
  }

  function finishCancel() {
    const cb = onCancel;
    close();
    if (cb) cb();
  }

  input.addEventListener('input', () => {
    clearSafetyError();
    syncCount();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    finishSubmit();
  });

  root.addEventListener('pointerdown', (e) => {
    pressed = { target: e.target, x: e.clientX, y: e.clientY };
  });

  root.addEventListener('click', (e) => {
    const fromKeyboard = e.detail === 0;
    const started = pressed;
    pressed = null;
    if (!fromKeyboard && !started) return;
    if (e.target.closest('[data-cancel]')) {
      finishCancel();
    } else if (mode !== 'first' && e.target === root && started && started.target === root
      && Math.hypot(e.clientX - started.x, e.clientY - started.y) < 10) {
      finishCancel();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      finishCancel();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const stops = [input, cancelBtn, okBtn];
      const at = stops.indexOf(document.activeElement);
      stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
  }, true);

  function open(options = {}) {
    mode = options.mode === 'edit' ? 'edit' : options.mode === 'bio' ? 'bio' : 'first';
    onSubmit = options.onSubmit || null;
    onCancel = options.onCancel || null;
    returnFocus = document.activeElement;
    pressed = null;

    if (mode === 'bio') {
      title.textContent = 'ข้อความแนะนำตัว';
      lead.textContent = 'ข้อความสั้น ๆ ที่แสดงบนการ์ดตัวละครของคุณ';
      hint.textContent = `สูงสุด ${MAX_BIO_LENGTH} ตัวอักษร`;
      cancelBtn.textContent = 'ยกเลิก';
      okBtn.textContent = 'บันทึก';
      input.maxLength = MAX_BIO_LENGTH;
      input.placeholder = DEFAULT_BIO;
      input.value = clampBioInput(options.initial || '');
    } else if (mode === 'edit') {
      title.textContent = 'แก้ชื่อเล่น';
      lead.textContent = 'ชื่อนี้จะอยู่บนการ์ดตัวละครและรูปถ่าย';
      hint.textContent = `สูงสุด ${MAX_NAME_LENGTH} ตัวอักษร`;
      cancelBtn.textContent = 'ยกเลิก';
      okBtn.textContent = 'บันทึก';
      input.maxLength = MAX_NAME_LENGTH;
      input.placeholder = DEFAULT_NAME;
      input.value = clampNameInput(options.initial || '');
    } else {
      title.textContent = 'ตั้งชื่อเล่นของคุณ';
      lead.textContent = 'ชื่อนี้จะอยู่บนการ์ดตัวละครและรูปถ่าย';
      hint.textContent = 'แก้ทีหลังได้';
      cancelBtn.textContent = 'ข้าม';
      okBtn.textContent = 'ตกลง';
      input.maxLength = MAX_NAME_LENGTH;
      input.placeholder = DEFAULT_NAME;
      input.value = clampNameInput(options.initial || '');
    }
    defaultHint = hint.textContent;
    hint.classList.remove('error');
    syncCount();

    root.hidden = false;
    input.focus({ preventScroll: true });
    if (mode !== 'first' && input.value) {
      try { input.setSelectionRange(input.value.length, input.value.length); } catch { /* ignore */ }
    }
  }

  return {
    open,
    close,
    get isOpen() { return !root.hidden; },
  };
}

export function createNoticeModal(root) {
  const title = root.querySelector('#notice-title');
  const message = root.querySelector('.notice-text');
  const okBtn = root.querySelector('[data-close]');
  let pressed = null;
  let returnFocus = null;
  let onClose = null;

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    if (document.activeElement && root.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    if (returnFocus && returnFocus !== document.body && returnFocus.focus) {
      returnFocus.focus({ preventScroll: true });
    }
    const cb = onClose;
    onClose = null;
    if (cb) cb();
  }

  root.addEventListener('pointerdown', (e) => {
    pressed = { target: e.target, x: e.clientX, y: e.clientY };
  });
  root.addEventListener('click', (e) => {
    const fromKeyboard = e.detail === 0;
    const started = pressed;
    pressed = null;
    if (!fromKeyboard && !started) return;
    if (e.target.closest('[data-close]')) close();
    else if (e.target === root && started && started.target === root
      && Math.hypot(e.clientX - started.x, e.clientY - started.y) < 10) {
      close();
    }
  });
  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      e.stopImmediatePropagation();
      okBtn.focus();
    }
  }, true);

  function show(heading, text, { onDone } = {}) {
    returnFocus = document.activeElement;
    pressed = null;
    onClose = onDone || null;
    title.textContent = heading;
    message.textContent = text;
    root.hidden = false;
    okBtn.focus({ preventScroll: true });
  }

  return {
    show,
    close,
    get isOpen() { return !root.hidden; },
  };
}
