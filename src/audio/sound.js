// Phase 4 Step 4: Copyright-free Web Audio API sound engine.
// Generates warm Christmas music-box BGM, gentle winter wind / bedroom fireplace
// ambience, and crisp activity/event SFX with zero external audio files.
// Respects browser autoplay policies, pauses on hidden tabs, and persists
// mute + volume settings in localStorage (`cw.v1.audio`).

export const AUDIO_KEY = 'cw.v1.audio';
const DEFAULT_VOLUME = 0.55;
const PENDING_SFX_TTL_MS = 1500;

// Public-domain Christmas music-box medley in C major with bass + chord rhythm.
// Each bar: { beats, bass, chord, notes: [[midi, beatOffset, durBeats], ...] }
const SONGS = [
  {
    // "We Wish You a Merry Christmas" (3/4 cozy winter waltz)
    beatSec: 0.46,
    bars: [
      { beats: 1, bass: null, chord: null, notes: [[67, 0, 0.9]] },
      { beats: 3, bass: 48, chord: [60, 64, 67], notes: [[72, 0, 0.9], [72, 1, 0.45], [74, 1.5, 0.45], [72, 2, 0.45], [71, 2.5, 0.45]] },
      { beats: 3, bass: 53, chord: [60, 65, 69], notes: [[69, 0, 0.9], [69, 1, 0.9], [69, 2, 0.9]] },
      { beats: 3, bass: 55, chord: [59, 62, 67], notes: [[74, 0, 0.9], [74, 1, 0.45], [76, 1.5, 0.45], [74, 2, 0.45], [72, 2.5, 0.45]] },
      { beats: 3, bass: 52, chord: [59, 64, 67], notes: [[71, 0, 0.9], [67, 1, 0.9], [67, 2, 0.9]] },
      { beats: 3, bass: 57, chord: [60, 64, 69], notes: [[76, 0, 0.9], [76, 1, 0.45], [77, 1.5, 0.45], [76, 2, 0.45], [74, 2.5, 0.45]] },
      { beats: 3, bass: 53, chord: [60, 65, 69], notes: [[72, 0, 0.9], [69, 1, 0.9], [67, 2, 0.45], [67, 2.5, 0.45]] },
      { beats: 3, bass: 55, chord: [59, 62, 67], notes: [[69, 0, 0.9], [74, 1, 0.9], [71, 2, 0.9]] },
      { beats: 3, bass: 48, chord: [60, 64, 67], notes: [[72, 0, 2.6]] },
      { beats: 1.5, bass: null, chord: null, notes: [] },
    ],
  },
  {
    // "Jingle Bells" Chorus (4/4 gentle festive music-box bounce)
    beatSec: 0.44,
    bars: [
      { beats: 4, bass: 48, chord: [60, 64, 67], notes: [[76, 0, 0.85], [76, 1, 0.85], [76, 2, 1.8]] },
      { beats: 4, bass: 48, chord: [60, 64, 67], notes: [[76, 0, 0.85], [76, 1, 0.85], [76, 2, 1.8]] },
      { beats: 4, bass: 48, chord: [60, 64, 67], notes: [[76, 0, 0.85], [79, 1, 0.85], [72, 2, 1.4], [74, 3.5, 0.45]] },
      { beats: 4, bass: 48, chord: [60, 64, 67], notes: [[76, 0, 3.5]] },
      { beats: 4, bass: 53, chord: [60, 65, 69], notes: [[77, 0, 0.85], [77, 1, 0.85], [77, 2, 1.4], [77, 3.5, 0.45]] },
      { beats: 4, bass: 48, chord: [60, 64, 67], notes: [[77, 0, 0.85], [76, 1, 0.85], [76, 2, 0.85], [76, 3, 0.45], [76, 3.5, 0.45]] },
      { beats: 4, bass: 55, chord: [59, 62, 67], notes: [[79, 0, 0.85], [79, 1, 0.85], [77, 2, 0.85], [74, 3, 0.85]] },
      { beats: 4, bass: 48, chord: [60, 64, 67], notes: [[72, 0, 3.2]] },
      { beats: 2, bass: null, chord: null, notes: [] },
    ],
  },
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
  let resumePromise = null;
  let pendingSfx = null; // { kind, at } single-slot to avoid stale SFX pile-up
  let pendingFadeInSec = 0;
  let melodyTimer = null;
  let crackleTimer = null;
  let songIndex = 0;
  let barIndex = 0;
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
    if (pendingFadeInSec > 0 && !muted && ctx.state === 'running') {
      const fadeSec = pendingFadeInSec;
      pendingFadeInSec = 0;
      if (typeof master.gain.cancelScheduledValues === 'function') {
        master.gain.cancelScheduledValues(now);
      }
      if (typeof master.gain.setValueAtTime === 'function') {
        master.gain.setValueAtTime(0.001, now);
      }
      master.gain.setTargetAtTime(target, now, fadeSec / 3);
    } else {
      master.gain.setTargetAtTime(target, now, 0.04);
    }
    if (windGain && windFilter) {
      const windLevel = indoors ? 0.02 : (0.05 + stormLevel * 0.18);
      windGain.gain.setTargetAtTime(windLevel, now, 0.2);
      windFilter.frequency.setTargetAtTime(indoors ? 260 : (460 + stormLevel * 420), now, 0.2);
    }
  }

  function fadeIn(seconds = 1.2) {
    if (muted) return false;
    pendingFadeInSec = Math.max(0.1, Number(seconds) || 1.2);
    unlock();
    if (ctx && ctx.state === 'running') applyGains();
    return true;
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
      bgmGain.gain.value = 0.72;
      bgmGain.connect(master);

      ambGain = ctx.createGain();
      ambGain.gain.value = 0.45;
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
      windGain.gain.value = 0.05;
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

  function playBellNote(freq, startAt, duration, peak = 0.38, dest = bgmGain) {
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startAt);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startAt);

    const overGain = ctx.createGain();
    overGain.gain.value = 0.16;

    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(peak, startAt + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.18, duration));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(dest);

    osc.start(startAt);
    overtone.start(startAt);
    const stopAt = startAt + Math.max(0.2, duration) + 0.04;
    osc.stop(stopAt);
    overtone.stop(stopAt);
  }

  function playWarmTone(freq, startAt, duration, peak = 0.14) {
    if (!ctx || !bgmGain) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startAt);
    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(peak, startAt + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.16, duration));
    osc.connect(env);
    env.connect(bgmGain);
    osc.start(startAt);
    osc.stop(startAt + Math.max(0.18, duration) + 0.03);
  }

  function scheduleNextBar() {
    if (!ctx || !unlocked || muted || (typeof document !== 'undefined' && document.hidden)) return;
    const song = SONGS[songIndex];
    const bar = song.bars[barIndex];
    const beatSec = song.beatSec * (calm ? 1.15 : 1);
    const barSec = bar.beats * beatSec;

    if (ctx.state === 'running') {
      const t0 = ctx.currentTime + 0.025;
      // Rhythmic left-hand accompaniment: waltz oom-pah-pah (3/4) or festive bounce (4/4)
      if (bar.bass) {
        playWarmTone(midiToHz(bar.bass), t0, beatSec * 1.4, 0.2);
        if (bar.beats === 4) {
          playWarmTone(midiToHz(bar.bass + 7), t0 + beatSec * 2, beatSec * 1.2, 0.15);
        }
      }
      if (bar.chord) {
        const chordBeats = bar.beats === 3 ? [1, 2] : [1, 3];
        for (const cb of chordBeats) {
          bar.chord.forEach((m, idx) => {
            playWarmTone(midiToHz(m), t0 + cb * beatSec + idx * 0.012, beatSec * 0.75, 0.085);
          });
        }
      }
      // Crystal-clear music-box melody
      for (const [midi, offset, dur] of bar.notes) {
        playBellNote(midiToHz(midi), t0 + offset * beatSec, dur * beatSec * 1.15, 0.38, bgmGain);
      }
    }

    barIndex += 1;
    if (barIndex >= song.bars.length) {
      barIndex = 0;
      songIndex = (songIndex + 1) % SONGS.length;
    }
    melodyTimer = setTimeout(scheduleNextBar, Math.round(barSec * 1000));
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
    melodyTimer = setTimeout(scheduleNextBar, 40);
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

  function flushPendingSfx() {
    if (!pendingSfx || muted || !ctx || ctx.state !== 'running') return;
    const { kind, at } = pendingSfx;
    pendingSfx = null;
    if (performance.now() - at > PENDING_SFX_TTL_MS) return;
    playNow(kind);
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

    const finishUnlock = (fromResume = false) => {
      if (!ctx || ctx.state !== 'running') return;
      const wasUnlocked = unlocked;
      unlocked = true;
      removeGestureListeners();
      applyGains();
      if (!muted && !melodyTimer) startLoops();
      flushPendingSfx();
      if (!wasUnlocked || fromResume) emit();
    };

    if (ctx.state === 'suspended') {
      if (!resumePromise) {
        try {
          const p = ctx.resume();
          if (p && typeof p.then === 'function') {
            resumePromise = p
              .then(() => finishUnlock(true))
              .catch(() => {})
              .finally(() => { resumePromise = null; });
          }
        } catch {
          resumePromise = null;
        }
      }
    }
    finishUnlock(false);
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
      pendingSfx = null;
      stopLoops();
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    } else {
      unlock();
      applyGains();
      startLoops();
      play('chime');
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
    const cleanIndoors = Boolean(nextIndoors);
    const cleanStorm = Math.max(0, Math.min(1, Number(storm) || 0));
    const changedIndoors = indoors !== cleanIndoors;
    const changedStorm = stormLevel !== cleanStorm
      && (cleanStorm === 0 || stormLevel === 0 || Math.abs(stormLevel - cleanStorm) > 0.001);
    if (!changedIndoors && !changedStorm) return;
    indoors = cleanIndoors;
    stormLevel = cleanStorm;
    applyGains();
    if (changedIndoors && unlocked && !muted) {
      if (indoors && !crackleTimer) crackleTimer = setTimeout(scheduleCrackle, 280);
      else if (!indoors && crackleTimer) { clearTimeout(crackleTimer); crackleTimer = null; }
    }
  }

  function playNow(kind) {
    if (muted || !ctx || ctx.state !== 'running') return false;
    const nowMs = performance.now();
    const cooldown = (kind === 'flap')
      ? 55
      : (kind === 'score')
        ? 70
        : (kind === 'catch' || kind === 'star' || kind === 'hit')
          ? 80
          : kind === 'shutter'
            ? 220
            : kind === 'chime'
              ? 250
              : kind === 'firework'
                ? 280
                : 600;
    const prevMs = lastSfx.get(kind);
    if (prevMs !== undefined && nowMs - prevMs < cooldown) return false;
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
    } else if (kind === 'fireworks') {
      [72, 76, 79, 84, 88].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.08, 0.5, 0.3, sfxGain));
    } else if (kind === 'firework') {
      // Soft muffled pop + crisp sparkle chime
      const popOsc = ctx.createOscillator();
      const popEnv = ctx.createGain();
      popOsc.type = 'triangle';
      popOsc.frequency.setValueAtTime(185 + Math.random() * 55, t);
      popOsc.frequency.exponentialRampToValueAtTime(48, t + 0.16);
      popEnv.gain.setValueAtTime(0.26, t);
      popEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      popOsc.connect(popEnv);
      popEnv.connect(sfxGain);
      popOsc.start(t);
      popOsc.stop(t + 0.19);
      const baseNote = [84, 88, 91][Math.floor(Math.random() * 3)];
      [baseNote, baseNote + 4, baseNote + 7].forEach((m, i) => {
        playBellNote(midiToHz(m), t + 0.04 + i * 0.055, 0.34, 0.2, sfxGain);
      });
    } else if (kind === 'catch') {
      [76, 84].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.04, 0.18, 0.34, sfxGain));
    } else if (kind === 'star') {
      [79, 84, 88, 91].forEach((m, i) => playBellNote(midiToHz(m), t + i * 0.045, 0.25, 0.38, sfxGain));
    } else if (kind === 'hit') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.14);
      env.gain.setValueAtTime(0.32, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.16);
    } else if (kind === 'flap') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(250, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.075);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.22, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (kind === 'score') {
      playBellNote(midiToHz(84), t, 0.17, 0.28, sfxGain);
      playBellNote(midiToHz(88), t + 0.035, 0.18, 0.2, sfxGain);
    }
    return true;
  }

  function play(kind) {
    if (muted) return false;
    if (!unlocked || !ctx || ctx.state !== 'running') unlock();
    if (!ctx) return false;
    if (ctx.state !== 'running') {
      if (resumePromise) pendingSfx = { kind, at: performance.now() };
      return false;
    }
    pendingSfx = null;
    return playNow(kind);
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

  function playPerfectCombo(combo = 1) {
    if (muted) return false;
    if (!unlocked || !ctx || ctx.state !== 'running') unlock();
    if (!ctx || ctx.state !== 'running') return false;
    const scale = [72, 74, 76, 79, 81, 84, 86, 88, 91, 96];
    const idx = Math.max(0, Math.min(scale.length - 1, Math.floor(Number(combo) || 1) - 1));
    const t = ctx.currentTime + 0.01;
    const note = scale[idx];
    playBellNote(midiToHz(note), t, 0.34, 0.36, sfxGain);
    playBellNote(midiToHz(Math.min(100, note + 7)), t + 0.055, 0.28, 0.24, sfxGain);
    return true;
  }

  return {
    get muted() { return muted; },
    get volume() { return volume; },
    get unlocked() { return unlocked; },
    get state() { return ctx ? ctx.state : 'idle'; },
    unlock,
    fadeIn,
    setMuted,
    toggleMute() { setMuted(!muted); },
    setVolume,
    setEnvironment,
    play,
    playPerfectCombo,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
