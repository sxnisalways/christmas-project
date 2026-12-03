// Drag to pan, pinch / wheel / buttons / keys to zoom. Tap or click is reported
// through `options.onTap`; `options.isBlocked` mutes keys while a window is open.
const TAP_SLOP = 10;   // CSS px a finger may wobble and still count as a tap

export function attachInput(surface, controls, camera, onZoom, options = {}) {
  const { onTap, isBlocked = () => false } = options;
  const pointers = new Map();
  let pinchStart = 0;
  let tap = null;      // the press that may still turn out to be a tap

  const zoom = (d) => { if (camera.zoomBy(d)) onZoom(); };
  const spread = () => {
    const [a, b] = Array.from(pointers.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  surface.addEventListener('pointerdown', (e) => {
    surface.setPointerCapture(e.pointerId);
    // Only a lone primary press can be a tap; a second finger cancels it.
    tap = pointers.size === 0 && e.button === 0
      ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) pinchStart = spread();
  });

  surface.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (tap && tap.id === e.pointerId
      && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > TAP_SLOP) tap = null;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 1) {
      camera.panByCss(dx, dy);
    } else if (pointers.size === 2 && pinchStart > 0) {
      const ratio = spread() / pinchStart;
      if (ratio > 1.3) { zoom(1); pinchStart = spread(); }
      else if (ratio < 0.77) { zoom(-1); pinchStart = spread(); }
    }
  });

  const release = (e) => { pointers.delete(e.pointerId); pinchStart = 0; };
  surface.addEventListener('pointerup', (e) => {
    const tapped = tap && tap.id === e.pointerId;
    tap = null;
    release(e);
    if (tapped && onTap) onTap(e.clientX, e.clientY);
  });
  surface.addEventListener('pointercancel', (e) => { tap = null; release(e); });

  let wheelSum = 0;
  surface.addEventListener('wheel', (e) => {
    e.preventDefault();
    wheelSum += e.deltaY;
    if (Math.abs(wheelSum) > 60) { zoom(wheelSum < 0 ? 1 : -1); wheelSum = 0; }
  }, { passive: false });

  // Stop iOS Safari from zooming the whole page.
  ['gesturestart', 'gesturechange'].forEach((type) =>
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false }));

  controls.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'zoom-in') zoom(1);
    if (action === 'zoom-out') zoom(-1);
    if (action === 'recenter') { camera.recenter(); onZoom(); }
  });

  window.addEventListener('keydown', (e) => {
    if (isBlocked()) return;
    const pan = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
    if (pan) { camera.panByCss(pan[0], pan[1]); e.preventDefault(); }
    if (e.key === '+' || e.key === '=') zoom(1);
    if (e.key === '-') zoom(-1);
    if (e.key === '0') { camera.recenter(); onZoom(); }
  });
}
