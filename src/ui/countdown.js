// Compact festive countdown for Christmas 2026 & New Year 2027.
// Uses the user's local device clock and never displays negative values.

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

function formatDuration(ms, showSeconds) {
  const safe = Math.max(0, ms);
  const totalSec = Math.floor(safe / 1000);
  if (showSeconds) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }
  const d = Math.floor(safe / ONE_DAY_MS);
  const h = Math.floor((safe % ONE_DAY_MS) / ONE_HOUR_MS);
  const m = Math.floor((safe % ONE_HOUR_MS) / 60000);
  return { d, hm: `${pad2(h)}:${pad2(m)}` };
}

export function computeCountdownState(now = new Date()) {
  const xmasStart = new Date(2026, 11, 25, 0, 0, 0, 0).getTime();
  const xmasEnd = new Date(2026, 11, 26, 0, 0, 0, 0).getTime();
  const nyStart = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const t = now.getTime();

  if (t < xmasStart) {
    const diff = Math.max(0, xmasStart - t);
    if (diff >= ONE_DAY_MS) {
      const { d, hm } = formatDuration(diff, false);
      return { phase: 'before-xmas', celebrate: false, text: `🎄 อีก ${d} วัน ${hm}` };
    }
    return {
      phase: 'before-xmas',
      celebrate: false,
      text: `🎄 คริสต์มาสใน ${formatDuration(diff, true)}`,
    };
  }

  if (t < xmasEnd) {
    return {
      phase: 'xmas',
      celebrate: true,
      text: '✨ Merry Christmas 2026! ✨',
    };
  }

  if (t < nyStart) {
    const diff = Math.max(0, nyStart - t);
    if (diff >= ONE_DAY_MS) {
      const { d, hm } = formatDuration(diff, false);
      return { phase: 'before-ny', celebrate: false, text: `🎆 ปีใหม่ 2027 ใน ${d} วัน ${hm}` };
    }
    return {
      phase: 'before-ny',
      celebrate: false,
      text: `🎆 ปีใหม่ 2027 ใน ${formatDuration(diff, true)}`,
    };
  }

  return {
    phase: 'newyear',
    celebrate: true,
    text: '🎉 Happy New Year 2027! 🎉',
  };
}

export function createFestiveCountdown(el, { onXmasMidnight = null, onNewYearMidnight = null } = {}) {
  if (!el) return { sync() {}, destroy() {} };

  let lastPhase = null;
  let lastText = '';
  let lastCelebrate = null;
  let firedXmas = false;
  let firedNy = false;

  function tick(now = new Date()) {
    const state = computeCountdownState(now);
    if (state.text !== lastText) {
      el.textContent = state.text;
      lastText = state.text;
    }
    if (state.celebrate !== lastCelebrate) {
      el.classList.toggle('is-celebration', state.celebrate);
      lastCelebrate = state.celebrate;
    }
    // Fire celebration fireworks once when the page crosses midnight live.
    if (lastPhase === 'before-xmas' && state.phase === 'xmas' && !firedXmas) {
      firedXmas = true;
      if (onXmasMidnight) onXmasMidnight();
    } else if (lastPhase === 'before-ny' && state.phase === 'newyear' && !firedNy) {
      firedNy = true;
      if (onNewYearMidnight) onNewYearMidnight();
    }
    lastPhase = state.phase;
    return state;
  }

  tick();
  const timer = setInterval(() => tick(), 1000);

  return {
    tick,
    destroy() {
      clearInterval(timer);
    },
  };
}
