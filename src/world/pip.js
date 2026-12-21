// Pip stays at one spot near the tree, blinking and looking around. What Pip
// says is in guide.js. Kept apart from the
// villagers (actors.js) and from the user's character (player.js).
import { ref } from '../config.js';
import { makePipFrames } from '../art/pip.js';

const FRONT = [2.5, 5];     // seconds spent facing forward
const GLANCE = [0.9, 1.7];  // seconds spent looking to one side
const BLINK_EVERY = 3.4;
const BLINK = 0.14;

export function createPip({ at }, random = Math.random) {
  const spot = ref(at[0], at[1]);
  const between = ([low, high]) => low + random() * (high - low);
  let left = between(FRONT);
  let looking = false;
  let happyLeft = 0;

  const pip = {
    frames: makePipFrames(),
    cleanFrames: makePipFrames({ bubble: false }),
    x: spot.x, y: spot.y, flip: false, frame: 'stand',
    clock: 0,
    celebrate(seconds = 2.6) {
      happyLeft = Math.max(happyLeft, seconds);
    },
    // While talking Pip faces the user; during special events Pip cheers or looks up.
    update(dt, { talking = false, eventState = null } = {}) {
      pip.clock += dt;
      if (happyLeft > 0) happyLeft = Math.max(0, happyLeft - dt);

      const ev = eventState && eventState.strength > 0.25 ? eventState.id : null;
      if (happyLeft > 0) {
        pip.flip = false;
        pip.frame = (pip.clock * 3.5 | 0) % 2 === 0 ? 'happy' : 'stand';
        return;
      }
      if (talking) {
        looking = false;
        pip.flip = false;
        left = Math.max(left, FRONT[0]);
        const closed = pip.clock % BLINK_EVERY < BLINK;
        pip.frame = closed ? 'blink' : (ev === 'santa' ? 'happy' : 'stand');
        return;
      }
      if (ev === 'santa') {
        pip.flip = eventState.progress < 0.5;
        pip.frame = (pip.clock * 3 | 0) % 2 === 0 ? 'happy' : 'stand';
        return;
      }
      if (ev === 'aurora' || ev === 'meteor' || ev === 'fireworks') {
        pip.flip = false;
        const closed = pip.clock % BLINK_EVERY < BLINK;
        pip.frame = closed ? 'blink' : 'lookUp';
        return;
      }

      left -= dt;
      if (left <= 0) {
        looking = !looking;
        pip.flip = looking && random() < 0.5;
        left = between(looking ? GLANCE : FRONT);
      }
      const closed = pip.clock % BLINK_EVERY < BLINK;
      if (looking) pip.frame = closed ? 'lookBlink' : 'look';
      else pip.frame = closed ? 'blink' : 'stand';
    },
  };
  return pip;
}
