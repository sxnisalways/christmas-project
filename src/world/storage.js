// Player profile persistence in localStorage (Phase 2).
// Stored under its own key so photos added later stay separate and are never
// deleted if this record is missing or unreadable.
import { WARDROBE } from './outfit.js';

export const PROFILE_KEY = 'cw.v1.profile';
const PROBE_KEY = 'cw.v1.probe';
const SCHEMA_VERSION = 1;
export const DEFAULT_NAMES = ['Little Star', 'Snowbell', 'Mochi', 'Cocoa', 'Pippin', 'Frosty'];
export const DEFAULT_NAME = DEFAULT_NAMES[0];
export const MAX_NAME_LENGTH = 16;

export function pickDefaultName(random = Math.random) {
  return DEFAULT_NAMES[Math.floor(random() * DEFAULT_NAMES.length)] || DEFAULT_NAME;
}
export const DEFAULT_BIO = 'Merry Christmas!';
export const MAX_BIO_LENGTH = 40;

const THAI_MONTHS = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

// Build the allowed values for each look key directly from WARDROBE.
const ALLOWED_LOOK = Object.fromEntries(
  WARDROBE.filter((cat) => cat.id !== 'set' && cat.id !== 'mascot')
    .map((cat) => [cat.id, new Set(cat.options.map((o) => o.patch[cat.id]))]),
);
const LOOK_KEYS = Object.keys(ALLOWED_LOOK);

// Normalize a nickname: trim outer whitespace, collapse control chars, cap at
// MAX_NAME_LENGTH Unicode code points, fall back to DEFAULT_NAME when empty.
export function sanitizeName(raw, fallback = DEFAULT_NAME) {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim();
  const chars = Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('').trim();
  return chars || fallback;
}

export function clampNameInput(raw) {
  if (typeof raw !== 'string') return '';
  return Array.from(raw.replace(/[\r\n\t]/g, ' ')).slice(0, MAX_NAME_LENGTH).join('');
}

export function sanitizeBio(raw) {
  if (typeof raw !== 'string') return DEFAULT_BIO;
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim();
  const chars = Array.from(cleaned).slice(0, MAX_BIO_LENGTH).join('').trim();
  return chars || DEFAULT_BIO;
}

export function clampBioInput(raw) {
  if (typeof raw !== 'string') return '';
  return Array.from(raw.replace(/[\r\n\t]/g, ' ')).slice(0, MAX_BIO_LENGTH).join('');
}

export function todayIso(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatThaiDate(iso) {
  const match = typeof iso === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return '';
  const year = Number(match[1]) + 543;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${day} ${THAI_MONTHS[month - 1]} ${year}`;
}

export function sanitizeLook(raw, fallback) {
  const base = { ...fallback };
  if (!raw || typeof raw !== 'object') return base;
  for (const key of LOOK_KEYS) {
    if (Object.prototype.hasOwnProperty.call(raw, key) && ALLOWED_LOOK[key].has(raw[key])) {
      base[key] = raw[key];
    }
  }
  return base;
}

function probeStorage(store) {
  if (!store) return false;
  try {
    store.setItem(PROBE_KEY, '1');
    const ok = store.getItem(PROBE_KEY) === '1';
    store.removeItem(PROBE_KEY);
    return ok;
  } catch {
    return false;
  }
}

export function createPlayerStorage(defaultLook, store = null) {
  let backend = store;
  if (!backend) {
    try {
      backend = window.localStorage;
    } catch {
      backend = null;
    }
  }

  let canSave = probeStorage(backend);
  let state = {
    v: SCHEMA_VERSION,
    name: pickDefaultName(),
    bio: DEFAULT_BIO,
    joined: null,
    look: { ...defaultLook },
    onboarded: false,
  };

  // Load saved profile if present. Never delete other keys if unreadable.
  if (backend) {
    try {
      const raw = backend.getItem(PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.v === SCHEMA_VERSION) {
          state = {
            v: SCHEMA_VERSION,
            name: sanitizeName(parsed.name),
            bio: sanitizeBio(parsed.bio),
            joined: typeof parsed.joined === 'string' && formatThaiDate(parsed.joined) ? parsed.joined : null,
            look: sanitizeLook(parsed.look, defaultLook),
            onboarded: parsed.onboarded === true,
          };
        }
      }
    } catch {
      // Unreadable or blocked: keep defaults without deleting anything.
    }
  }

  function persist() {
    if (!state.joined) state.joined = todayIso();
    if (!backend) {
      canSave = false;
      return false;
    }
    try {
      backend.setItem(PROFILE_KEY, JSON.stringify(state));
      canSave = true;
      return true;
    } catch {
      canSave = false;
      return false;
    }
  }

  return {
    get canSave() { return canSave; },
    get onboarded() { return state.onboarded; },
    get name() { return state.name; },
    get bio() { return state.bio; },
    get joined() { return state.joined || todayIso(); },
    get joinedText() { return formatThaiDate(state.joined || todayIso()); },
    get look() { return { ...state.look }; },
    completeOnboarding(rawName, currentLook) {
      state.name = sanitizeName(rawName, pickDefaultName());
      if (currentLook) state.look = sanitizeLook(currentLook, state.look);
      state.onboarded = true;
      return persist();
    },
    setName(rawName) {
      state.name = sanitizeName(rawName, state.name || DEFAULT_NAME);
      return persist();
    },
    setBio(rawBio) {
      state.bio = sanitizeBio(rawBio);
      return persist();
    },
    setLook(look) {
      state.look = sanitizeLook(look, state.look);
      return persist();
    },
  };
}
