// Autonomous user-to-user character encounters in the village plaza.
// When the player or two displayed visitors walk close to each other, they
// briefly pause, turn to face one another, and exchange a mix of cute icons
// and short festive Thai/Christmas greetings.
// Bubbles hide cleanly in Photo Mode, Bedroom, and Modals.

const MEET_MIN_DIST = 10;
const MEET_MAX_DIST = 30;
const MEET_DURATION = 3.2;     // seconds
const PAIR_COOLDOWN = 50;      // seconds before the same pair greets again
const MAX_ACTIVE_PAIRS = 2;    // keeps the plaza lively without freezing everyone

const EXCHANGES = [
  ['สวัสดี! 👋', 'สวัสดีนะ! ♥'],
  ['Merry X\'mas! ✦', 'สุขสันต์วันคริสต์มาส! 🎄'],
  ['ชุดน่ารักจัง ♪', 'ขอบคุณนะ ♥'],
  ['หนาวจังเลย ❄', 'อบอุ่นไว้ด้วยนะ ♥'],
  ['ดีใจที่เจอกัน! ✦', 'ถ่ายรูปกันไหม? ♪'],
  ['♥', '♥'],
  ['♪', '✦'],
  ['🎁', '♥'],
  ['✦', '♪'],
  ['สวัสดี! ✦', '♥'],
];

function pairKey(idA, idB) {
  return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
}

export function createEncounters({
  scene,
  playerWalker,
  labelsRoot,
  onPlayerMeet = null,
  random = Math.random,
}) {
  const active = []; // { idA, idB, a, b, age, duration, msgA, msgB }
  const cooldowns = new Map(); // pairKey -> remaining seconds
  const nodes = new Map(); // actorId -> div element

  function getParticipants() {
    const list = [{ id: '__player__', actor: scene.player, walker: playerWalker, isPlayer: true }];
    if (scene.visitors) {
      for (const v of scene.visitors.list) {
        const w = scene.visitors.walkerOf(v.id);
        if (w) list.push({ id: v.id, actor: v, walker: w, isPlayer: false });
      }
    }
    return list;
  }

  function isBusy(id) {
    return active.some((e) => e.idA === id || e.idB === id);
  }

  function startPair(pA, pB) {
    const pick = EXCHANGES[Math.floor(random() * EXCHANGES.length)];
    pA.walker.startMeet(pB.actor, MEET_DURATION);
    pB.walker.startMeet(pA.actor, MEET_DURATION);
    active.push({
      idA: pA.id,
      idB: pB.id,
      a: pA.actor,
      b: pB.actor,
      age: 0,
      duration: MEET_DURATION,
      msgA: pick[0],
      msgB: pick[1],
    });
    cooldowns.set(pairKey(pA.id, pB.id), PAIR_COOLDOWN);
    if ((pA.isPlayer || pB.isPlayer) && onPlayerMeet) {
      onPlayerMeet(pA.isPlayer ? pB.actor : pA.actor);
    }
  }

  function update(dt, { paused = false } = {}) {
    if (paused) return;

    for (const [k, left] of [...cooldowns.entries()]) {
      if (left <= dt) cooldowns.delete(k);
      else cooldowns.set(k, left - dt);
    }

    for (let i = active.length - 1; i >= 0; i--) {
      const e = active[i];
      const hasA = e.idA === '__player__' || scene.visitors.has(e.idA);
      const hasB = e.idB === '__player__' || scene.visitors.has(e.idB);
      if (!hasA || !hasB) {
        if (hasA) {
          const wA = e.idA === '__player__' ? playerWalker : scene.visitors.walkerOf(e.idA);
          if (wA && typeof wA.clearMeet === 'function') wA.clearMeet(e.b);
        }
        if (hasB) {
          const wB = e.idB === '__player__' ? playerWalker : scene.visitors.walkerOf(e.idB);
          if (wB && typeof wB.clearMeet === 'function') wB.clearMeet(e.a);
        }
        active.splice(i, 1);
        continue;
      }
      e.age += dt;
      if (e.age >= e.duration) active.splice(i, 1);
    }

    if (active.length >= MAX_ACTIVE_PAIRS) return;
    const people = getParticipants();
    if (people.length < 2) return;

    for (let i = 0; i < people.length && active.length < MAX_ACTIVE_PAIRS; i++) {
      const pA = people[i];
      if (isBusy(pA.id) || pA.walker.interacting) continue;
      if (scene.walkMap.bridge.along(pA.actor) < 0.45) continue;
      for (let j = i + 1; j < people.length && active.length < MAX_ACTIVE_PAIRS; j++) {
        const pB = people[j];
        if (isBusy(pB.id) || pB.walker.interacting) continue;
        if (scene.walkMap.bridge.along(pB.actor) < 0.45) continue;
        if (cooldowns.has(pairKey(pA.id, pB.id))) continue;
        const dist = Math.hypot(pA.actor.x - pB.actor.x, pA.actor.y - pB.actor.y);
        if (dist >= MEET_MIN_DIST && dist <= MEET_MAX_DIST) {
          startPair(pA, pB);
        }
      }
    }
  }

  function syncBubbles({ hidden = false, project }) {
    if (!labelsRoot) return;
    const shown = new Map(); // actorId -> { actor, text, isPlayer }
    if (!hidden) {
      for (const e of active) {
        if (e.age >= 0 && e.age <= 2.25) {
          shown.set(e.idA, { actor: e.a, text: e.msgA, isPlayer: e.idA === '__player__' });
        }
        if (e.age >= 0.55 && e.age <= e.duration) {
          shown.set(e.idB, { actor: e.b, text: e.msgB, isPlayer: e.idB === '__player__' });
        }
      }
    }

    labelsRoot.hidden = hidden || shown.size === 0;
    for (const [id, el] of [...nodes.entries()]) {
      if (!shown.has(id)) {
        el.remove();
        nodes.delete(id);
      }
    }
    if (hidden) return;

    for (const [id, item] of shown.entries()) {
      let el = nodes.get(id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'greet-bubble';
        el.dataset.greetActor = id;
        labelsRoot.append(el);
        nodes.set(id, el);
      }
      if (el.textContent !== item.text) el.textContent = item.text;
      const box = project(item.actor);
      const cx = (box.left + box.right) / 2;
      // Sit neatly above the visitor's name tag (or above the player's head).
      const top = box.top - (item.isPlayer ? 8 : 26);
      const offscreen = cx < -60 || cx > window.innerWidth + 60 || top < -24 || top > window.innerHeight + 24;
      el.hidden = offscreen;
      if (!offscreen) {
        el.style.transform = `translate3d(${Math.round(cx)}px, ${Math.round(top)}px, 0) translate(-50%, -100%)`;
      }
    }
  }

  // Test/debug helper to trigger an encounter immediately between player and first visitor.
  function triggerSample() {
    const people = getParticipants();
    if (people.length < 2) return false;
    startPair(people[0], people[1]);
    return true;
  }

  return {
    get activeCount() { return active.length; },
    update,
    syncBubbles,
    triggerSample,
  };
}
