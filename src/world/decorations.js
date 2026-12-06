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
      { id: 'angel', label: 'นางฟ้าทอง', swatches: ['#fff1b4', '#ffd35a'] },
      { id: 'santa-hat', label: 'หมวกซานต้า', swatches: ['#d23f4c', '#ffffff'] },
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
      { id: 'aurora', label: 'แสงออโรรา', swatches: ['#62f57e', '#8ef2ff', '#b9a4f0'] },
      { id: 'golden-snow', label: 'ทอง-หิมะ', swatches: ['#ffd35a', '#ffffff'] },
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
      { id: 'gold-royal', label: 'ทองหรู', swatches: ['#ffd35a', '#fff1b4', '#d23f4c'] },
      { id: 'aurora', label: 'พาสเทล', swatches: ['#8ef2ff', '#b9a4f0', '#62f57e'] },
    ],
  },
  {
    id: 'bows',
    label: 'โบว์',
    options: [
      { id: 'red', label: 'โบว์แดง', swatches: ['#d23f4c', '#f36a68'] },
      { id: 'gold', label: 'โบว์ทอง', swatches: ['#ffd35a', '#fff1b4'] },
      { id: 'holly', label: 'โบว์ฮอลลี่', swatches: ['#3fae5a', '#d23f4c'] },
      { id: 'ice', label: 'โบว์น้ำแข็ง', swatches: ['#70b8ff', '#e4fbff'] },
      { id: 'pink', label: 'โบว์ชมพู', swatches: ['#f6a5c0', '#fff8e6'] },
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
      { id: 'stockings', label: 'ถุงเท้าซานต้า', swatches: ['#d23f4c', '#ffffff'] },
      { id: 'gifts', label: 'กล่องของขวัญ', swatches: ['#ffd35a', '#d23f4c', '#3fae5a'] },
      { id: 'stars', label: 'ดาวจิวเวล', swatches: ['#ffd35a', '#8ef2ff'] },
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

export const SNOWMAN_KEY = 'cw.v1.snowman';
export const DEFAULT_SNOWMAN_NAME = 'Snowy';
export const MAX_SNOWMAN_NAME = 16;
export const MAX_SNOWMAN_MESSAGE = 40;

export const DEFAULT_SNOWMAN_PARTS = {
  body: 'classic',
  hat: 'tophat',
  scarf: 'red',
  nose: 'carrot',
  face: 'smile',
  arms: 'sticks',
  prop: 'buttons',
};

export const SNOWMAN_CATEGORIES = [
  {
    id: 'body',
    label: 'ทรงตัว',
    options: [
      { id: 'classic', label: 'คลาสสิก 3 ชั้น', swatches: ['#ffffff', '#e9e0fb'] },
      { id: 'chubby', label: 'กลมปุ๊กปิ๊ก', swatches: ['#ffffff', '#ffd35a'] },
      { id: 'tall', label: 'สูงเพรียว', swatches: ['#e9e0fb', '#9ff5ff'] },
      { id: 'frost', label: 'คริสตัลน้ำแข็ง', swatches: ['#9ff5ff', '#70b8ff'] },
    ],
  },
  {
    id: 'hat',
    label: 'หมวก',
    options: [
      { id: 'tophat', label: 'หมวกทรงสูง', swatches: ['#3c3852', '#d23f4c'] },
      { id: 'santa', label: 'หมวกซานต้า', swatches: ['#d23f4c', '#ffffff'] },
      { id: 'beanie', label: 'ไหมพรม', swatches: ['#5a6fd0', '#f7ece8'] },
      { id: 'antlers', label: 'เขากวาง', swatches: ['#8a5a3c', '#b9714a'] },
      { id: 'crown', label: 'มงกุฎทอง', swatches: ['#ffd35a', '#d23f4c'] },
      { id: 'earmuffs', label: 'ที่ปิดหู', swatches: ['#f6a5c0', '#ffffff'] },
      { id: 'beret', label: 'หมวกเบเรต์', swatches: ['#8f6ad0', '#b9a4f0'] },
      { id: 'none', label: 'ไม่ใส่หมวก', swatches: ['#4a5678'] },
    ],
  },
  {
    id: 'scarf',
    label: 'ผ้าพันคอ',
    options: [
      { id: 'red', label: 'แดงคลาสสิก', swatches: ['#d23f4c', '#f36a68'] },
      { id: 'striped', label: 'ลายเขียวแดง', swatches: ['#d23f4c', '#3fae5a'] },
      { id: 'ice', label: 'ฟ้าหิมะ', swatches: ['#4f8be8', '#9ff5ff'] },
      { id: 'gold', label: 'ทองหรู', swatches: ['#ffd35a', '#fff1b4'] },
      { id: 'pink', label: 'ชมพูอุ่น', swatches: ['#e87a96', '#ffd4e2'] },
      { id: 'bowtie', label: 'โบว์หูกระต่าย', swatches: ['#d23f4c', '#ffd35a'] },
      { id: 'none', label: 'ไม่ใส่', swatches: ['#4a5678'] },
    ],
  },
  {
    id: 'nose',
    label: 'จมูก',
    options: [
      { id: 'carrot', label: 'แครอท', swatches: ['#f08a3c'] },
      { id: 'berry', label: 'จมูกแดง', swatches: ['#d23f4c'] },
      { id: 'button', label: 'ถ่านจิ๋ว', swatches: ['#241639'] },
      { id: 'ice', label: 'คริสตัล', swatches: ['#8ef2ff', '#e4fbff'] },
    ],
  },
  {
    id: 'face',
    label: 'หน้าตา',
    options: [
      { id: 'smile', label: 'ยิ้มคลาสสิก', swatches: ['#241639', '#ffffff'] },
      { id: 'happy', label: 'อารมณ์ดี', swatches: ['#241639', '#f59a9a'] },
      { id: 'cute', label: 'ตาแป๋ว', swatches: ['#241639', '#f6a5c0'] },
      { id: 'wink', label: 'ขยิบตา', swatches: ['#241639', '#ffd35a'] },
      { id: 'cool', label: 'แว่นกันแดด', swatches: ['#231a34', '#8ef2ff'] },
    ],
  },
  {
    id: 'arms',
    label: 'แขน',
    options: [
      { id: 'sticks', label: 'กิ่งไม้', swatches: ['#5c2f2b'] },
      { id: 'wave', label: 'ชูมือทักทาย', swatches: ['#8d4f38', '#ffd35a'] },
      { id: 'broom', label: 'ถือไม้กวาด', swatches: ['#b9714a', '#ffd35a'] },
      { id: 'lantern', label: 'ถือโคมไฟ', swatches: ['#ffd35a', '#fff1b4'] },
      { id: 'gift', label: 'ถือของขวัญ', swatches: ['#d23f4c', '#ffd35a'] },
      { id: 'candy', label: 'ถือไม้เท้า', swatches: ['#d23f4c', '#ffffff'] },
    ],
  },
  {
    id: 'prop',
    label: 'ของประดับ',
    options: [
      { id: 'buttons', label: 'กระดุมถ่าน', swatches: ['#241639'] },
      { id: 'heart', label: 'หัวใจแดง', swatches: ['#d23f4c', '#f6a5c0'] },
      { id: 'star', label: 'ดาวทอง', swatches: ['#ffd35a', '#fff1b4'] },
      { id: 'holly', label: 'พวงฮอลลี่', swatches: ['#3fae5a', '#d23f4c'] },
      { id: 'bell', label: 'กระดิ่งทอง', swatches: ['#ffd35a', '#fff1b4'] },
      { id: 'snowflake', label: 'เกล็ดหิมะ', swatches: ['#8ef2ff', '#ffffff'] },
    ],
  },
];

const ALLOWED_SNOWMAN = Object.fromEntries(
  SNOWMAN_CATEGORIES.map((cat) => [cat.id, new Set(cat.options.map((o) => o.id))]),
);

function clampText(raw, max) {
  if (typeof raw !== 'string') return '';
  return Array.from(raw.replace(/[\r\n\t]+/g, ' ')).slice(0, max).join('');
}

export function sanitizeSnowmanParts(raw) {
  const out = { ...DEFAULT_SNOWMAN_PARTS };
  if (!raw || typeof raw !== 'object') return out;
  for (const key of Object.keys(DEFAULT_SNOWMAN_PARTS)) {
    if (typeof raw[key] === 'string' && ALLOWED_SNOWMAN[key].has(raw[key])) {
      out[key] = raw[key];
    }
  }
  return out;
}

export function createSnowmanStorage(store = null) {
  let backend = store;
  if (!backend) {
    try {
      backend = window.localStorage;
    } catch {
      backend = null;
    }
  }

  let data = {
    name: DEFAULT_SNOWMAN_NAME,
    message: '',
    parts: { ...DEFAULT_SNOWMAN_PARTS },
  };
  let customized = false;

  if (backend) {
    try {
      const raw = backend.getItem(SNOWMAN_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.v === SCHEMA_VERSION) {
          const cleanName = clampText(parsed.name, MAX_SNOWMAN_NAME).trim() || DEFAULT_SNOWMAN_NAME;
          const cleanMsg = clampText(parsed.message, MAX_SNOWMAN_MESSAGE).trim();
          data = {
            name: cleanName,
            message: cleanMsg,
            parts: sanitizeSnowmanParts(parsed.parts),
          };
          customized = true;
        }
      }
    } catch {
      // Unreadable record: keep defaults without deleting other keys.
    }
  }

  function save(next) {
    const cleanName = clampText(next && next.name, MAX_SNOWMAN_NAME).trim() || DEFAULT_SNOWMAN_NAME;
    const cleanMsg = clampText(next && next.message, MAX_SNOWMAN_MESSAGE).trim();
    data = {
      name: cleanName,
      message: cleanMsg,
      parts: sanitizeSnowmanParts(next && next.parts),
    };
    customized = true;
    if (!backend) return false;
    try {
      backend.setItem(SNOWMAN_KEY, JSON.stringify({
        v: SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        ...data,
      }));
      return true;
    } catch {
      return false;
    }
  }

  return {
    get data() { return { name: data.name, message: data.message, parts: { ...data.parts } }; },
    get customized() { return customized; },
    save,
  };
}
