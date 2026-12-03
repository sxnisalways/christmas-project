// Phase 3 decoration catalogues and localStorage persistence for the village
// Christmas tree (Step 1) and custom snowman (Step 2).
// Stored under compact versioned JSON keys designed to map directly to
// Supabase columns in Phase 4.

export const TREE_KEY = 'cw.v1.tree';
const SCHEMA_VERSION = 1;

export const DEFAULT_TREE = {
  topper: 'gold-star',
  lights: 'warm',
  baubles: 'classic',
  bows: 'red',
  ornaments: 'classic',
};

export const TREE_CATEGORIES = [
  {
    id: 'topper',
    label: 'ยอดต้นไม้',
    options: [
      { id: 'gold-star', label: 'ดาวทอง', swatches: ['#ffd35a', '#fff1b4'] },
      { id: 'ice-star', label: 'ดาวคริสตัล', swatches: ['#8ef2ff', '#e4fbff'] },
      { id: 'red-bow', label: 'โบว์ยักษ์', swatches: ['#d23f4c', '#ffd35a'] },
      { id: 'snowflake', label: 'เกล็ดหิมะทอง', swatches: ['#fff1b4', '#9ff5ff'] },
    ],
  },
  {
    id: 'lights',
    label: 'ไฟประดับ',
    options: [
      { id: 'warm', label: 'ไฟอุ่น', swatches: ['#fff1b4', '#ffd35a'] },
      { id: 'rainbow', label: 'หลากสี', swatches: ['#f36a68', '#62f57e', '#8ef2ff'] },
      { id: 'frost', label: 'น้ำแข็ง', swatches: ['#8ef2ff', '#ffffff', '#9aaeff'] },
      { id: 'rose', label: 'ชมพูทอง', swatches: ['#f6a5c0', '#ffd35a', '#fff8e6'] },
    ],
  },
  {
    id: 'baubles',
    label: 'ลูกบอล',
    options: [
      { id: 'classic', label: 'แดง-ทอง', swatches: ['#d23f4c', '#ffd35a', '#5a6fd0'] },
      { id: 'frost', label: 'ฟ้า-เงิน', swatches: ['#70b8ff', '#e8f4ff', '#8f7ad0'] },
      { id: 'candy', label: 'ลูกกวาด', swatches: ['#f6a5c0', '#b9a4f0', '#ffd35a'] },
      { id: 'emerald', label: 'มรกต-ทอง', swatches: ['#3fae5a', '#ffd35a', '#d23f4c'] },
    ],
  },
  {
    id: 'bows',
    label: 'โบว์',
    options: [
      { id: 'red', label: 'โบว์แดง', swatches: ['#d23f4c', '#f36a68'] },
      { id: 'gold', label: 'โบว์ทอง', swatches: ['#ffd35a', '#fff1b4'] },
      { id: 'holly', label: 'โบว์ฮอลลี่', swatches: ['#3fae5a', '#d23f4c'] },
      { id: 'none', label: 'ไม่ติดโบว์', swatches: ['#4a5678'] },
    ],
  },
  {
    id: 'ornaments',
    label: 'ของแขวน',
    options: [
      { id: 'classic', label: 'เรียบง่าย', swatches: ['#3f8f6a', '#ffd35a'] },
      { id: 'bells', label: 'ระฆังทอง', swatches: ['#ffd35a', '#d23f4c'] },
      { id: 'candy', label: 'แคนดี้เคน', swatches: ['#d23f4c', '#ffffff'] },
      { id: 'cookies', label: 'คุกกี้ขิง', swatches: ['#b9714a', '#fff1b4'] },
      { id: 'festive', label: 'ครบชุด', swatches: ['#ffd35a', '#d23f4c', '#8ef2ff'] },
    ],
  },
];

const ALLOWED_TREE = Object.fromEntries(
  TREE_CATEGORIES.map((cat) => [cat.id, new Set(cat.options.map((o) => o.id))]),
);

export function sanitizeTreeConfig(raw) {
  const out = { ...DEFAULT_TREE };
  if (!raw || typeof raw !== 'object') return out;
  for (const key of Object.keys(DEFAULT_TREE)) {
    if (typeof raw[key] === 'string' && ALLOWED_TREE[key].has(raw[key])) {
      out[key] = raw[key];
    }
  }
  return out;
}

export function createTreeStorage(store = null) {
  let backend = store;
  if (!backend) {
    try {
      backend = window.localStorage;
    } catch {
      backend = null;
    }
  }

  let config = { ...DEFAULT_TREE };
  let customized = false;

  if (backend) {
    try {
      const raw = backend.getItem(TREE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.v === SCHEMA_VERSION) {
          config = sanitizeTreeConfig(parsed.config);
          customized = true;
        }
      }
    } catch {
      // Unreadable record: keep defaults without deleting other keys.
    }
  }

  function save(nextConfig) {
    config = sanitizeTreeConfig(nextConfig);
    customized = true;
    if (!backend) return false;
    try {
      backend.setItem(TREE_KEY, JSON.stringify({
        v: SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        config,
      }));
      return true;
    } catch {
      return false;
    }
  }

  return {
    get config() { return { ...config }; },
    get customized() { return customized; },
    save,
  };
}
