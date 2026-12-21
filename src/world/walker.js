// The player's own behaviour: wander the plaza, stop, look around, move on.
// Every few trips it goes to look at an activity point, then wanders on. Looking
// changes nothing and opens nothing.
// Every few minutes it also walks across the bridge, stops there and comes back.
// It only moves the player object, so actors.js (villagers) is untouched and
// later controls can replace this module.
const SPEED = 15;              // art pixels per second
const STRIDE = 3.4;            // art pixels per animation step
const CYCLE = ['stepA', 'stand', 'stepB', 'stand'];
const TRIP = { min: 30, max: 170 };
const REST = { min: 1.2, max: 4 };
const LONG_REST = { chance: 0.25, min: 4.5, max: 8 };
const LOOK_AHEAD = 7;          // face along the path, not each tiny corner of it
const TURN = 0.25;             // a beat to face the new way before stepping off
const VISIT_EVERY = 3;         // every third trip goes to an activity point
const LOOK_FOR = 4;            // seconds spent looking at it
const THERE = 12;              // closer than this, a trip there would not show
const CROSS_EVERY = { min: 120, max: 180 };   // seconds from one crossing to the next
const CROSS_REST = { min: 3, max: 5 };        // seconds on the far bank
const CROSS_FROM = 0.6;        // already this far over the bridge: not worth a trip
const BRIDGE_SPLIT = 0.35;     // matches visitors.js plaza/far-bank split along the bridge

export function createWalker(player, map, { spots = [], random = Math.random, canCrossBridge = true } = {}) {
  let route = [];
  let wait = 2.5;              // stand at the start so visitors can find the player
  let turning = 0;
  let travelled = 0;
  let view = 'front';
  let glance = Infinity;
  const recent = [{ x: player.x, y: player.y }];
  let trips = 0;               // ordinary trips since the last visit
  let heading = null;          // the spot we are on the way to look at
  let looking = null;          // the spot we are looking at now
  let lastVisit = '';
  let crossAfter = null;       // seconds until the next crossing is due
  let crossing = null;         // 'over' on the way across, 'back' until we set off home

  const between = (r) => r.min + random() * (r.max - r.min);
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function face(dx, dy) {
    if (Math.abs(dx) >= Math.abs(dy) * 0.8) {
      view = 'side';
      player.flip = dx < 0;     // the side view is drawn facing right
    } else {
      view = dy < 0 ? 'back' : 'front';
      player.flip = false;
    }
  }

  function pose(name) {
    player.frame = view === 'front' ? name : `${view}-${name}`;
  }

  // Of a few random places, take the one farthest from where we have just been.
  function chooseRoute() {
    const bridge = !canCrossBridge && map.bridge && typeof map.bridge.along === 'function' ? map.bridge : null;
    const onFarSide = bridge ? bridge.along(player) < BRIDGE_SPLIT : false;
    let best = null;
    let found = 0;
    for (let n = 0; n < 60 && found < 4; n++) {
      const spot = map.centre(map.cells[Math.floor(random() * map.cells.length)]);
      const length = apart(player, spot);
      if (length < TRIP.min || length > TRIP.max || !map.restable(spot)) continue;
      if (bridge && (bridge.along(spot) < BRIDGE_SPLIT) !== onFarSide) continue;
      found += 1;
      const score = Math.min(...recent.map((r) => apart(r, spot)));
      if (!best || score > best.score) best = { spot, score };
    }
    const path = best && map.path(player, best.spot);
    if (!path || !path.length) return false;
    recent.push(best.spot);
    if (recent.length > 3) recent.shift();
    route = path;
    return true;
  }

  // Sets off to look at an activity point, never the same one twice running.
  function chooseVisit() {
    const choices = spots.filter((s) => s.id !== lastVisit && apart(player, s) >= THERE);
    if (!choices.length) return false;
    const spot = choices[Math.floor(random() * choices.length)];
    const path = map.path(player, spot);
    if (!path || !path.length) return false;
    heading = spot;
    lastVisit = spot.id;
    recent.push({ x: spot.x, y: spot.y });
    if (recent.length > 3) recent.shift();
    route = path;
    return true;
  }

  // A random resting place among these cells.
  function pickRest(places) {
    const left = [...places];
    while (left.length) {
      const [spot] = left.splice(Math.floor(random() * left.length), 1);
      if (map.restable(spot)) return spot;
    }
    return null;
  }

  function goTo(places) {
    const spot = pickRest(places);
    if (!spot) return false;
    const path = map.path(player, spot);
    if (!path || !path.length) return false;
    recent.push(spot);
    if (recent.length > 3) recent.shift();
    route = path;
    return true;
  }

  function setOff() {
    if (crossing === 'back' && goTo(map.bridge.nearSide)) {
      crossing = null;
      return true;
    }
    if (canCrossBridge && crossAfter <= 0 && map.bridge.along(player) >= CROSS_FROM && goTo(map.bridge.farSide)) {
      crossing = 'over';
      crossAfter = between(CROSS_EVERY);
      return true;
    }
    if (trips >= VISIT_EVERY - 1 && chooseVisit()) {
      trips = 0;
      return true;
    }
    if (!chooseRoute()) return false;
    trips += 1;
    return true;
  }

  function lookAt(spot) {
    const dx = spot.look.x - player.x;
    const dy = spot.look.y - player.y;
    // Turn sideways sooner than when walking: a face reads better than a back.
    face(dx, Math.abs(dx) >= Math.abs(dy) * 0.6 ? 0 : dy);
  }

  function arrive() {
    if (heading) {
      looking = heading;
      heading = null;
      wait = LOOK_FOR;
      glance = Infinity;        // eyes stay on the thing
      lookAt(looking);
      return;
    }
    const over = crossing === 'over';
    if (over) crossing = 'back';
    const long = !over && random() < LONG_REST.chance;
    wait = between(over ? CROSS_REST : long ? LONG_REST : REST);
    // After walking away from us, turn round; on a long rest, look about.
    if (view === 'back') view = 'front';
    glance = long ? between({ min: 1.2, max: 2.6 }) : Infinity;
  }

  function rest(dt) {
    wait -= dt;
    glance -= dt;
    if (glance <= 0) {
      const pick = random();
      view = pick < 0.5 ? 'front' : 'side';
      player.flip = view === 'side' && pick < 0.75;
      glance = between({ min: 1.2, max: 2.6 });
    }
    if (wait > 0) return;
    looking = null;
    if (!setOff()) { wait = 0.5; return; }
    lookAlongPath();
    turning = TURN;
  }

  // The point a little further along the path, used to choose which way to face.
  function ahead() {
    let from = player;
    let left = LOOK_AHEAD;
    for (const next of route) {
      const d = apart(from, next);
      if (d >= left) {
        return { x: from.x + (next.x - from.x) * left / d, y: from.y + (next.y - from.y) * left / d };
      }
      left -= d;
      from = next;
    }
    return from;
  }

  function lookAlongPath() {
    const to = ahead();
    face(to.x - player.x, to.y - player.y);
  }

  function walk(dt) {
    let step = SPEED * dt;
    while (route.length && step > 0) {
      const next = route[0];
      const left = apart(player, next);
      const move = Math.min(step, left);
      if (left > 0) {
        player.x += (next.x - player.x) * move / left;
        player.y += (next.y - player.y) * move / left;
        travelled += move;
      }
      step -= move;
      if (move === left) route.shift();
    }
    if (route.length) lookAlongPath();
  }

  let meetLeft = 0;
  let meetTarget = null;

  function startMeet(target, duration = 3.2) {
    meetTarget = target;
    meetLeft = Math.max(meetLeft, duration);
    if (target) {
      const dx = target.x - player.x;
      const dy = target.y - player.y;
      face(dx, Math.abs(dx) >= Math.abs(dy) * 0.5 ? 0 : dy);
    }
  }

  function clearMeet(target = null) {
    if (target && meetTarget && meetTarget !== target) return;
    meetLeft = 0;
    meetTarget = null;
    if (route.length) lookAlongPath();
  }

  return {
    get walking() { return route.length > 0 && meetLeft <= 0; },
    get interacting() { return meetLeft > 0; },
    // 'over' or 'back' during a trip across the bridge, otherwise null.
    get crossing() { return crossing; },
    // The id of the activity point being looked at, or null.
    get looking() { return looking ? looking.id : null; },
    startMeet,
    clearMeet,
    // `paused`: a window is open over the village, so stand still.
    update(dt, { paused = false } = {}) {
      player.clock += dt;
      const blink = player.clock % 3.7 < 0.14 ? 'blink' : 'stand';
      if (!paused) {
        if (meetLeft > 0) {
          meetLeft = Math.max(0, meetLeft - dt);
          if (meetTarget) {
            const dx = meetTarget.x - player.x;
            const dy = meetTarget.y - player.y;
            face(dx, Math.abs(dx) >= Math.abs(dy) * 0.5 ? 0 : dy);
          }
          const bounce = (player.clock * 2.6 | 0) % 2 === 0 ? 'stand' : 'stepA';
          pose(blink === 'blink' ? 'blink' : bounce);
          if (meetLeft <= 0) meetTarget = null;
          return;
        }
        if (crossAfter === null) crossAfter = between(CROSS_EVERY);
        crossAfter -= dt;
        if (turning > 0) turning -= dt;
        else if (route.length) {
          walk(dt);
          if (!route.length) arrive();
          else {
            pose(CYCLE[Math.floor(travelled / STRIDE) % CYCLE.length]);
            return;
          }
        } else rest(dt);
      }
      // The bedroom turns the character to the front; turn back on return.
      if (looking && turning <= 0) lookAt(looking);
      pose(blink);
    },
  };
}
