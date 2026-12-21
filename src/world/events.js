// Special Events scheduler (Phase 3 Steps 3–4).
// Runs one world event at a time with smooth fade-in / fade-out and a quiet
// cooldown between events so the village feels alive without feeling noisy.

export const EVENT_META = {
  aurora: {
    id: 'aurora',
    duration: 36,
    banner: 'แสงเหนือกำลังเปล่งประกายบนท้องฟ้า',
  },
  meteor: {
    id: 'meteor',
    duration: 36,
    banner: 'ฝนดาวตกมาแล้ว! ลองอธิษฐานดูนะ',
  },
  santa: {
    id: 'santa',
    duration: 28,
    banner: 'ซานตาคลอสกำลังบินผ่านหมู่บ้าน!',
  },
  snowstorm: {
    id: 'snowstorm',
    duration: 34,
    banner: 'หิมะกำลังตกหนักทั่วหมู่บ้าน',
  },
  fireworks: {
    id: 'fireworks',
    duration: 28,
    banner: 'พลุพิกเซลกำลังสว่างไสวบนท้องฟ้า!',
  },
};

export function isFireworksPeakDate(date = new Date()) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return (m === 12 && (d === 24 || d === 25 || d === 31)) || (m === 1 && d === 1);
}

const FIRST_WAIT = [40, 65];
const NEXT_WAIT = [40, 65];
const FADE_SEC = 4;
const BANNER_SEC = 7;

const smoothstep = (t) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

export function createEventManager({
  enabled = ['aurora', 'meteor'],
  onStart = null,
  onEnd = null,
  random = Math.random,
  now = () => new Date(),
} = {}) {
  const pool = enabled.filter((id) => EVENT_META[id]);
  const between = ([lo, hi]) => lo + random() * (hi - lo);

  let active = null; // { id, elapsed, duration }
  let lastId = null;
  let cooldown = between(FIRST_WAIT);

  function pickNext() {
    if (!pool.length) return null;
    const choices = pool.length > 1 ? pool.filter((id) => id !== lastId) : pool;
    const peak = isFireworksPeakDate(now());
    const weights = choices.map((id) => (id === 'fireworks' ? (peak ? 2.6 : 0.35) : 1));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let r = random() * total;
    for (let i = 0; i < choices.length; i++) {
      r -= weights[i];
      if (r <= 0) return choices[i];
    }
    return choices[choices.length - 1];
  }

  function startEvent(id) {
    const meta = EVENT_META[id];
    if (!meta) return false;
    active = { id, elapsed: 0, duration: meta.duration };
    lastId = id;
    if (onStart) onStart(meta);
    return true;
  }

  function stopEvent() {
    if (!active) return;
    const ended = EVENT_META[active.id];
    active = null;
    cooldown = between(NEXT_WAIT);
    if (onEnd && ended) onEnd(ended);
  }

  function current() {
    if (!active) {
      return { id: null, strength: 0, progress: 0, elapsed: 0, banner: null };
    }
    const { id, elapsed, duration } = active;
    const fadeIn = smoothstep(elapsed / FADE_SEC);
    const fadeOut = smoothstep((duration - elapsed) / FADE_SEC);
    const strength = Math.min(fadeIn, fadeOut);
    const meta = EVENT_META[id];
    return {
      id,
      strength,
      progress: Math.min(1, elapsed / duration),
      elapsed,
      banner: elapsed < BANNER_SEC ? meta.banner : null,
    };
  }

  return {
    get state() { return current(); },
    get activeId() { return active ? active.id : null; },
    trigger: startEvent,
    stop: stopEvent,
    update(dt, { paused = false } = {}) {
      if (paused || !pool.length) return;
      if (active) {
        active.elapsed += dt;
        if (active.elapsed >= active.duration) stopEvent();
      } else {
        cooldown -= dt;
        if (cooldown <= 0) {
          const next = pickNext();
          if (next) startEvent(next);
        }
      }
    },
  };
}
