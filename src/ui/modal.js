// Behaviour shared by the pop-up windows over the village: open and close, close
// buttons, backdrop taps, Escape, and keeping keyboard focus inside. A window
// sits outside #stage, so pointer and wheel events on it never reach the camera.
// `scroller` is an optional scrolling area that keyboard users can reach.
const FOCUSABLE = 'button, input, textarea, select, [tabindex]:not([tabindex="-1"])';

export function createModal(root, { scroller = null, onOpen, onClose } = {}) {
  let returnFocus = null;
  // A touch that opens the window is followed by a synthetic click at the same
  // spot. Only presses that *start* inside the window may close it.
  let pressed = null;

  function isVisibleFocusable(el) {
    if (!el || el.disabled || el.hidden) return false;
    if (el.closest && el.closest('[hidden]')) return false;
    return el.getClientRects ? el.getClientRects().length > 0 : true;
  }
  function getFocusable() {
    return Array.from(root.querySelectorAll(FOCUSABLE)).filter(isVisibleFocusable);
  }
  const focusClose = () => {
    const closeButton = root.querySelector('[data-close]') || getFocusable()[0];
    if (closeButton && closeButton.focus) closeButton.focus({ preventScroll: true });
  };

  function open() {
    if (!root.hidden) return;
    returnFocus = document.activeElement;
    pressed = null;
    root.hidden = false;
    if (scroller) scroller.scrollTop = 0;
    focusClose();
    // After a touch, the browser's synthetic mouse events can move focus away
    // again, so claim it once more when they are over.
    setTimeout(() => { if (!root.hidden && !pressed) focusClose(); }, 120);
    if (onOpen) onOpen();
  }
  function close() {
    if (root.hidden) return;
    root.hidden = true;
    if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    if (returnFocus && returnFocus !== document.body && returnFocus.focus) {
      returnFocus.focus({ preventScroll: true });
    }
    if (onClose) onClose();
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
      close();     // a tap on the dimmed backdrop, not a drag that ends there
    }
  });

  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Keep keyboard focus inside the window.
      e.preventDefault();
      const focusables = getFocusable();
      const stops = [focusables[0], scroller, ...focusables.slice(1)].filter(Boolean);
      if (!stops.length) return;
      const at = stops.indexOf(document.activeElement);
      stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
  });

  return { open, close, get isOpen() { return !root.hidden; } };
}
