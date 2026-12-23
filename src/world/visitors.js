// Displayed online visitors in the village scene (Phase 4 Step 2).
// Keeps visitor selection separate from the online roster so the village stays
// cozy and uncluttered (4 on mobile, 6 on iPad/Desktop, 3 if performance guard triggers).
import { makeChibi, paintChibi, CHIBI } from '../art/characters.js';
import { createWalker } from './walker.js';

export const VISITORS_KEY = 'cw.v1.visitors';
const MIN_SPAWN_GAP = 24; // art px between visitors, player, and Pip

function makeViews(look) {
  const frames = makeChibi(look);
  for (const name of Object.keys(frames)) {
    frames[`side-${name}`] = paintChibi({ ...look, side: true }, name);
    frames[`back-${name}`] = paintChibi({ ...look, back: true }, name);
  }
  return frames;
}

function lookSignature(look) {
  return JSON.stringify([
    look.hair || '', look.style || '', look.hat ?? false,
    look.coat || '', look.scarf || '', look.legs || '', look.acc || '',
    look.outfit || '',
  ]);
}

function readSavedIds(store) {
  if (!store) return [];
  try {
    const raw = store.getItem(VISITORS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && parsed.v === 1 && Array.isArray(parsed.ids)) {
      return parsed.ids.filter((id) => typeof id === 'string');
    }
  } catch { /* ignore */ }
  return [];
}

function saveIds(store, ids) {
  if (!store) return;
  try {
    store.setItem(VISITORS_KEY, JSON.stringify({ v: 1, ids }));
  } catch { /* ignore */ }
}

export function createVisitors(scene, { store = null, random = Math.random } = {}) {
  let backend = store;
  if (!backend) {
    try {
      backend = window.localStorage;
    } catch {
      backend = null;
    }
  }

  let lite = false;
  const entries = new Map(); // id -> { actor, walker, sig }
  const dismissedIds = new Set(); // visitors manually removed in this session
  let savedIds = readSavedIds(backend);

  function computeLimit() {
    if (lite) return 3;
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    return width < 768 ? 4 : 6;
  }

  function pickSpawnSpot() {
    const map = scene.walkMap;
    const avoid = [
      { x: scene.player.x, y: scene.player.y },
      { x: scene.pip.x, y: scene.pip.y },
      ...[...entries.values()].map((e) => ({ x: e.actor.x, y: e.actor.y })),
    ];
    let best = null;
    for (let n = 0; n < 80; n++) {
      const cell = map.cells[Math.floor(random() * map.cells.length)];
      const pt = map.centre(cell);
      // Keep visitors in the main village plaza (not across the far bridge bank).
      if (!map.restable(pt) || map.bridge.along(pt) < 0.35) continue;
      const gap = Math.min(...avoid.map((a) => Math.hypot(a.x - pt.x, a.y - pt.y)));
      if (gap >= MIN_SPAWN_GAP) return pt;
      if (!best || gap > best.gap) best = { pt, gap };
    }
    return best ? best.pt : { x: scene.player.x + 28, y: scene.player.y };
  }

  function persist() {
    savedIds = [...entries.keys()];
    saveIds(backend, savedIds);
  }

  function trimToLimit() {
    const limit = computeLimit();
    if (entries.size <= limit) return false;
    // Drop offline visitors first, then most recently added online ones.
    const removable = [
      ...[...entries.entries()].filter(([, e]) => !e.actor.online).reverse(),
      ...[...entries.entries()].filter(([, e]) => e.actor.online).reverse(),
    ];
    let changed = false;
    for (const [id] of removable) {
      if (entries.size <= limit) break;
      entries.delete(id);
      changed = true;
    }
    if (changed) persist();
    return changed;
  }

  function add(profile, { manual = false } = {}) {
    if (!profile || !profile.id) return { ok: false, reason: 'invalid' };
    if (entries.has(profile.id)) return { ok: false, reason: 'exists' };
    if (entries.size >= computeLimit()) return { ok: false, reason: 'full' };

    if (manual) dismissedIds.delete(profile.id);
    const spot = pickSpawnSpot();
    const look = { ...profile.look };
    const actor = {
      id: profile.id,
      name: profile.name,
      bio: profile.bio || 'Merry Christmas!',
      joined: profile.joined || '',
      joinedText: profile.joinedText || '',
      featuredPhotoUrl: profile.featuredPhotoUrl || null,
      online: Boolean(profile.online),
      look,
      rev: 0,
      ring: 'visitor',
      frames: makeViews(look),
      x: spot.x,
      y: spot.y,
      flip: false,
      frame: 'stand',
      size: CHIBI,
      clock: random() * 6,
    };
    const walker = createWalker(actor, scene.walkMap, {
      spots: [],
      random,
      canCrossBridge: false,
    });
    entries.set(profile.id, { actor, walker, sig: lookSignature(look) });
    persist();
    return { ok: true, visitor: actor };
  }

  function remove(id, { manual = false } = {}) {
    if (!entries.has(id)) return false;
    entries.delete(id);
    if (manual) dismissedIds.add(id);
    persist();
    return true;
  }

  function syncFromProfiles(profiles) {
    const byId = new Map(profiles.map((p) => [p.id, p]));
    let changed = false;
    for (const [id, entry] of [...entries.entries()]) {
      const fresh = byId.get(id);
      if (!fresh) {
        entries.delete(id);
        changed = true;
        continue;
      }
      entry.actor.name = fresh.name;
      entry.actor.bio = fresh.bio || 'Merry Christmas!';
      entry.actor.joined = fresh.joined || entry.actor.joined;
      entry.actor.joinedText = fresh.joinedText || entry.actor.joinedText;
      entry.actor.featuredPhotoUrl = fresh.featuredPhotoUrl || null;
      entry.actor.online = Boolean(fresh.online);
      const nextSig = lookSignature(fresh.look);
      if (nextSig !== entry.sig) {
        entry.actor.look = { ...fresh.look };
        entry.actor.frames = makeViews(fresh.look);
        entry.actor.rev += 1;
        entry.sig = nextSig;
        changed = true;
      }
    }
    if (changed) persist();
    return changed;
  }

  // Auto-populates the village on load & refresh:
  // 1) Restores previously selected visitors (if still in roster)
  // 2) Auto-fills up to the device limit: online players first, then recent offline
  // 3) If a newly online player arrives while an offline visitor occupies a slot, swaps them in
  function autoPopulate(roster) {
    if (!Array.isArray(roster) || !roster.length) return;
    syncFromProfiles(roster);
    trimToLimit();
    const limit = computeLimit();
    const byId = new Map(roster.map((p) => [p.id, p]));

    // Restore saved selection first (unless manually dismissed in this session).
    for (const id of savedIds) {
      if (entries.size >= limit) break;
      if (dismissedIds.has(id) || entries.has(id)) continue;
      const p = byId.get(id);
      if (p) add(p);
    }

    // Fill remaining slots automatically (roster is already sorted online-first).
    for (const p of roster) {
      if (entries.size >= limit) break;
      if (dismissedIds.has(p.id) || entries.has(p.id)) continue;
      add(p);
    }

    // If a newly online player isn't shown yet and an offline visitor is in the scene, swap them in.
    for (const p of roster) {
      if (!p.online || entries.has(p.id) || dismissedIds.has(p.id)) continue;
      const offlineEntry = [...entries.entries()].find(([, e]) => !e.actor.online);
      if (!offlineEntry) break;
      entries.delete(offlineEntry[0]);
      add(p);
    }
  }

  return {
    get list() { return [...entries.values()].map((e) => e.actor); },
    get count() { return entries.size; },
    get limit() { return computeLimit(); },
    get ids() { return [...entries.keys()]; },
    has(id) { return entries.has(id); },
    get(id) { const e = entries.get(id); return e ? e.actor : null; },
    walkerOf(id) { const e = entries.get(id); return e ? e.walker : null; },
    add,
    remove,
    clear() { entries.clear(); persist(); },
    reduce() {
      lite = true;
      return trimToLimit();
    },
    syncFromProfiles,
    autoPopulate,
    restoreFromOnline: autoPopulate,
    update(dt, { paused = false } = {}) {
      for (const entry of entries.values()) {
        entry.walker.update(dt, { paused });
      }
    },
  };
}
