// Phase 4 Step 4: Copyright-free Web Audio API sound engine.
// Generates warm Christmas music-box BGM, gentle winter wind / bedroom fireplace
// ambience, and crisp activity/event SFX with zero external audio files.
// Respects browser autoplay policies, pauses on hidden tabs, and persists
// mute + volume settings in localStorage (`cw.v1.audio`).

export const AUDIO_KEY = 'cw.v1.audio';
const DEFAULT_VOLUME = 0.55;

// Public-domain melody ("Silent Night" in F major, music-box register)
// [midiNote (0 = rest), beats]
const MELODY = [
  [69, 1.5], [71, 0.5], [69, 1], [65, 3],
  [69, 1.5], [71, 0.5], [69, 1], [65, 3],
  [76, 2], [76, 1], [72, 3],
  [74, 2], [74, 1], [69, 3],
  [71, 2], [71, 1], [74, 1.5], [72, 0.5], [71, 1],
  [69, 1.5], [71, 0.5], [69, 1], [65, 3],
  [76, 2], [76, 1], [79, 1.5], [76, 0.5], [72, 1],
  [74, 3], [77, 3],
  [74, 1], [69, 1], [65, 1], [69, 1.5], [67, 0.5], [64, 1], [65, 4],
  [0, 3],
];

const midiToHz = (m) => 440 * (2 ** ((m - 69) / 12));

function readPrefs(store) {
  if (!store) return { muted: false, volume: DEFAULT_VOLUME };
  try {
    const raw = store.getItem(AUDIO_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && parsed.v === 1) {
      const vol = Number(parsed.volume);
      return {
        muted: parsed.muted === true,
        volume: Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : DEFAULT_VOLUME,
      };
    }
  } catch { /* ignore */ }
  return { muted: false, volume: DEFAULT_VOLUME };
}

function writePrefs(store, prefs) {
  if (!store) return;
  try {
    store.setItem(AUDIO_KEY, JSON.stringify({ v: 1, muted: prefs.muted, volume: prefs.volume }));
  } catch { /* ignore */ }
}

export function createSoundEngine({ store = null, calm = false } = {}) {
  let backend = store;
  if (!backend) {
    try {
      backend = window.localStorage;
    } catch {
      backend = null;
    }
  }

  let { muted, volume } = readPrefs(backend);
  let ctx = null;
  let master = null;
  let bgmGain = null;
  let ambGain = null;
  let sfxGain = null;
  let windGain = null;
  let windFilter = null;
  let unlocked = false;
  let melodyTimer = null;
  let crackleTimer = null;
  let noteIndex = 0;
  let indoors = false;
  let stormLevel = 0;
  const lastSfx = new Map();
  const listeners = new Set();

  function emit() {
    for (const fn of listeners) {
      try { fn({ muted, volume, unlocked }); } catch { /* ignore */ }
    }
  }

  function applyGains() {
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const target = muted ? 0 : volume;
    master.gain.setTargetAtTime(target, now, 0.04);
    if (windGain && windFilter) {
      const windLevel = indoors ? 0.025 : (0.09 + stormLevel * 0.22);
      windGain.gain.setTargetAtTime(windLevel, now, 0.2);
      windFilter.frequency.setTargetAtTime(indoors ? 260 : (460 + stormLevel * 420), now, 0.2);
    }
  }

  function createNoiseBuffer(audioCtx) {
    const length = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.7;
    }
    return buffer;
  }

  function initGraph() {
    if (ctx) return true;
    const Ctor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctor) return false;
    try {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : volume;
      master.connect(ctx.destination);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.68;
      bgmGain.connect(master);

      ambGain = ctx.createGain();
      ambGain.gain.value = 0.55;
      ambGain.connect(master);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.85;
      sfxGain.connect(master);

      // Gentle looping winter wind
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx);
      noise.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 460;
      windFilter.Q.value = 1.4;
      windGain = ctx.createGain();
      windGain.gain.value = 0.09;
      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ambGain);
      noise.start();

      applyGains();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function playBellNote(freq, startAt, duration, peak = 0.42, dest = bgmGain) {
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startAt);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startAt);

    const overGain = ctx.createGain();
    overGain.gain.value = 0.18;

    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(peak, startAt + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.2, duration));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(dest);

    osc.start(startAt);
    overtone.start(startAt);
    const stopAt = startAt + Math.max(0.22, duration) + 0.04;
    osc.stop(stopAt);
    overtone.stop(stopAt);
  }

  function scheduleNextNote() {
    if (!ctx || !unlocked || muted || (typeof document !== 'undefined' && document.hidden)) return;
    const [midi, beats] = MELODY[noteIndex];
    noteIndex = (noteIndex + 1) % MELODY.length;
    const beatSec = calm ? 0.82 : 0.68;
    const durSec = beats * beatSec;
    if (midi > 0 && ctx.state === 'running') {
      const now = ctx.currentTime + 0.015;
      playBellNote(midiToHz(midi), now, durSec * 1.15, 0.42, bgmGain);
      // Warm lower fifth/octave accompaniment on longer notes
      if (beats >= 2) {
        playBellNote(midiToHz(midi - 12), now, durSec * 1.25, 0.2, bgmGain);
      }
    }
    melodyTimer = setTimeout(scheduleNextNote, Math.round(durSec * 1000));
  }

  function scheduleCrackle() {
    if (!ctx || !unlocked || muted || !indoors || (typeof document !== 'undefined' && document.hidden)) return;
    if (ctx.state === 'running') {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + Math.random() * 240, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.11, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(env);
      env.connect(ambGain);
      osc.start(now);
      osc.stop(now + 0.055);
    }
    crackleTimer = setTimeout(scheduleCrackle, 320 + Math.random() * 800);
  }

  function startLoops() {
    if (melodyTimer) clearTimeout(melodyTimer);
    if (crackleTimer) clearTimeout(crackleTimer);
    if (!unlocked || muted || !ctx || ctx.state !== 'running') return;
    melodyTimer = setTimeout(scheduleNextNote, 40);
    if (indoors) crackleTimer = setTimeout(scheduleCrackle, 280);
  }

  function stopLoops() {
    if (melodyTimer) { clearTimeout(melodyTimer); melodyTimer = null; }
    if (crackleTimer) { clearTimeout(crackleTimer); crackleTimer = null; }
  }

  function removeGestureListeners() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', onUserGesture);
    window.removeEventListener('touchend', onUserGesture);
    window.removeEventListener('click', onUserGesture);
    window.removeEventListener('keydown', onUserGesture);
  }

  // Tiny 1-sample silent PCM WAV to switch iOS Safari from silent/ambient
  // channel to media playback channel on user gesture.
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  let iosAudioEl = null;

  function kickIosMediaChannel() {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch { /* ignore */ }
    try {
      if (typeof Audio !== 'undefined') {
        if (!iosAudioEl) {
          iosAudioEl = new Audio(SILENT_WAV);
          iosAudioEl.setAttribute('playsinline', '');
          iosAudioEl.preload = 'auto';
        }
        const p = iosAudioEl.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch { /* ignore */ }
  }

  // Must be called synchronously inside a user gesture for iOS Safari.
  function unlock() {
    kickIosMediaChannel();
    if (!initGraph()) return false;
    try {
      // iOS Safari 1-sample silent buffer kick to guarantee hardware unlock
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch { /* ignore */ }

    const finishUnlock = () => {
      if (!ctx || ctx.state !== 'running') return;
      const wasUnlocked = unlocked;
      unlocked = true;
      removeGestureListeners();
      applyGains();
      if (!muted && !melodyTimer) startLoops();
      if (!wasUnlocked) emit();
    };

    if (ctx.state === 'suspended') {
      const p = ctx.resume();
      if (p && typeof p.then === 'function') p.then(finishUnlock).catch(() => {});
    }
    finishUnlock();
    return unlocked;
  }

  function onUserGesture() {
    if (muted) return;
    unlock();
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    writePrefs(backend, { muted, volume });
    if (muted) {
      stopLoops();
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    } else {
      unlock();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
          unlocked = true;
          applyGains();
          startLoops();
          play('chime');
          emit();
        }).catch(() => {});
      } else {
        applyGains();
        startLoops();
        play('chime');
      }
    }
    applyGains();
    emit();
  }

  function setVolume(nextVol) {
    const clamped = Math.max(0, Math.min(1, Number(nextVol)));
    if (!Number.isFinite(clamped)) return;
    volume = Math.round(clamped * 100) / 100;
    if (volume > 0 && muted) muted = false;
    writePrefs(backend, { muted, volume });
    if (!muted) unlock();
    applyGains();
    emit();
  }

  function setEnvironment({ indoors: nextIndoors = false, storm = 0 } = {}) {
    const changedIndoors = indoors !== Boolean(nextIndoors);
    indoors = Boolean(nextIndoors);
    stormLevel = Math.max(0, Math.min(1, Number(storm) || 0));
    applyGains();
    if (changedIndoors && unlocked && !muted) {
      if (indoors && !crackleTimer) crackleTimer = setTimeout(scheduleCrackle, 280);
      else if (!indoors && crackleTimer) { clearTimeout(crackleTimer); crackleTimer = null; }
    }
  }

  function play(kind) {
    if (muted) return false;
    if (!unlocked || !ctx || ctx.state !== 'running') unlock();
    if (!ctx || ctx.state !== 'running') return false;
    const nowMs = performance.now();
    const cooldown = kind === 'shutter' ? 220 : kind === 'chime' ? 250 : 600;
    if (nowMs - (lastSfx.get(kind) || 0) < cooldown) return false;
    lastSfx.set(kind, nowMs);

    const t = ctx.currentTime + 0.01;
    if (kind === 'chime') {
      [72, 79].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.08, 0.35, 0.36, sfxGain));
    } else if (kind === 'decorate') {
      [72, 76, 79, 84].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.075, 0.48, 0.42, sfxGain));
    } else if (kind === 'snowman') {
      [65, 69, 72, 77].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.08, 0.45, 0.4, sfxGain));
    } else if (kind === 'shutter') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(920, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.055);
      env.gain.setValueAtTime(0.32, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.065);
    } else if (kind === 'santa') {
      [84, 88, 91, 88, 91, 96].forEach((m, i) => {
        playBellNote(midiToHz(m), t + i * 0.09, 0.38, 0.34, sfxGain);
      });
    } else if (kind === 'meteor') {
      [79, 86, 91].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.07, 0.55, 0.32, sfxGain));
    } else if (kind === 'aurora') {
      [65, 72, 77].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.14, 1.15, 0.28, sfxGain));
    }
    return true;
  }

  function handleVisibility() {
    if (!ctx) return;
    if (document.hidden) {
      stopLoops();
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (!muted && unlocked) {
      ctx.resume().then(() => startLoops()).catch(() => {});
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pointerdown', onUserGesture, { passive: true });
    window.addEventListener('touchend', onUserGesture, { passive: true });
    window.addEventListener('click', onUserGesture, { passive: true });
    window.addEventListener('keydown', onUserGesture, { passive: true });
  }

  return {
    get muted() { return muted; },
    get volume() { return volume; },
    get unlocked() { return unlocked; },
    get state() { return ctx ? ctx.state : 'idle'; },
    unlock,
    setMuted,
    toggleMute() { setMuted(!muted); },
    setVolume,
    setEnvironment,
    play,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
