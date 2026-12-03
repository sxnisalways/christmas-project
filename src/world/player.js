// The player character. It is kept apart from the villagers in actors.js so that
// controls and outfits can be added here without touching NPC behaviour.
// `update` is the idle pose (used in the bedroom); walker.js moves it around the
// village. `setLook` changes the outfit; `rev` tells the renderer to repaint.
import { ref } from '../config.js';
import { makeChibi, paintChibi, CHIBI } from '../art/characters.js';

// The villagers' four front frames, plus the same four from the side and back.
function makeViews(look) {
  const frames = makeChibi(look);
  for (const name of Object.keys(frames)) {
    frames[`side-${name}`] = paintChibi({ ...look, side: true }, name);
    frames[`back-${name}`] = paintChibi({ ...look, back: true }, name);
  }
  return frames;
}

export function createPlayer({ at, look }) {
  const spot = ref(at[0], at[1]);
  const player = {
    look: { ...look }, rev: 0,
    ring: true,        // gold ground ring: this one is the user's, not an NPC
    setLook(patch) {
      player.look = { ...player.look, ...patch };
      player.frames = makeViews(player.look);
      player.rev += 1;
    },
    frames: makeViews(look), x: spot.x, y: spot.y, flip: false, frame: 'stand',
    size: CHIBI,
    clock: 0,
    update(dt) {
      player.clock += dt;
      player.flip = false;
      player.frame = player.clock % 3.7 < 0.14 ? 'blink' : 'stand';
    },
  };
  return player;
}
