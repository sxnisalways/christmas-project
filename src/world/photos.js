// Photo gallery persistence in localStorage (Phase 2 Step 3).
// Each photo is stored under its own key (`cw.v1.photo.<id>`) so writes are
// atomic per photo and a single bad record never wipes other photos or profile.
import { formatThaiDate, todayIso } from './storage.js';

export const MAX_PHOTOS = 6;
export const MAX_BOARD_PHOTOS = 1;
export const MAX_BOARD_CAPTION = 40;
export const PHOTOS_INDEX_KEY = 'cw.v1.photos';
export const PHOTO_KEY_PREFIX = 'cw.v1.photo.';
const SCHEMA_VERSION = 1;

export function clampBoardCaption(raw) {
  if (typeof raw !== 'string') return '';
  return Array.from(raw.replace(/[\r\n\t]+/g, ' ')).slice(0, MAX_BOARD_CAPTION).join('');
}

export function sanitizeBoardCaption(raw) {
  return clampBoardCaption(raw).trim();
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readJson(store, key) {
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function validPhoto(obj, expectedId) {
  return Boolean(
    obj
    && typeof obj === 'object'
    && obj.v === SCHEMA_VERSION
    && obj.id === expectedId
    && typeof obj.dataUrl === 'string'
    && obj.dataUrl.startsWith('data:image/')
    && typeof obj.width === 'number' && obj.width > 0
    && typeof obj.height === 'number' && obj.height > 0
    && typeof obj.name === 'string'
    && typeof obj.date === 'string',
  );
}

export function createPhotoStorage(store = null) {
  let backend = store;
  if (!backend) {
    try {
      backend = window.localStorage;
    } catch {
      backend = null;
    }
  }

  let ids = [];
  let boardIds = [];
  const boardCaptions = new Map();
  const cache = new Map();

  // Load index and existing photos without deleting anything on read errors.
  if (backend) {
    const index = readJson(backend, PHOTOS_INDEX_KEY);
    if (index && typeof index === 'object' && index.v === SCHEMA_VERSION && Array.isArray(index.ids)) {
      const seen = new Set();
      for (const id of index.ids) {
        if (typeof id !== 'string' || seen.has(id) || ids.length >= MAX_PHOTOS) continue;
        const item = readJson(backend, PHOTO_KEY_PREFIX + id);
        if (validPhoto(item, id)) {
          seen.add(id);
          ids.push(id);
          cache.set(id, item);
        }
      }
      if (Array.isArray(index.board)) {
        boardIds = index.board.filter((id) => typeof id === 'string' && seen.has(id)).slice(0, MAX_BOARD_PHOTOS);
      }
      if (index.captions && typeof index.captions === 'object') {
        for (const id of boardIds) {
          const text = sanitizeBoardCaption(index.captions[id]);
          if (text) boardCaptions.set(id, text);
        }
      }
    }
  }

  function saveIndex(nextIds, nextBoard, nextCaptions = boardCaptions) {
    if (!backend) return false;
    try {
      backend.setItem(PHOTOS_INDEX_KEY, JSON.stringify({
        v: SCHEMA_VERSION,
        ids: nextIds,
        board: nextBoard,
        captions: Object.fromEntries(nextCaptions),
      }));
      return true;
    } catch {
      return false;
    }
  }

  function formatRecord(item) {
    return {
      ...item,
      dateText: formatThaiDate(item.date) || item.date,
      caption: boardCaptions.get(item.id) || '',
    };
  }

  return {
    get count() { return ids.length; },
    get max() { return MAX_PHOTOS; },
    get boardMax() { return MAX_BOARD_PHOTOS; },
    get isFull() { return ids.length >= MAX_PHOTOS; },
    list() {
      return ids.map((id) => formatRecord(cache.get(id)));
    },
    latest() {
      return ids.length ? formatRecord(cache.get(ids[0])) : null;
    },
    get(id) {
      const item = cache.get(id);
      return item ? formatRecord(item) : null;
    },
    get boardIds() {
      return [...boardIds];
    },
    get boardCount() {
      return boardIds.length;
    },
    getBoardCaption(id) {
      return boardCaptions.get(id) || '';
    },
    boardList() {
      return boardIds.map((id) => formatRecord(cache.get(id))).filter(Boolean);
    },
    isOnBoard(id) {
      return boardIds.includes(id);
    },
    addToBoard(id, caption = '') {
      if (!cache.has(id) || boardIds.includes(id) || boardIds.length >= MAX_BOARD_PHOTOS) return false;
      const nextBoard = [...boardIds, id];
      const nextCaptions = new Map(boardCaptions);
      const clean = sanitizeBoardCaption(caption);
      if (clean) nextCaptions.set(id, clean);
      else nextCaptions.delete(id);
      if (backend && !saveIndex(ids, nextBoard, nextCaptions)) return false;
      boardIds = nextBoard;
      boardCaptions.clear();
      for (const [k, v] of nextCaptions) boardCaptions.set(k, v);
      return true;
    },
    removeFromBoard(id) {
      if (!boardIds.includes(id)) return false;
      const nextBoard = boardIds.filter((x) => x !== id);
      const nextCaptions = new Map(boardCaptions);
      nextCaptions.delete(id);
      if (backend) saveIndex(ids, nextBoard, nextCaptions);
      boardIds = nextBoard;
      boardCaptions.delete(id);
      return true;
    },
    replaceBoardPhoto(newId, caption = '') {
      if (!cache.has(newId)) return false;
      const nextBoard = [newId];
      const nextCaptions = new Map();
      const clean = sanitizeBoardCaption(caption);
      if (clean) nextCaptions.set(newId, clean);
      if (backend && !saveIndex(ids, nextBoard, nextCaptions)) return false;
      boardIds = nextBoard;
      boardCaptions.clear();
      for (const [k, v] of nextCaptions) boardCaptions.set(k, v);
      return true;
    },
    // Returns { ok: true, photo } or { ok: false, reason: 'full' | 'quota' | 'unavailable' }.
    // Never deletes an old photo to make room.
    add({ dataUrl, width, height, name, date = todayIso() }) {
      if (ids.length >= MAX_PHOTOS) return { ok: false, reason: 'full' };
      if (!backend) return { ok: false, reason: 'unavailable' };

      const id = makeId();
      const record = {
        v: SCHEMA_VERSION,
        id,
        dataUrl,
        width,
        height,
        name,
        date,
      };
      const key = PHOTO_KEY_PREFIX + id;
      try {
        backend.setItem(key, JSON.stringify(record));
      } catch (err) {
        const quota = err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014);
        return { ok: false, reason: quota ? 'quota' : 'unavailable' };
      }

      const nextIds = [id, ...ids];
      if (!saveIndex(nextIds, boardIds)) {
        try { backend.removeItem(key); } catch { /* ignore */ }
        return { ok: false, reason: 'quota' };
      }

      ids = nextIds;
      cache.set(id, record);
      return { ok: true, photo: formatRecord(record) };
    },
    remove(id) {
      if (!cache.has(id)) return false;
      const nextIds = ids.filter((x) => x !== id);
      const nextBoard = boardIds.filter((x) => x !== id);
      const nextCaptions = new Map(boardCaptions);
      nextCaptions.delete(id);
      if (backend) {
        try { backend.removeItem(PHOTO_KEY_PREFIX + id); } catch { /* ignore */ }
        saveIndex(nextIds, nextBoard, nextCaptions);
      }
      ids = nextIds;
      boardIds = nextBoard;
      boardCaptions.delete(id);
      cache.delete(id);
      return true;
    },
  };
}
