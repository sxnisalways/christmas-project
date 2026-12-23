// Community & Online Presence service (Phase 4).
// Supports three modes transparently:
//   - 'supabase': live backend when BACKEND_CONFIG / window.CW_BACKEND is configured
//   - 'offline':  default when unconfigured (0 network requests, 0 console errors)
//   - 'mock':     local test mode (?mock=1 or enableMock()) for verifying Visitors & Board
import { formatThaiDate, sanitizeBio, sanitizeLook, sanitizeName, todayIso } from '../world/storage.js';
import { sanitizeBoardCaption } from '../world/photos.js';
import { censorText } from './profanity.js';
import { isBackendConfigured, resolveBackendConfig } from './config.js';
import { createSupabaseClient } from './supabase-client.js';

const HEARTBEAT_MS = 45000;
const ONLINE_WINDOW_MS = 2 * 60 * 1000;

export const WISH_KEY = 'cw.v1.wish';
export const WISH_REACTION_KEY = 'cw.v1.wish_reactions';
export const WISH_REACTION_EMOJIS = ['heart', 'tree', 'sparkle'];
export const MINIGAME_BEST_KEY = 'cw.v1.minigame_best';
export const STACK_BEST_KEY = 'cw.v1.stack_best';
export const BAKERY_BEST_KEY = 'cw.v2.bakery_best';
export const FLAPPY_BEST_KEY = 'cw.v1.flappy_best';
export const MAX_WISH_RECIPIENT = 24;
export const MAX_WISH_MESSAGE = 120;
export const WISH_ORNAMENTS = ['star', 'bell', 'gift', 'flake', 'bauble', 'heart'];
export const WISH_ALIASES = [
  'ซานต้าลับ 🎅',
  'เอลฟ์ลับ 🧝',
  'กวางแอบส่อง 🦌',
  'ตุ๊กตาหิมะ ⛄',
  'คุกกี้ขิง 🍪',
  'ใครสักคน 👀',
];

const MOCK_MINIGAME_SCORES = [
  { player_id: 'mock-merry', player_name: 'Merry', best_score: 240, updated_at: '2026-12-20T14:30:00Z' },
  { player_id: 'mock-snowy', player_name: 'Snowy', best_score: 190, updated_at: '2026-12-20T13:15:00Z' },
  { player_id: 'mock-winter', player_name: 'Winter', best_score: 160, updated_at: '2026-12-20T12:00:00Z' },
  { player_id: 'mock-cookie', player_name: 'Cookie', best_score: 130, updated_at: '2026-12-20T10:45:00Z' },
  { player_id: 'mock-noel', player_name: 'Noel', best_score: 100, updated_at: '2026-12-20T09:20:00Z' },
];

const MOCK_STACK_SCORES = [
  { player_id: 'mock-merry', player_name: 'Merry', best_floors: 22, updated_at: '2026-12-20T14:30:00Z' },
  { player_id: 'mock-snowy', player_name: 'Snowy', best_floors: 18, updated_at: '2026-12-20T13:15:00Z' },
  { player_id: 'mock-winter', player_name: 'Winter', best_floors: 15, updated_at: '2026-12-20T12:00:00Z' },
  { player_id: 'mock-cookie', player_name: 'Cookie', best_floors: 12, updated_at: '2026-12-20T10:45:00Z' },
  { player_id: 'mock-noel', player_name: 'Noel', best_floors: 9, updated_at: '2026-12-20T09:20:00Z' },
];

const MOCK_BAKERY_SCORES = [
  { player_id: 'mock-merry', player_name: 'Merry', best_score: 320, updated_at: '2026-12-20T14:30:00Z' },
  { player_id: 'mock-snowy', player_name: 'Snowy', best_score: 260, updated_at: '2026-12-20T13:15:00Z' },
  { player_id: 'mock-winter', player_name: 'Winter', best_score: 210, updated_at: '2026-12-20T12:00:00Z' },
  { player_id: 'mock-cookie', player_name: 'Cookie', best_score: 175, updated_at: '2026-12-20T10:45:00Z' },
  { player_id: 'mock-noel', player_name: 'Noel', best_score: 140, updated_at: '2026-12-20T09:20:00Z' },
];

const MOCK_FLAPPY_SCORES = [
  { player_id: 'mock-merry', player_name: 'Merry', best_score: 42, updated_at: '2026-12-20T14:30:00Z' },
  { player_id: 'mock-snowy', player_name: 'Snowy', best_score: 31, updated_at: '2026-12-20T13:15:00Z' },
  { player_id: 'mock-winter', player_name: 'Winter', best_score: 24, updated_at: '2026-12-20T12:00:00Z' },
  { player_id: 'mock-cookie', player_name: 'Cookie', best_score: 17, updated_at: '2026-12-20T10:45:00Z' },
  { player_id: 'mock-noel', player_name: 'Noel', best_score: 11, updated_at: '2026-12-20T09:20:00Z' },
];

function readLocalBestScore() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(MINIGAME_BEST_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const val = Number(parsed && parsed.bestScore);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

function writeLocalBestScore(score, playerName = '') {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(MINIGAME_BEST_KEY, JSON.stringify({
      v: 1,
      bestScore: Math.max(0, Math.floor(Number(score) || 0)),
      playerName: sanitizeName(playerName),
      updatedAt: new Date().toISOString(),
    }));
    return true;
  } catch {
    return false;
  }
}

function readLocalBestStackFloors() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(STACK_BEST_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const val = Number(parsed && parsed.bestFloors);
    return Number.isFinite(val) && val > 0 ? Math.min(999, Math.floor(val)) : 0;
  } catch {
    return 0;
  }
}

function writeLocalBestStackFloors(floors, playerName = '') {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(STACK_BEST_KEY, JSON.stringify({
      v: 1,
      bestFloors: Math.max(0, Math.min(999, Math.floor(Number(floors) || 0))),
      playerName: sanitizeName(playerName),
      updatedAt: new Date().toISOString(),
    }));
    return true;
  } catch {
    return false;
  }
}

function readLocalBestBakeryScore() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(BAKERY_BEST_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const val = Number(parsed && parsed.bestScore);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

function writeLocalBestBakeryScore(score, playerName = '') {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(BAKERY_BEST_KEY, JSON.stringify({
      v: 2,
      bestScore: Math.max(0, Math.floor(Number(score) || 0)),
      playerName: sanitizeName(playerName),
      updatedAt: new Date().toISOString(),
    }));
    return true;
  } catch {
    return false;
  }
}

function clearLocalBestBakeryScore() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.removeItem(BAKERY_BEST_KEY);
    return true;
  } catch {
    return false;
  }
}

function readLocalBestFlappyScore() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(FLAPPY_BEST_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const val = Number(parsed && parsed.bestScore);
    return Number.isFinite(val) && val > 0 ? Math.min(99999, Math.floor(val)) : 0;
  } catch {
    return 0;
  }
}

function writeLocalBestFlappyScore(score, playerName = '') {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(FLAPPY_BEST_KEY, JSON.stringify({
      v: 1,
      bestScore: Math.max(0, Math.min(99999, Math.floor(Number(score) || 0))),
      playerName: sanitizeName(playerName),
      updatedAt: new Date().toISOString(),
    }));
    return true;
  } catch {
    return false;
  }
}

function isInvalidUuidError(err) {
  if (!err) return false;
  const msg = `${err.message || ''} ${err.detail || ''}`.toLowerCase();
  const status = Number(err.status);
  return status === 400 && (msg.includes('22p02') || msg.includes('uuid'));
}

const MOCK_WISH_REACTIONS = [
  { wish_user_id: 'mock-merry', reactor_user_id: 'mock-snowy', emoji: 'heart' },
  { wish_user_id: 'mock-merry', reactor_user_id: 'mock-winter', emoji: 'tree' },
  { wish_user_id: 'mock-merry', reactor_user_id: 'mock-cookie', emoji: 'sparkle' },
  { wish_user_id: 'mock-snowy', reactor_user_id: 'mock-noel', emoji: 'heart' },
  { wish_user_id: 'mock-winter', reactor_user_id: 'mock-merry', emoji: 'sparkle' },
  { wish_user_id: 'mock-cookie', reactor_user_id: 'mock-jingle', emoji: 'tree' },
  { wish_user_id: 'mock-noel', reactor_user_id: 'mock-snowy', emoji: 'heart' },
  { wish_user_id: 'mock-jingle', reactor_user_id: 'mock-merry', emoji: 'heart' },
];

function readLocalReactions() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(WISH_REACTION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch {
    return {};
  }
}

function writeLocalReactions(data) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(WISH_REACTION_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function emptyReactionEntry() {
  return { heart: 0, tree: 0, sparkle: 0, mine: { heart: false, tree: false, sparkle: false } };
}

function buildReactionMapFromRows(rows, selfId) {
  const map = {};
  if (!Array.isArray(rows)) return map;
  for (const r of rows) {
    const wishId = String(r.wish_user_id || '');
    const emoji = String(r.emoji || '');
    if (!wishId || !WISH_REACTION_EMOJIS.includes(emoji)) continue;
    if (!map[wishId]) map[wishId] = emptyReactionEntry();
    map[wishId][emoji] += 1;
    if (selfId && String(r.reactor_user_id || '') === selfId) {
      map[wishId].mine[emoji] = true;
    }
  }
  return map;
}

function buildLocalReactionMap() {
  const local = readLocalReactions();
  const map = {};
  for (const [wishId, list] of Object.entries(local)) {
    if (!Array.isArray(list)) continue;
    for (const emoji of list) {
      if (!WISH_REACTION_EMOJIS.includes(emoji)) continue;
      if (!map[wishId]) map[wishId] = emptyReactionEntry();
      map[wishId][emoji] += 1;
      map[wishId].mine[emoji] = true;
    }
  }
  return map;
}

export function sanitizeWishOrnament(raw) {
  return typeof raw === 'string' && WISH_ORNAMENTS.includes(raw) ? raw : 'star';
}

export function clampWishRecipient(raw) {
  if (typeof raw !== 'string') return '';
  return Array.from(raw.replace(/[\r\n\t]+/g, ' ')).slice(0, MAX_WISH_RECIPIENT).join('');
}

export function sanitizeWishRecipient(raw) {
  return clampWishRecipient(raw).trim();
}

export function clampWishMessage(raw) {
  if (typeof raw !== 'string') return '';
  return Array.from(raw.replace(/[\r\n\t]+/g, ' ')).slice(0, MAX_WISH_MESSAGE).join('');
}

export function sanitizeWishMessage(raw) {
  return clampWishMessage(raw).trim();
}

const MOCK_TREE_WISHES = [
  {
    user_id: 'mock-merry',
    nickname: 'Merry',
    ornament: 'star',
    recipient: 'ทุกคนในหมู่บ้าน',
    message: 'ขอให้คริสต์มาสปีนี้อบอุ่นและเต็มไปด้วยรอยยิ้มนะ!',
    updated_at: '2026-12-20T14:30:00Z',
  },
  {
    user_id: 'mock-snowy',
    nickname: 'Snowy',
    ornament: 'flake',
    recipient: 'Noel',
    message: 'คืนนี้มาดูฝนดาวตกด้วยกันริมสะพานนะ',
    updated_at: '2026-12-20T13:15:00Z',
  },
  {
    user_id: 'mock-winter',
    nickname: 'Winter',
    ornament: 'gift',
    recipient: '',
    message: 'ขอให้ทุกคำอธิษฐานเป็นจริง และปีใหม่มีแต่เรื่องดีๆ',
    updated_at: '2026-12-20T12:00:00Z',
  },
  {
    user_id: 'mock-cookie',
    nickname: 'Cookie',
    ornament: 'bell',
    recipient: 'เพื่อนใหม่ทุกคน',
    message: 'แวะมากินโกโก้ร้อนกับคุกกี้ขิงได้เสมอนะ',
    updated_at: '2026-12-20T10:45:00Z',
  },
  {
    user_id: 'mock-noel',
    nickname: 'Noel',
    ornament: 'bauble',
    recipient: 'Snowy',
    message: 'Merry Christmas! ขอบคุณที่เป็นเพื่อนกันในปีนี้',
    updated_at: '2026-12-20T09:20:00Z',
  },
  {
    user_id: 'mock-jingle',
    nickname: 'Jingle',
    ornament: 'heart',
    recipient: 'คนสำคัญ',
    message: 'ขอให้สุขภาพแข็งแรง หลับฝันดีทุกคืนเลย',
    updated_at: '2026-12-20T08:10:00Z',
  },
];

function normalizeWishRow(row) {
  const name = censorText(sanitizeName(row.nickname || row.name));
  return {
    userId: String(row.user_id || row.userId || ''),
    name,
    anonymous: Boolean(row.anonymous) || WISH_ALIASES.includes(name),
    ornament: sanitizeWishOrnament(row.ornament),
    recipient: censorText(sanitizeWishRecipient(row.recipient)),
    message: censorText(sanitizeWishMessage(row.message)),
    updatedAt: typeof row.updated_at === 'string'
      ? row.updated_at
      : (typeof row.updatedAt === 'string' ? row.updatedAt : new Date().toISOString()),
  };
}

function readLocalWish() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(WISH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const msg = sanitizeWishMessage(parsed.message);
    if (!msg) return null;
    return normalizeWishRow({ ...parsed, message: msg });
  } catch {
    return null;
  }
}

function writeLocalWish(wish) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    if (!wish) {
      window.localStorage.removeItem(WISH_KEY);
      return true;
    }
    window.localStorage.setItem(WISH_KEY, JSON.stringify({
      v: 1,
      userId: wish.userId,
      name: wish.name,
      anonymous: Boolean(wish.anonymous),
      ornament: wish.ornament,
      recipient: wish.recipient,
      message: wish.message,
      updatedAt: wish.updatedAt,
    }));
    return true;
  } catch {
    return false;
  }
}

function isMissingTableError(err) {
  if (!err) return false;
  const msg = `${err.message || ''} ${err.detail || ''}`.toLowerCase();
  const status = Number(err.status);
  return status === 404
    || msg.includes('(404)')
    || msg.includes('42p01')
    || msg.includes('pgrst205')
    || msg.includes('does not exist')
    || msg.includes('could not find the table');
}

const MOCK_VISITORS = [
  {
    user_id: 'mock-merry',
    nickname: 'Merry',
    bio: 'ชอบดูแสงเหนือกับซานต้ามาก!',
    look: { hair: '#e2bd7a', coat: '#c63d4f', legs: '#8e2742', style: 'long', hat: 'santa', scarf: '#f7ece8' },
    joined_date: '2026-12-01',
    featured_photo_url: null,
    is_online: true,
  },
  {
    user_id: 'mock-snowy',
    nickname: 'Snowy',
    bio: 'ปั้นตุ๊กตาหิมะอยู่หน้าบอร์ดนะ',
    look: { hair: '#cfcbe8', coat: '#5a6fd0', legs: '#2f2c50', style: 'short', hat: 'beanie', scarf: '#f7ece8' },
    joined_date: '2026-12-02',
    featured_photo_url: null,
    is_online: true,
  },
  {
    user_id: 'mock-winter',
    nickname: 'Winter',
    bio: 'Merry Christmas ทุกคน!',
    look: { hair: '#5a468a', coat: '#8f6ad0', legs: '#3a3560', style: 'twin', hat: 'antlers', scarf: '#ffd35a' },
    joined_date: '2026-11-29',
    featured_photo_url: null,
    is_online: true,
  },
  {
    user_id: 'mock-cookie',
    nickname: 'Cookie',
    bio: 'แวะกินขนมที่ Bakery กันไหม',
    look: { hair: '#a8603c', coat: '#3f8f6a', legs: '#5c3a2e', style: 'short', hat: false, scarf: '#d23f4c' },
    joined_date: '2026-12-01',
    featured_photo_url: null,
    is_online: true,
  },
  {
    user_id: 'mock-noel',
    nickname: 'Noel',
    bio: 'รอฝนดาวตกคืนนี้อยู่เลย',
    look: { hair: '#241b33', coat: '#e87a96', legs: '#3a3560', style: 'long', hat: 'beanie', scarf: '#6a5cae' },
    joined_date: '2026-11-30',
    featured_photo_url: null,
    is_online: true,
  },
  {
    user_id: 'mock-jingle',
    nickname: 'Jingle',
    bio: 'ชุดเรนเดียร์พร้อมแล้ว!',
    look: { hair: '#6b3a2e', coat: '#8a5a3c', legs: '#5c3a2e', style: 'short', hat: 'antlers', scarf: '#d23f4c' },
    joined_date: '2026-12-02',
    featured_photo_url: null,
    is_online: true,
  },
  {
    user_id: 'mock-frost',
    nickname: 'Frost',
    bio: 'สเก็ตน้ำแข็งสนุกมาก',
    look: { hair: '#cfcbe8', coat: '#f7e6d8', legs: '#245c48', style: 'twin', hat: 'santa', scarf: '#2f8f5c' },
    joined_date: '2026-12-02',
    featured_photo_url: null,
    is_online: true,
  },
  {
    user_id: 'mock-cocoa',
    nickname: 'Cocoa',
    bio: 'แวะมาชิมโกโก้ร้อนแล้วกลับบ้านนะ',
    look: { hair: '#6b3a2e', coat: '#8a5a3c', legs: '#3a3560', style: 'long', hat: 'beanie', scarf: '#ffd35a' },
    joined_date: '2026-11-28',
    featured_photo_url: null,
    is_online: false,
  },
  {
    user_id: 'mock-holly',
    nickname: 'Holly',
    bio: 'แต่งต้นคริสต์มาสเสร็จแล้ว!',
    look: { hair: '#241b33', coat: '#3f8f6a', legs: '#8e2742', style: 'short', hat: 'santa', scarf: '#d23f4c' },
    joined_date: '2026-11-30',
    featured_photo_url: null,
    is_online: false,
  },
];

function normalizePlayerRow(row, defaultLook) {
  const joined = typeof row.joined_date === 'string' && formatThaiDate(row.joined_date)
    ? row.joined_date
    : todayIso();
  const seenMs = row.last_seen_at ? Date.parse(row.last_seen_at) : Date.now();
  const fresh = Number.isFinite(seenMs) ? (Date.now() - seenMs) <= ONLINE_WINDOW_MS : true;
  return {
    id: String(row.user_id),
    name: censorText(sanitizeName(row.nickname)),
    bio: censorText(sanitizeBio(row.bio)),
    look: sanitizeLook(row.look, defaultLook),
    joined,
    joinedText: formatThaiDate(joined),
    featuredPhotoUrl: typeof row.featured_photo_url === 'string' && row.featured_photo_url.startsWith('http')
      ? row.featured_photo_url
      : null,
    online: row.is_online !== false && fresh,
  };
}

function normalizeBoardRow(row) {
  const taken = typeof row.taken_date === 'string' && formatThaiDate(row.taken_date)
    ? row.taken_date
    : todayIso();
  return {
    userId: String(row.user_id),
    name: censorText(sanitizeName(row.nickname)),
    photoUrl: typeof row.photo_url === 'string' ? row.photo_url : '',
    width: Number(row.width) || 640,
    height: Number(row.height) || 480,
    date: taken,
    dateText: formatThaiDate(taken),
    caption: censorText(sanitizeBoardCaption(row.caption)),
  };
}

function makeMockCardUrl(skyTop, skyBot, accent, label) {
  if (typeof document === 'undefined') return 'data:image/jpeg;base64,';
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 180;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 120);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBot);
  g.fillStyle = grad;
  g.fillRect(0, 0, 240, 180);
  // Snow hills
  g.fillStyle = '#d9d3f4';
  g.fillRect(0, 114, 240, 66);
  g.fillStyle = '#f4f0ff';
  g.fillRect(0, 122, 240, 58);
  // Mini pixel pine tree
  g.fillStyle = '#2d7a4f';
  g.fillRect(108, 72, 24, 52);
  g.fillRect(98, 92, 44, 30);
  g.fillRect(88, 108, 64, 20);
  g.fillStyle = accent;
  g.fillRect(117, 64, 6, 6);
  for (const [bx, by] of [[110, 96], [126, 98], [100, 114], [120, 112], [136, 116]]) {
    g.fillRect(bx, by, 4, 4);
  }
  // Snowflakes
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 18; i++) {
    g.fillRect((i * 37 + label.length * 13) % 232 + 4, (i * 23) % 108 + 6, 2, 2);
  }
  return c.toDataURL('image/jpeg', 0.85);
}

function buildMockBoardPosts() {
  return [
    {
      user_id: 'mock-merry',
      nickname: 'Merry',
      photo_url: makeMockCardUrl('#10174f', '#243c7a', '#ffd35a', 'Merry'),
      width: 240,
      height: 180,
      taken_date: '2026-12-01',
      caption: 'สุขสันต์วันคริสต์มาสนะทุกคน! 🎄',
    },
    {
      user_id: 'mock-snowy',
      nickname: 'Snowy',
      photo_url: makeMockCardUrl('#112859', '#386e78', '#8ef2ff', 'Snowy'),
      width: 240,
      height: 180,
      taken_date: '2026-12-02',
      caption: 'ปั้นตุ๊กตาหิมะเสร็จแล้ว ⛄',
    },
    {
      user_id: 'mock-winter',
      nickname: 'Winter',
      photo_url: makeMockCardUrl('#22144a', '#4c327a', '#f6a5c0', 'Winter'),
      width: 240,
      height: 180,
      taken_date: '2026-12-02',
      caption: '',
    },
  ];
}

export async function compressBoardPhoto(dataUrl, { maxDim = 960, maxBytes = 120 * 1024 } = {}) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode photo'));
    el.src = dataUrl;
  });
  const srcW = img.naturalWidth || 640;
  const srcH = img.naturalHeight || 480;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  let width = Math.max(64, Math.round(srcW * scale));
  let height = Math.max(64, Math.round(srcH * scale));

  const c = document.createElement('canvas');
  const g = c.getContext('2d', { alpha: false });
  const toBlob = (q) => new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/jpeg', q));
  const qualities = [0.85, 0.72, 0.6, 0.48];
  let blob = null;
  let usedQuality = 0.85;

  for (let step = 0; step < 5; step++) {
    c.width = width;
    c.height = height;
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, width, height);

    for (const q of qualities) {
      usedQuality = q;
      blob = await toBlob(q);
      if (!blob || blob.size <= maxBytes) break;
    }
    if (!blob || blob.size <= maxBytes || Math.max(width, height) <= 160) break;
    width = Math.max(64, Math.round(width * 0.8));
    height = Math.max(64, Math.round(height * 0.8));
  }

  let outUrl;
  if (blob && typeof FileReader !== 'undefined') {
    outUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : c.toDataURL('image/jpeg', usedQuality));
      reader.onerror = () => resolve(c.toDataURL('image/jpeg', usedQuality));
      reader.readAsDataURL(blob);
    });
  } else {
    outUrl = c.toDataURL('image/jpeg', usedQuality);
  }
  return { blob, dataUrl: outUrl, width, height };
}

function isMissingCaptionColumnError(err) {
  if (!err) return false;
  const msg = `${err.message || ''} ${err.detail || ''}`.toLowerCase();
  const status = Number(err.status);
  const isSchemaStatus = status === 400 || msg.includes('(400)') || msg.includes('pgrst204') || msg.includes('42703');
  if (!isSchemaStatus) return false;
  return msg.includes('caption') || msg.includes('pgrst204') || msg.includes('42703') || msg.includes('column');
}

export function createCommunityService({ storage, defaultLook, configOverride = null, mock = false } = {}) {
  const configured = isBackendConfigured(configOverride);
  const cfg = resolveBackendConfig(configOverride);
  const client = configured ? createSupabaseClient(cfg) : null;

  let mode = mock ? 'mock' : (configured ? 'supabase' : 'offline');
  let status = mode === 'mock' ? 'mock' : (configured ? 'connecting' : 'offline');
  let heartbeatTimer = null;
  let started = false;
  let boardSupportsCaption = true;
  let wishesTableMissing = false;
  let reactionsTableMissing = false;
  let minigameTableMissing = false;
  let stackTableMissing = false;
  let bakeryTableMissing = false;
  let bakeryTableMissingAt = 0;
  let lastSyncedBakeryScore = 0;
  let flappyTableMissing = false;
  let flappyTableMissingAt = 0;
  let lastSyncedFlappyScore = 0;
  let mockPlayers = MOCK_VISITORS.map((v) => ({ ...v, look: { ...v.look } }));
  let mockBoard = null;
  let mockWishes = null;
  let mockReactions = null;
  let mockMinigameScores = null;
  let mockStackScores = null;
  let mockBakeryScores = null;
  let mockFlappyScores = null;
  const ensureMockMinigameScores = () => {
    if (!mockMinigameScores) mockMinigameScores = MOCK_MINIGAME_SCORES.map((s) => ({ ...s }));
    return mockMinigameScores;
  };
  const ensureMockStackScores = () => {
    if (!mockStackScores) mockStackScores = MOCK_STACK_SCORES.map((s) => ({ ...s }));
    return mockStackScores;
  };
  const ensureMockBakeryScores = () => {
    if (!mockBakeryScores) mockBakeryScores = MOCK_BAKERY_SCORES.map((s) => ({ ...s }));
    return mockBakeryScores;
  };
  const ensureMockFlappyScores = () => {
    if (!mockFlappyScores) mockFlappyScores = MOCK_FLAPPY_SCORES.map((s) => ({ ...s }));
    return mockFlappyScores;
  };
  const ensureMockBoard = () => {
    if (!mockBoard) mockBoard = buildMockBoardPosts();
    return mockBoard;
  };
  const ensureMockWishes = () => {
    if (!mockWishes) mockWishes = MOCK_TREE_WISHES.map((w) => ({ ...w }));
    return mockWishes;
  };
  const ensureMockReactions = () => {
    if (!mockReactions) mockReactions = MOCK_WISH_REACTIONS.map((r) => ({ ...r }));
    return mockReactions;
  };
  const listeners = new Set();

  function emit() {
    for (const fn of listeners) {
      try { fn(status); } catch { /* ignore */ }
    }
  }

  function setStatus(next) {
    if (status === next) return;
    status = next;
    emit();
  }

  function buildProfilePayload(online = true) {
    return {
      user_id: client ? client.userId : 'mock-self',
      nickname: storage.name,
      bio: storage.bio,
      look: storage.look,
      joined_date: storage.joined,
      is_online: online,
      last_seen_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  function ensureHeartbeat() {
    if (!started || heartbeatTimer || !storage.onboarded) return;
    heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_MS);
  }

  async function syncProfile({ online = true, keepalive = false } = {}) {
    if (mode !== 'supabase' || !client) return false;
    try {
      await client.ensureSession();
      await client.rest('players?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: buildProfilePayload(online),
        keepalive,
      });
      if (client.userId) {
        // Keep the player's shared Memory Board card name in sync if they have one.
        client.rest(`memory_board_posts?user_id=eq.${encodeURIComponent(client.userId)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: { nickname: storage.name, updated_at: new Date().toISOString() },
          keepalive,
        }).catch(() => {});
        if (!wishesTableMissing) {
          const savedWish = readLocalWish();
          const isDisguised = Boolean(savedWish && (savedWish.anonymous || WISH_ALIASES.includes(savedWish.name)));
          if (!isDisguised) {
            client.rest(`tree_wishes?user_id=eq.${encodeURIComponent(client.userId)}`, {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: { nickname: storage.name, updated_at: new Date().toISOString() },
              keepalive,
            }).catch(() => {});
          }
        }
        if (!minigameTableMissing) {
          client.rest(`minigame_scores?player_id=eq.${encodeURIComponent(client.userId)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: { player_name: censorText(sanitizeName(storage.name)) || 'Little Star', updated_at: new Date().toISOString() },
            keepalive,
          }).catch(() => {});
        }
        if (!stackTableMissing) {
          client.rest(`stack_scores?player_id=eq.${encodeURIComponent(client.userId)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: { player_name: censorText(sanitizeName(storage.name)) || 'Little Star', updated_at: new Date().toISOString() },
            keepalive,
          }).catch(() => {});
        }
        if (!bakeryTableMissing) {
          client.rest(`bakery_scores?player_id=eq.${encodeURIComponent(client.userId)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: { player_name: censorText(sanitizeName(storage.name)) || 'Little Star', updated_at: new Date().toISOString() },
            keepalive,
          }).catch(() => {});
        }
        if (!flappyTableMissing) {
          client.rest(`flappy_scores?player_id=eq.${encodeURIComponent(client.userId)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: { player_name: censorText(sanitizeName(storage.name)) || 'Little Star', updated_at: new Date().toISOString() },
            keepalive,
          }).catch(() => {});
        }
      }
      setStatus('online');
      ensureHeartbeat();
      return true;
    } catch {
      setStatus('error');
      return false;
    }
  }

  async function sendHeartbeat() {
    if (mode !== 'supabase' || !client || !storage.onboarded || (typeof document !== 'undefined' && document.hidden)) return;
    if (!client.userId) {
      await syncProfile({ online: true });
      return;
    }
    try {
      await client.rest(`players?user_id=eq.${encodeURIComponent(client.userId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: { is_online: true, last_seen_at: new Date().toISOString() },
      });
      setStatus('online');
    } catch {
      setStatus('error');
    }
  }

  function sendOfflineBeacon() {
    if (mode !== 'supabase' || !client || !client.userId) return;
    client.rest(`players?user_id=eq.${encodeURIComponent(client.userId)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: { is_online: false, last_seen_at: new Date().toISOString() },
      keepalive: true,
    }).catch(() => {});
  }

  function handleVisibility() {
    if (typeof document === 'undefined') return;
    if (document.hidden) sendOfflineBeacon();
    else sendHeartbeat();
  }

  async function start() {
    if (started) return;
    started = true;
    if (mode !== 'supabase' || !client) return;
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', sendOfflineBeacon);
      document.addEventListener('visibilitychange', handleVisibility);
    }
    if (!storage.onboarded) {
      setStatus('online');
      return;
    }
    setStatus('connecting');
    await syncProfile({ online: true });
    ensureHeartbeat();
  }

  function stop() {
    if (!started) return;
    started = false;
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', sendOfflineBeacon);
      document.removeEventListener('visibilitychange', handleVisibility);
    }
    sendOfflineBeacon();
  }

  async function fetchOnlinePlayers({ limit = 60 } = {}) {
    if (mode === 'mock') {
      return mockPlayers
        .slice(0, limit)
        .map((r) => normalizePlayerRow(r, defaultLook))
        .sort((a, b) => Number(b.online) - Number(a.online));
    }
    if (mode !== 'supabase' || !client) return [];
    const selfId = client.userId;
    const filter = selfId ? `&user_id=neq.${encodeURIComponent(selfId)}` : '';
    const rows = await client.rest(
      `players?select=user_id,nickname,bio,look,joined_date,featured_photo_url,is_online,last_seen_at`
      + `${filter}&order=last_seen_at.desc&limit=${limit}`,
      { auth: false },
    );
    setStatus('online');
    if (!Array.isArray(rows)) return [];
    return rows
      .map((r) => normalizePlayerRow(r, defaultLook))
      .filter((p) => !selfId || p.id !== selfId)
      .sort((a, b) => Number(b.online) - Number(a.online));
  }

  async function fetchPlayersByIds(ids) {
    if (!Array.isArray(ids) || !ids.length) return [];
    if (mode === 'mock') {
      const want = new Set(ids);
      return mockPlayers
        .filter((r) => want.has(r.user_id))
        .map((r) => normalizePlayerRow(r, defaultLook));
    }
    if (mode !== 'supabase' || !client) return [];
    const inList = ids.map((id) => encodeURIComponent(id)).join(',');
    const rows = await client.rest(
      `players?select=user_id,nickname,bio,look,joined_date,featured_photo_url,is_online,last_seen_at`
      + `&user_id=in.(${inList})`,
      { auth: false },
    );
    return Array.isArray(rows) ? rows.map((r) => normalizePlayerRow(r, defaultLook)) : [];
  }

  async function fetchBoardPosts({ limit = 24 } = {}) {
    if (mode === 'mock') {
      return ensureMockBoard().slice(0, limit).map(normalizeBoardRow);
    }
    if (mode !== 'supabase' || !client) return [];
    const colsWithCap = 'user_id,nickname,photo_url,width,height,taken_date,caption,updated_at';
    const colsNoCap = 'user_id,nickname,photo_url,width,height,taken_date,updated_at';
    let rows;
    if (boardSupportsCaption) {
      try {
        rows = await client.rest(
          `memory_board_posts?select=${colsWithCap}&order=updated_at.desc&limit=${limit}`,
          { auth: false },
        );
      } catch (err) {
        if (!isMissingCaptionColumnError(err)) throw err;
        boardSupportsCaption = false;
        rows = await client.rest(
          `memory_board_posts?select=${colsNoCap}&order=updated_at.desc&limit=${limit}`,
          { auth: false },
        );
      }
    } else {
      rows = await client.rest(
        `memory_board_posts?select=${colsNoCap}&order=updated_at.desc&limit=${limit}`,
        { auth: false },
      );
    }
    return Array.isArray(rows) ? rows.map(normalizeBoardRow) : [];
  }

  async function publishBoardPhoto({ blob, dataUrl, width, height, takenDate, caption = '' }) {
    const cleanCaption = sanitizeBoardCaption(caption);
    if (mode === 'mock') {
      const row = {
        user_id: 'mock-self',
        nickname: storage.name,
        photo_url: dataUrl,
        width,
        height,
        taken_date: takenDate || todayIso(),
        caption: cleanCaption,
      };
      mockBoard = [row, ...ensureMockBoard().filter((r) => r.user_id !== 'mock-self')];
      return { ok: true, post: normalizeBoardRow(row) };
    }
    if (mode !== 'supabase' || !client) return { ok: false, reason: 'offline' };
    await syncProfile({ online: true });
    const uid = client.userId;
    if (!uid) return { ok: false, reason: 'no-session' };
    const objectPath = `${uid}/board.jpg`;
    const publicUrl = await client.uploadStorage('board-photos', objectPath, blob, 'image/jpeg');
    const cacheBusted = `${publicUrl}?t=${Date.now()}`;
    const basePayload = {
      user_id: uid,
      nickname: storage.name,
      photo_path: objectPath,
      photo_url: cacheBusted,
      width,
      height,
      taken_date: takenDate || todayIso(),
      updated_at: new Date().toISOString(),
    };
    if (boardSupportsCaption) {
      try {
        await client.rest('memory_board_posts?on_conflict=user_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: { ...basePayload, caption: cleanCaption },
        });
      } catch (err) {
        if (!isMissingCaptionColumnError(err)) throw err;
        boardSupportsCaption = false;
        await client.rest('memory_board_posts?on_conflict=user_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: basePayload,
        });
      }
    } else {
      await client.rest('memory_board_posts?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: basePayload,
      });
    }
    await client.rest(`players?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: { featured_photo_url: cacheBusted, updated_at: new Date().toISOString() },
    });
    return { ok: true, post: normalizeBoardRow({ ...basePayload, caption: cleanCaption }) };
  }

  async function removeBoardPhoto() {
    if (mode === 'mock') {
      mockBoard = ensureMockBoard().filter((r) => r.user_id !== 'mock-self');
      return true;
    }
    if (mode !== 'supabase' || !client || !client.userId) return false;
    const uid = client.userId;
    await client.rest(`memory_board_posts?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' },
    });
    await client.deleteStorage('board-photos', `${uid}/board.jpg`);
    await client.rest(`players?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: { featured_photo_url: null, updated_at: new Date().toISOString() },
    });
    return true;
  }

  async function fetchTreeWishes({ limit = 60 } = {}) {
    if (mode === 'mock') {
      return ensureMockWishes().slice(0, limit).map(normalizeWishRow);
    }
    const localWish = readLocalWish();
    const localFallback = localWish ? [localWish] : [];
    if (mode !== 'supabase' || !client || wishesTableMissing) {
      return localFallback;
    }
    try {
      const rows = await client.rest(
        `tree_wishes?select=user_id,nickname,ornament,recipient,message,updated_at&order=updated_at.desc&limit=${limit}`,
        { auth: false },
      );
      return Array.isArray(rows) ? rows.map(normalizeWishRow) : localFallback;
    } catch (err) {
      if (isMissingTableError(err)) {
        wishesTableMissing = true;
        return localFallback;
      }
      throw err;
    }
  }

  async function publishTreeWish({ ornament = 'star', recipient = '', message = '', nickname = null } = {}) {
    const cleanOrnament = sanitizeWishOrnament(ornament);
    const cleanRecipient = sanitizeWishRecipient(recipient);
    const cleanMessage = sanitizeWishMessage(message);
    if (!cleanMessage) return { ok: false, reason: 'empty' };

    const rawAlias = typeof nickname === 'string' && nickname.trim() ? sanitizeName(nickname) : '';
    const isAnonymous = Boolean(rawAlias);
    const authorName = isAnonymous ? rawAlias : storage.name;

    const nowIso = new Date().toISOString();
    const localUid = mode === 'mock'
      ? 'mock-self'
      : (client && client.userId ? client.userId : 'local-self');
    const localWish = normalizeWishRow({
      user_id: localUid,
      nickname: authorName,
      anonymous: isAnonymous,
      ornament: cleanOrnament,
      recipient: cleanRecipient,
      message: cleanMessage,
      updated_at: nowIso,
    });
    writeLocalWish(localWish);

    if (mode === 'mock') {
      const row = {
        user_id: 'mock-self',
        nickname: authorName,
        anonymous: isAnonymous,
        ornament: cleanOrnament,
        recipient: cleanRecipient,
        message: cleanMessage,
        updated_at: nowIso,
      };
      mockWishes = [row, ...ensureMockWishes().filter((r) => r.user_id !== 'mock-self')];
      return { ok: true, source: 'mock', wish: normalizeWishRow(row) };
    }
    if (mode !== 'supabase' || !client || wishesTableMissing) {
      return { ok: true, source: 'local', wish: localWish };
    }
    await syncProfile({ online: true });
    const uid = client.userId;
    if (!uid) return { ok: true, source: 'local', wish: localWish };
    const payload = {
      user_id: uid,
      nickname: authorName,
      ornament: cleanOrnament,
      recipient: cleanRecipient,
      message: cleanMessage,
      updated_at: nowIso,
    };
    try {
      await client.rest('tree_wishes?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: payload,
      });
    } catch (err) {
      if (isMissingTableError(err)) {
        wishesTableMissing = true;
        return { ok: true, source: 'local', wish: localWish };
      }
      throw err;
    }
    const savedWish = normalizeWishRow({ ...payload, anonymous: isAnonymous });
    writeLocalWish(savedWish);
    return { ok: true, source: 'supabase', wish: savedWish };
  }

  async function deleteTreeWish() {
    writeLocalWish(null);
    if (mode === 'mock') {
      mockWishes = ensureMockWishes().filter((r) => r.user_id !== 'mock-self');
      return { ok: true, source: 'mock' };
    }
    if (mode !== 'supabase' || !client || !client.userId || wishesTableMissing) {
      return { ok: true, source: 'local' };
    }
    try {
      await client.rest(`tree_wishes?user_id=eq.${encodeURIComponent(client.userId)}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=minimal' },
      });
    } catch (err) {
      if (isMissingTableError(err)) {
        wishesTableMissing = true;
        return { ok: true, source: 'local' };
      }
      throw err;
    }
    return { ok: true, source: 'supabase' };
  }

  async function fetchWishReactions() {
    if (mode === 'mock') {
      return buildReactionMapFromRows(ensureMockReactions(), 'mock-self');
    }
    if (mode !== 'supabase' || !client || reactionsTableMissing) {
      return buildLocalReactionMap();
    }
    try {
      const rows = await client.rest(
        'tree_wish_reactions?select=wish_user_id,reactor_user_id,emoji&limit=1000',
        { auth: false },
      );
      return buildReactionMapFromRows(rows, client.userId);
    } catch (err) {
      if (isMissingTableError(err)) {
        reactionsTableMissing = true;
        return buildLocalReactionMap();
      }
      throw err;
    }
  }

  async function toggleWishReaction(wishUserId, emoji) {
    const wishId = String(wishUserId || '');
    if (!wishId || !WISH_REACTION_EMOJIS.includes(emoji)) {
      return { ok: false, reason: 'invalid' };
    }
    const local = readLocalReactions();
    const curList = Array.isArray(local[wishId]) ? local[wishId].filter((e) => WISH_REACTION_EMOJIS.includes(e)) : [];
    const hadLocal = curList.includes(emoji);
    const nextActive = !hadLocal;
    const nextList = nextActive ? [...new Set([...curList, emoji])] : curList.filter((e) => e !== emoji);
    if (nextList.length) local[wishId] = nextList;
    else delete local[wishId];
    writeLocalReactions(local);

    if (mode === 'mock') {
      const rows = ensureMockReactions();
      const idx = rows.findIndex((r) => r.wish_user_id === wishId && r.reactor_user_id === 'mock-self' && r.emoji === emoji);
      if (idx >= 0) {
        rows.splice(idx, 1);
        return { ok: true, active: false, source: 'mock' };
      }
      rows.push({ wish_user_id: wishId, reactor_user_id: 'mock-self', emoji });
      return { ok: true, active: true, source: 'mock' };
    }

    if (mode !== 'supabase' || !client || reactionsTableMissing) {
      return { ok: true, active: nextActive, source: 'local' };
    }

    await syncProfile({ online: true });
    const uid = client.userId;
    if (!uid) return { ok: true, active: nextActive, source: 'local' };

    try {
      if (nextActive) {
        await client.rest('tree_wish_reactions', {
          method: 'POST',
          headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: { wish_user_id: wishId, reactor_user_id: uid, emoji },
        });
      } else {
        await client.rest(
          `tree_wish_reactions?wish_user_id=eq.${encodeURIComponent(wishId)}`
          + `&reactor_user_id=eq.${encodeURIComponent(uid)}&emoji=eq.${encodeURIComponent(emoji)}`,
          { method: 'DELETE', headers: { Prefer: 'return=minimal' } },
        );
      }
    } catch (err) {
      if (isMissingTableError(err)) {
        reactionsTableMissing = true;
        return { ok: true, active: nextActive, source: 'local' };
      }
      throw err;
    }
    return { ok: true, active: nextActive, source: 'supabase' };
  }

  async function fetchTreeWishById(wishUserId) {
    const id = String(wishUserId || '').trim();
    if (!id) return null;
    if (mode === 'mock') {
      const hit = ensureMockWishes().find((w) => String(w.user_id) === id);
      if (hit) return normalizeWishRow(hit);
      const local = readLocalWish();
      return local && local.userId === id ? local : null;
    }
    const localMatch = () => {
      const local = readLocalWish();
      return local && local.userId === id ? local : null;
    };
    if (mode !== 'supabase' || !client || wishesTableMissing) {
      return localMatch();
    }
    try {
      const rows = await client.rest(
        `tree_wishes?select=user_id,nickname,ornament,recipient,message,updated_at&user_id=eq.${encodeURIComponent(id)}&limit=1`,
        { auth: false },
      );
      if (Array.isArray(rows) && rows[0]) return normalizeWishRow(rows[0]);
      return localMatch();
    } catch (err) {
      if (isMissingTableError(err)) {
        wishesTableMissing = true;
        return localMatch();
      }
      if (isInvalidUuidError(err)) return null;
      return localMatch();
    }
  }

  async function fetchMinigameLeaderboard({ limit = 5 } = {}) {
    const localBest = readLocalBestScore();
    const selfName = censorText(sanitizeName(storage.name)) || 'Little Star';
    const localOnly = () => ({
      leaderboard: localBest > 0
        ? [{ playerId: 'local-self', playerName: selfName, bestScore: localBest, isSelf: true }]
        : [],
      myBest: localBest,
      source: 'local',
    });

    if (mode === 'mock') {
      const rows = ensureMockMinigameScores().slice();
      if (localBest > 0) {
        const idx = rows.findIndex((r) => r.player_id === 'mock-self');
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], player_name: selfName, best_score: Math.max(rows[idx].best_score, localBest) };
        } else {
          rows.push({ player_id: 'mock-self', player_name: selfName, best_score: localBest, updated_at: new Date().toISOString() });
        }
      }
      rows.sort((a, b) => (b.best_score - a.best_score) || String(a.updated_at || '').localeCompare(String(b.updated_at || '')));
      const selfRow = rows.find((r) => r.player_id === 'mock-self');
      return {
        leaderboard: rows.slice(0, limit).map((r) => ({
          playerId: String(r.player_id),
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestScore: Math.max(0, Math.floor(Number(r.best_score) || 0)),
          isSelf: r.player_id === 'mock-self',
        })),
        myBest: Math.max(localBest, selfRow ? selfRow.best_score : 0),
        source: 'mock',
      };
    }

    if (mode !== 'supabase' || !client || minigameTableMissing) {
      return localOnly();
    }

    try {
      const selfId = client.userId;
      const rows = await client.rest(
        `minigame_scores?select=player_id,player_name,best_score,updated_at&order=best_score.desc,updated_at.asc&limit=${limit}`,
        { auth: false },
      );
      if (!Array.isArray(rows)) return localOnly();
      let remoteSelfBest = 0;
      const leaderboard = rows.map((r) => {
        const pid = String(r.player_id || '');
        const bestScore = Math.max(0, Math.floor(Number(r.best_score) || 0));
        const isSelf = Boolean(selfId && pid === selfId);
        if (isSelf) remoteSelfBest = Math.max(remoteSelfBest, bestScore);
        return {
          playerId: pid,
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestScore,
          isSelf,
        };
      });
      return { leaderboard, myBest: Math.max(localBest, remoteSelfBest), source: 'supabase' };
    } catch (err) {
      if (isMissingTableError(err)) minigameTableMissing = true;
      return localOnly();
    }
  }

  async function submitMinigameScore(rawScore) {
    const score = Math.max(0, Math.floor(Number(rawScore) || 0));
    const prevBest = readLocalBestScore();
    if (score <= prevBest) {
      return { ok: true, isNewBest: false, bestScore: prevBest, source: 'unchanged' };
    }
    const cleanName = censorText(sanitizeName(storage.name)) || 'Little Star';
    writeLocalBestScore(score, cleanName);

    if (mode === 'mock') {
      const rows = ensureMockMinigameScores();
      const idx = rows.findIndex((r) => r.player_id === 'mock-self');
      const entry = {
        player_id: 'mock-self',
        player_name: cleanName,
        best_score: score,
        updated_at: new Date().toISOString(),
      };
      if (idx >= 0) rows[idx] = entry;
      else rows.push(entry);
      return { ok: true, isNewBest: true, bestScore: score, source: 'mock' };
    }

    if (mode !== 'supabase' || !client || minigameTableMissing) {
      return { ok: true, isNewBest: true, bestScore: score, source: 'local' };
    }

    try {
      await client.ensureSession();
      const uid = client.userId;
      if (!uid) return { ok: true, isNewBest: true, bestScore: score, source: 'local' };
      await client.rest('minigame_scores?on_conflict=player_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: {
          player_id: uid,
          player_name: cleanName,
          best_score: score,
          updated_at: new Date().toISOString(),
        },
      });
      return { ok: true, isNewBest: true, bestScore: score, source: 'supabase' };
    } catch (err) {
      if (isMissingTableError(err)) minigameTableMissing = true;
      return { ok: true, isNewBest: true, bestScore: score, source: 'local' };
    }
  }

  async function fetchStackLeaderboard({ limit = 5 } = {}) {
    const localBest = readLocalBestStackFloors();
    const selfName = censorText(sanitizeName(storage.name)) || 'Little Star';
    const localOnly = () => ({
      leaderboard: localBest > 0
        ? [{ playerId: 'local-self', playerName: selfName, bestFloors: localBest, isSelf: true }]
        : [],
      myBest: localBest,
      source: 'local',
    });

    if (mode === 'mock') {
      const rows = ensureMockStackScores().slice();
      if (localBest > 0) {
        const idx = rows.findIndex((r) => r.player_id === 'mock-self');
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], player_name: selfName, best_floors: Math.max(rows[idx].best_floors, localBest) };
        } else {
          rows.push({ player_id: 'mock-self', player_name: selfName, best_floors: localBest, updated_at: new Date().toISOString() });
        }
      }
      rows.sort((a, b) => (b.best_floors - a.best_floors) || String(a.updated_at || '').localeCompare(String(b.updated_at || '')));
      const selfRow = rows.find((r) => r.player_id === 'mock-self');
      return {
        leaderboard: rows.slice(0, limit).map((r) => ({
          playerId: String(r.player_id),
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestFloors: Math.max(0, Math.min(999, Math.floor(Number(r.best_floors) || 0))),
          isSelf: r.player_id === 'mock-self',
        })),
        myBest: Math.max(localBest, selfRow ? selfRow.best_floors : 0),
        source: 'mock',
      };
    }

    if (mode !== 'supabase' || !client || stackTableMissing) {
      return localOnly();
    }

    try {
      const selfId = client.userId;
      const rows = await client.rest(
        `stack_scores?select=player_id,player_name,best_floors,updated_at&order=best_floors.desc,updated_at.asc&limit=${limit}`,
        { auth: false },
      );
      if (!Array.isArray(rows)) return localOnly();
      let remoteSelfBest = 0;
      const leaderboard = rows.map((r) => {
        const pid = String(r.player_id || '');
        const bestFloors = Math.max(0, Math.min(999, Math.floor(Number(r.best_floors) || 0)));
        const isSelf = Boolean(selfId && pid === selfId);
        if (isSelf) remoteSelfBest = Math.max(remoteSelfBest, bestFloors);
        return {
          playerId: pid,
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestFloors,
          isSelf,
        };
      });
      return { leaderboard, myBest: Math.max(localBest, remoteSelfBest), source: 'supabase' };
    } catch (err) {
      if (isMissingTableError(err)) stackTableMissing = true;
      return localOnly();
    }
  }

  async function submitStackScore(rawFloors) {
    const floors = Math.max(0, Math.min(999, Math.floor(Number(rawFloors) || 0)));
    const prevBest = readLocalBestStackFloors();
    if (floors <= prevBest) {
      return { ok: true, isNewBest: false, bestFloors: prevBest, source: 'unchanged' };
    }
    const cleanName = censorText(sanitizeName(storage.name)) || 'Little Star';
    writeLocalBestStackFloors(floors, cleanName);

    if (mode === 'mock') {
      const rows = ensureMockStackScores();
      const idx = rows.findIndex((r) => r.player_id === 'mock-self');
      const entry = {
        player_id: 'mock-self',
        player_name: cleanName,
        best_floors: floors,
        updated_at: new Date().toISOString(),
      };
      if (idx >= 0) rows[idx] = entry;
      else rows.push(entry);
      return { ok: true, isNewBest: true, bestFloors: floors, source: 'mock' };
    }

    if (mode !== 'supabase' || !client || stackTableMissing) {
      return { ok: true, isNewBest: true, bestFloors: floors, source: 'local' };
    }

    try {
      await client.ensureSession();
      const uid = client.userId;
      if (!uid) return { ok: true, isNewBest: true, bestFloors: floors, source: 'local' };
      await client.rest('stack_scores?on_conflict=player_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: {
          player_id: uid,
          player_name: cleanName,
          best_floors: floors,
          updated_at: new Date().toISOString(),
        },
      });
      return { ok: true, isNewBest: true, bestFloors: floors, source: 'supabase' };
    } catch (err) {
      if (isMissingTableError(err)) stackTableMissing = true;
      return { ok: true, isNewBest: true, bestFloors: floors, source: 'local' };
    }
  }

  const BAKERY_RETRY_MS = 15000;
  const shouldSkipBakeryTable = () => bakeryTableMissing && (Date.now() - bakeryTableMissingAt < BAKERY_RETRY_MS);

  async function fetchBakeryLeaderboard({ limit = 5 } = {}) {
    const localBest = readLocalBestBakeryScore();
    const selfName = censorText(sanitizeName(storage.name)) || 'Little Star';
    const localOnly = () => ({
      leaderboard: localBest > 0
        ? [{ playerId: 'local-self', playerName: selfName, bestScore: localBest, isSelf: true }]
        : [],
      myBest: localBest,
      remoteBest: 0,
      hasRemoteRow: false,
      remoteChecked: false,
      source: 'local',
    });

    if (mode === 'mock') {
      const rows = ensureMockBakeryScores().slice();
      if (localBest > 0) {
        const idx = rows.findIndex((r) => r.player_id === 'mock-self');
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], player_name: selfName, best_score: Math.max(rows[idx].best_score, localBest) };
        } else {
          rows.push({ player_id: 'mock-self', player_name: selfName, best_score: localBest, updated_at: new Date().toISOString() });
        }
      }
      rows.sort((a, b) => (b.best_score - a.best_score) || String(a.updated_at || '').localeCompare(String(b.updated_at || '')));
      const selfRow = rows.find((r) => r.player_id === 'mock-self');
      const remoteBest = selfRow ? Math.max(0, Math.floor(Number(selfRow.best_score) || 0)) : 0;
      return {
        leaderboard: rows.slice(0, limit).map((r) => ({
          playerId: String(r.player_id),
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestScore: Math.max(0, Math.floor(Number(r.best_score) || 0)),
          isSelf: r.player_id === 'mock-self',
        })),
        myBest: Math.max(localBest, remoteBest),
        remoteBest,
        hasRemoteRow: Boolean(selfRow),
        remoteChecked: false,
        source: 'mock',
      };
    }

    if (mode !== 'supabase' || !client || shouldSkipBakeryTable()) {
      return localOnly();
    }

    try {
      const selfId = client.userId;
      const rows = await client.rest(
        `bakery_scores?select=player_id,player_name,best_score,updated_at&order=best_score.desc,updated_at.asc&limit=${limit}`,
        { auth: false },
      );
      bakeryTableMissing = false;
      if (!Array.isArray(rows)) return localOnly();
      let remoteSelfBest = 0;
      let hasRemoteRow = false;
      let remoteChecked = false;
      const leaderboard = rows.map((r) => {
        const pid = String(r.player_id || '');
        const bestScore = Math.max(0, Math.floor(Number(r.best_score) || 0));
        const isSelf = Boolean(selfId && pid === selfId);
        if (isSelf) {
          hasRemoteRow = true;
          remoteChecked = true;
          remoteSelfBest = Math.max(remoteSelfBest, bestScore);
        }
        return {
          playerId: pid,
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestScore,
          isSelf,
        };
      });
      if (selfId && !hasRemoteRow) {
        const selfRows = await client.rest(
          `bakery_scores?select=best_score&player_id=eq.${encodeURIComponent(selfId)}&limit=1`,
          { auth: false },
        ).catch((err) => {
          if (isMissingTableError(err)) throw err;
          return null;
        });
        if (Array.isArray(selfRows)) {
          remoteChecked = true;
          if (selfRows[0]) {
            hasRemoteRow = true;
            remoteSelfBest = Math.max(0, Math.floor(Number(selfRows[0].best_score) || 0));
          }
        }
      }
      if (remoteChecked) {
        lastSyncedBakeryScore = hasRemoteRow ? remoteSelfBest : 0;
        if (hasRemoteRow) {
          writeLocalBestBakeryScore(remoteSelfBest, selfName);
        } else {
          clearLocalBestBakeryScore();
        }
        return {
          leaderboard,
          myBest: hasRemoteRow ? remoteSelfBest : 0,
          remoteBest: hasRemoteRow ? remoteSelfBest : 0,
          hasRemoteRow,
          remoteChecked: true,
          source: 'supabase',
        };
      }
      return {
        leaderboard,
        myBest: Math.max(localBest, remoteSelfBest),
        remoteBest: 0,
        hasRemoteRow: false,
        remoteChecked: false,
        source: 'supabase',
      };
    } catch (err) {
      if (isMissingTableError(err)) {
        bakeryTableMissing = true;
        bakeryTableMissingAt = Date.now();
      }
      return localOnly();
    }
  }

  async function submitBakeryScore(rawScore) {
    const score = Math.max(0, Math.floor(Number(rawScore) || 0));
    const prevBest = readLocalBestBakeryScore();
    const isNewBest = score > prevBest;
    const cleanName = censorText(sanitizeName(storage.name)) || 'Little Star';
    if (score <= 0) {
      return { ok: true, isNewBest: false, bestScore: prevBest, uploaded: false, source: 'unchanged' };
    }

    if (mode === 'mock') {
      if (isNewBest) writeLocalBestBakeryScore(score, cleanName);
      const rows = ensureMockBakeryScores();
      const idx = rows.findIndex((r) => r.player_id === 'mock-self');
      const prevMock = idx >= 0 ? Math.max(0, Math.floor(Number(rows[idx].best_score) || 0)) : 0;
      const targetScore = Math.max(prevBest, score);
      if (idx < 0 || targetScore > prevMock) {
        const entry = {
          player_id: 'mock-self',
          player_name: cleanName,
          best_score: targetScore,
          updated_at: new Date().toISOString(),
        };
        if (idx >= 0) rows[idx] = entry;
        else rows.push(entry);
        return { ok: true, isNewBest, bestScore: targetScore, remoteBest: targetScore, uploaded: true, source: 'mock' };
      }
      return { ok: true, isNewBest: false, bestScore: prevMock, remoteBest: prevMock, uploaded: false, source: 'mock' };
    }

    if (mode !== 'supabase' || !client || shouldSkipBakeryTable()) {
      if (isNewBest) writeLocalBestBakeryScore(score, cleanName);
      return { ok: true, isNewBest, bestScore: Math.max(prevBest, score), uploaded: false, source: 'local' };
    }

    try {
      await client.ensureSession();
      const uid = client.userId;
      if (!uid) {
        if (isNewBest) writeLocalBestBakeryScore(score, cleanName);
        return { ok: true, isNewBest, bestScore: Math.max(prevBest, score), uploaded: false, source: 'local' };
      }

      // Check the authoritative remote row directly so stale localStorage values
      // or previously synced scores never block submitting after a server reset.
      const existing = await client.rest(
        `bakery_scores?select=best_score&player_id=eq.${encodeURIComponent(uid)}&limit=1`,
        { auth: false },
      ).catch((err) => {
        if (isMissingTableError(err)) throw err;
        return null;
      });
      if (existing === null) {
        if (isNewBest) writeLocalBestBakeryScore(score, cleanName);
        return { ok: true, isNewBest, bestScore: Math.max(prevBest, score), uploaded: false, source: 'local' };
      }
      const hasRemoteRow = Array.isArray(existing) && existing.length > 0;
      const remoteBest = hasRemoteRow
        ? Math.max(0, Math.floor(Number(existing[0].best_score) || 0))
        : 0;
      if (hasRemoteRow && remoteBest >= score) {
        lastSyncedBakeryScore = remoteBest;
        writeLocalBestBakeryScore(remoteBest, cleanName);
        bakeryTableMissing = false;
        return { ok: true, isNewBest: false, bestScore: remoteBest, remoteBest, uploaded: false, source: 'supabase' };
      }
      await client.rest('bakery_scores?on_conflict=player_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: {
          player_id: uid,
          player_name: cleanName,
          best_score: score,
          updated_at: new Date().toISOString(),
        },
      });
      lastSyncedBakeryScore = score;
      writeLocalBestBakeryScore(score, cleanName);
      bakeryTableMissing = false;
      return { ok: true, isNewBest: !hasRemoteRow || score > remoteBest, bestScore: score, remoteBest: score, uploaded: true, source: 'supabase' };
    } catch (err) {
      if (isMissingTableError(err)) {
        bakeryTableMissing = true;
        bakeryTableMissingAt = Date.now();
      }
      if (isNewBest) writeLocalBestBakeryScore(score, cleanName);
      return { ok: true, isNewBest, bestScore: Math.max(prevBest, score), uploaded: false, source: 'local' };
    }
  }

  const FLAPPY_RETRY_MS = 15000;
  const shouldSkipFlappyTable = () => flappyTableMissing && (Date.now() - flappyTableMissingAt < FLAPPY_RETRY_MS);

  async function fetchFlappyLeaderboard({ limit = 5 } = {}) {
    const localBest = readLocalBestFlappyScore();
    const selfName = censorText(sanitizeName(storage.name)) || 'Little Star';
    const localOnly = () => ({
      leaderboard: localBest > 0
        ? [{ playerId: 'local-self', playerName: selfName, bestScore: localBest, isSelf: true }]
        : [],
      myBest: localBest,
      source: 'local',
    });

    if (mode === 'mock') {
      const rows = ensureMockFlappyScores().slice();
      if (localBest > 0) {
        const idx = rows.findIndex((r) => r.player_id === 'mock-self');
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], player_name: selfName, best_score: Math.max(rows[idx].best_score, localBest) };
        } else {
          rows.push({ player_id: 'mock-self', player_name: selfName, best_score: localBest, updated_at: new Date().toISOString() });
        }
      }
      rows.sort((a, b) => (b.best_score - a.best_score) || String(a.updated_at || '').localeCompare(String(b.updated_at || '')));
      const selfRow = rows.find((r) => r.player_id === 'mock-self');
      return {
        leaderboard: rows.slice(0, limit).map((r) => ({
          playerId: String(r.player_id),
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestScore: Math.max(0, Math.min(99999, Math.floor(Number(r.best_score) || 0))),
          isSelf: r.player_id === 'mock-self',
        })),
        myBest: Math.max(localBest, selfRow ? selfRow.best_score : 0),
        source: 'mock',
      };
    }

    if (mode !== 'supabase' || !client || shouldSkipFlappyTable()) {
      return localOnly();
    }

    try {
      const selfId = client.userId;
      const rows = await client.rest(
        `flappy_scores?select=player_id,player_name,best_score,updated_at&order=best_score.desc,updated_at.asc&limit=${limit}`,
        { auth: false },
      );
      flappyTableMissing = false;
      if (!Array.isArray(rows)) return localOnly();
      let remoteSelfBest = 0;
      const leaderboard = rows.map((r) => {
        const pid = String(r.player_id || '');
        const bestScore = Math.max(0, Math.min(99999, Math.floor(Number(r.best_score) || 0)));
        const isSelf = Boolean(selfId && pid === selfId);
        if (isSelf) {
          remoteSelfBest = Math.max(remoteSelfBest, bestScore);
          lastSyncedFlappyScore = Math.max(lastSyncedFlappyScore, bestScore);
        }
        return {
          playerId: pid,
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          bestScore,
          isSelf,
        };
      });
      return { leaderboard, myBest: Math.max(localBest, remoteSelfBest), source: 'supabase' };
    } catch (err) {
      if (isMissingTableError(err)) {
        flappyTableMissing = true;
        flappyTableMissingAt = Date.now();
      }
      return localOnly();
    }
  }

  async function submitFlappyScore(rawScore) {
    const score = Math.max(0, Math.min(99999, Math.floor(Number(rawScore) || 0)));
    const prevBest = readLocalBestFlappyScore();
    const isNewBest = score > prevBest;
    const targetScore = Math.max(prevBest, score);
    const cleanName = censorText(sanitizeName(storage.name)) || 'Little Star';
    if (isNewBest) {
      writeLocalBestFlappyScore(targetScore, cleanName);
    }
    if (targetScore <= 0) {
      return { ok: true, isNewBest: false, bestScore: 0, uploaded: false, source: 'unchanged' };
    }

    if (mode === 'mock') {
      const rows = ensureMockFlappyScores();
      const idx = rows.findIndex((r) => r.player_id === 'mock-self');
      const prevMock = idx >= 0 ? Math.max(0, Math.floor(Number(rows[idx].best_score) || 0)) : 0;
      if (targetScore > prevMock) {
        const entry = {
          player_id: 'mock-self',
          player_name: cleanName,
          best_score: targetScore,
          updated_at: new Date().toISOString(),
        };
        if (idx >= 0) rows[idx] = entry;
        else rows.push(entry);
        return { ok: true, isNewBest, bestScore: targetScore, uploaded: true, source: 'mock' };
      }
      return { ok: true, isNewBest: false, bestScore: prevMock, uploaded: false, source: 'mock' };
    }

    if (mode !== 'supabase' || !client || shouldSkipFlappyTable()) {
      return { ok: true, isNewBest, bestScore: targetScore, uploaded: false, source: 'local' };
    }

    if (!isNewBest && targetScore <= lastSyncedFlappyScore) {
      return { ok: true, isNewBest: false, bestScore: targetScore, uploaded: false, source: 'unchanged' };
    }

    try {
      await client.ensureSession();
      const uid = client.userId;
      if (!uid) return { ok: true, isNewBest, bestScore: targetScore, uploaded: false, source: 'local' };

      // Check existing remote score so pre-008 local scores sync without downgrading a higher remote score.
      const existing = await client.rest(
        `flappy_scores?select=best_score&player_id=eq.${encodeURIComponent(uid)}&limit=1`,
        { auth: false },
      ).catch((err) => {
        if (isMissingTableError(err)) throw err;
        return null;
      });
      if (existing === null && !isNewBest) {
        return { ok: true, isNewBest: false, bestScore: targetScore, uploaded: false, source: 'local' };
      }
      const remoteBest = Array.isArray(existing) && existing[0]
        ? Math.max(0, Math.min(99999, Math.floor(Number(existing[0].best_score) || 0)))
        : 0;
      if (remoteBest > targetScore) {
        lastSyncedFlappyScore = remoteBest;
        writeLocalBestFlappyScore(remoteBest, cleanName);
        flappyTableMissing = false;
        return { ok: true, isNewBest: false, bestScore: remoteBest, uploaded: false, source: 'supabase' };
      }
      if (targetScore > remoteBest) {
        await client.rest('flappy_scores?on_conflict=player_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: {
            player_id: uid,
            player_name: cleanName,
            best_score: targetScore,
            updated_at: new Date().toISOString(),
          },
        });
        lastSyncedFlappyScore = targetScore;
        flappyTableMissing = false;
        return { ok: true, isNewBest, bestScore: targetScore, uploaded: true, source: 'supabase' };
      }
      lastSyncedFlappyScore = remoteBest;
      flappyTableMissing = false;
      return { ok: true, isNewBest: false, bestScore: targetScore, uploaded: false, source: 'supabase' };
    } catch (err) {
      if (isMissingTableError(err)) {
        flappyTableMissing = true;
        flappyTableMissingAt = Date.now();
      }
      return { ok: true, isNewBest, bestScore: targetScore, uploaded: false, source: 'local' };
    }
  }

  const ALL_LEADERBOARD_GAMES = [
    { id: 'minigame', table: 'minigame_scores', scoreCol: 'best_score', maxVal: Infinity },
    { id: 'bakery', table: 'bakery_scores', scoreCol: 'best_score', maxVal: Infinity },
    { id: 'stack', table: 'stack_scores', scoreCol: 'best_floors', maxVal: 999 },
    { id: 'flappy', table: 'flappy_scores', scoreCol: 'best_score', maxVal: 99999 },
  ];

  async function fetchGameBoardReadOnly(def, limit, selfId) {
    if (mode === 'mock') {
      const sourceRows = def.id === 'minigame'
        ? ensureMockMinigameScores()
        : def.id === 'bakery'
          ? ensureMockBakeryScores()
          : def.id === 'stack'
            ? ensureMockStackScores()
            : ensureMockFlappyScores();
      const sorted = sourceRows.slice().sort((a, b) => (
        (Number(b[def.scoreCol]) || 0) - (Number(a[def.scoreCol]) || 0)
        || String(a.updated_at || '').localeCompare(String(b.updated_at || ''))
      ));
      const rows = sorted.slice(0, limit).map((r, idx) => {
        const pid = String(r.player_id || '');
        const rawScore = Math.max(0, Math.floor(Number(r[def.scoreCol]) || 0));
        const score = Number.isFinite(def.maxVal) ? Math.min(def.maxVal, rawScore) : rawScore;
        const rank = idx + 1;
        return {
          playerId: pid,
          playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
          score,
          updatedAt: typeof r.updated_at === 'string' ? r.updated_at : '',
          rank,
          points: pointsForRank(rank),
          isSelf: Boolean(selfId && pid === selfId),
        };
      });
      return { rows, source: 'mock' };
    }

    if (mode !== 'supabase' || !client) {
      return { rows: [], source: 'offline' };
    }

    const rawRows = await client.rest(
      `${def.table}?select=player_id,player_name,${def.scoreCol},updated_at&order=${def.scoreCol}.desc,updated_at.asc&limit=${limit}`,
      { auth: false },
    );
    if (!Array.isArray(rawRows)) return { rows: [], source: 'offline' };

    const rows = rawRows.slice(0, limit).map((r, idx) => {
      const pid = String(r.player_id || '');
      const rawScore = Math.max(0, Math.floor(Number(r[def.scoreCol]) || 0));
      const score = Number.isFinite(def.maxVal) ? Math.min(def.maxVal, rawScore) : rawScore;
      const rank = idx + 1;
      return {
        playerId: pid,
        playerName: censorText(sanitizeName(r.player_name)) || 'Little Star',
        score,
        updatedAt: typeof r.updated_at === 'string' ? r.updated_at : '',
        rank,
        points: pointsForRank(rank),
        isSelf: Boolean(selfId && pid === selfId),
      };
    });
    return { rows, source: 'supabase' };
  }

  async function fetchAllLeaderboards({ limit = 10 } = {}) {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(limit) || 10)));
    const selfId = mode === 'mock' ? 'mock-self' : (client ? client.userId : null);
    const fetchedAt = new Date().toISOString();

    const settled = await Promise.allSettled(
      ALL_LEADERBOARD_GAMES.map((def) => fetchGameBoardReadOnly(def, safeLimit, selfId)),
    );

    const games = { minigame: [], bakery: [], stack: [], flappy: [] };
    let hasSupabase = false;
    let hasMock = false;

    ALL_LEADERBOARD_GAMES.forEach((def, idx) => {
      const res = settled[idx];
      if (res.status === 'fulfilled' && res.value) {
        games[def.id] = Array.isArray(res.value.rows) ? res.value.rows : [];
        if (res.value.source === 'supabase') hasSupabase = true;
        else if (res.value.source === 'mock') hasMock = true;
      } else {
        games[def.id] = [];
      }
    });

    const overall = computeOverallRanking(games, { selfId, limit: safeLimit });
    const source = hasMock ? 'mock' : (hasSupabase ? 'supabase' : 'offline');

    return { games, overall, selfId, source, fetchedAt };
  }

  function enableMock(customVisitors = null) {
    mode = 'mock';
    if (Array.isArray(customVisitors)) mockPlayers = customVisitors;
    setStatus('mock');
  }

  return {
    get mode() { return mode; },
    get status() { return status; },
    get userId() { return mode === 'mock' ? 'mock-self' : (client ? client.userId : null); },
    get isOnlineAvailable() { return mode === 'supabase' || mode === 'mock'; },
    onStatus(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    start,
    stop,
    syncProfile,
    fetchOnlinePlayers,
    fetchPlayersByIds,
    fetchBoardPosts,
    publishBoardPhoto,
    removeBoardPhoto,
    fetchTreeWishes,
    fetchTreeWishById,
    publishTreeWish,
    deleteTreeWish,
    fetchWishReactions,
    toggleWishReaction,
    fetchMinigameLeaderboard,
    submitMinigameScore,
    fetchStackLeaderboard,
    submitStackScore,
    fetchBakeryLeaderboard,
    submitBakeryScore,
    fetchFlappyLeaderboard,
    submitFlappyScore,
    fetchAllLeaderboards,
    enableMock,
  };
}

export function pointsForRank(rank) {
  const r = Math.floor(Number(rank) || 0);
  if (r === 1) return 10;
  if (r === 2) return 7;
  if (r === 3) return 5;
  if (r === 4) return 3;
  if (r === 5) return 2;
  if (r >= 6 && r <= 10) return 1;
  return 0;
}

export function computeOverallRanking(games, { selfId = null, limit = 10 } = {}) {
  const order = ['minigame', 'bakery', 'stack', 'flappy'];
  const map = new Map();

  for (const gameId of order) {
    const list = games && Array.isArray(games[gameId]) ? games[gameId] : [];
    for (let i = 0; i < list.length; i++) {
      const row = list[i];
      if (!row) continue;
      const pid = String(row.playerId || row.player_id || '').trim();
      if (!pid) continue;
      const rank = Math.max(1, Math.floor(Number(row.rank) || (i + 1)));
      const pts = pointsForRank(rank);
      if (pts <= 0) continue;

      const updatedAt = typeof row.updatedAt === 'string'
        ? row.updatedAt
        : (typeof row.updated_at === 'string' ? row.updated_at : '');
      const updatedMs = updatedAt ? Date.parse(updatedAt) : NaN;
      const safeMs = Number.isFinite(updatedMs) ? updatedMs : -1;
      const name = String(row.playerName || row.player_name || '').trim() || 'Little Star';
      const score = Math.max(0, Math.floor(Number(row.score ?? row.bestScore ?? row.bestFloors ?? row.best_score ?? row.best_floors) || 0));

      let agg = map.get(pid);
      if (!agg) {
        agg = {
          playerId: pid,
          playerName: name,
          totalPoints: 0,
          gamesCount: 0,
          bestRank: rank,
          latestUpdatedAt: updatedAt,
          latestMs: safeMs,
          games: [],
          isSelf: Boolean(selfId && pid === selfId) || Boolean(row.isSelf),
        };
        map.set(pid, agg);
      } else {
        if (safeMs > agg.latestMs || (safeMs === agg.latestMs && updatedAt > agg.latestUpdatedAt)) {
          agg.playerName = name;
          agg.latestUpdatedAt = updatedAt;
          agg.latestMs = safeMs;
        }
        if (rank < agg.bestRank) agg.bestRank = rank;
        if (Boolean(selfId && pid === selfId) || Boolean(row.isSelf)) agg.isSelf = true;
      }

      agg.totalPoints += pts;
      agg.gamesCount += 1;
      agg.games.push({ gameId, rank, score, points: pts, updatedAt });
    }
  }

  const ranked = Array.from(map.values()).sort((a, b) => (
    (b.totalPoints - a.totalPoints)
    || (b.gamesCount - a.gamesCount)
    || (a.bestRank - b.bestRank)
    || (b.latestMs - a.latestMs)
    || b.latestUpdatedAt.localeCompare(a.latestUpdatedAt)
  ));

  return ranked.slice(0, Math.max(1, Math.floor(Number(limit) || 10))).map((entry, idx) => ({
    rank: idx + 1,
    playerId: entry.playerId,
    playerName: entry.playerName,
    totalPoints: entry.totalPoints,
    gamesCount: entry.gamesCount,
    bestRank: entry.bestRank,
    latestUpdatedAt: entry.latestUpdatedAt,
    games: entry.games,
    isSelf: entry.isSelf,
  }));
}

