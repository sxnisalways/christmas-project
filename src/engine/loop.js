// Fixed-cap animation loop. Pauses when the tab is hidden to save battery.
export function startLoop(fps, tick) {
  const minGap = 1000 / fps - 2;
  let last = 0;
  let raf = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    const gap = now - last;
    if (gap > 0 && gap < minGap) return;
    last = now;
    // Clamp dt so effects do not jump after a stall.
    tick(Math.min(gap / 1000, 0.1), now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  });

  raf = requestAnimationFrame(frame);
}
