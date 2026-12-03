// Villagers. This is deliberately small: idle, stroll between two spots, or
// skate a loop. Richer behaviour can replace `update` without touching drawing.
import { ref } from '../config.js';
import { makeChibi, CHIBI } from '../art/characters.js';

const STROLL_SPEED = 11;   // art pixels per second
const PAUSE = 2.8;         // seconds

export function createActors(people) {
  const list = people.map((p, n) => {
    const home = ref(p.at[0], p.at[1]);
    return {
      frames: makeChibi(p.look), mode: p.mode || 'idle', home, x: home.x, y: home.y,
      to: p.to ? ref(p.to[0], p.to[1]) : null, orbit: p.orbit,
      clock: n * 1.37, pos: 0, dir: 1, wait: n % 3, flip: false, frame: 'stand',
    };
  });

  function step(a, dt, eventState) {
    a.clock += dt;
    const ev = eventState && eventState.strength > 0.2 ? eventState.id : null;
    a.frame = a.clock % 3.7 < 0.14 && !a.mode.startsWith('s') ? 'blink' : 'stand';

    if (a.mode === 'stroll') {
      if (ev === 'santa') {
        // Pause stroll and excitedly watch Santa's sleigh cross the sky.
        a.flip = eventState.progress < 0.5;
        a.frame = (a.clock * 3 | 0) % 2 ? 'stepA' : 'stand';
        return;
      }
      if (a.wait > 0) { a.wait -= dt; return; }
      const dx = a.to.x - a.home.x;
      const dy = a.to.y - a.home.y;
      const speed = ev === 'snowstorm' ? STROLL_SPEED * 0.45 : STROLL_SPEED;
      a.pos += a.dir * speed * dt / Math.hypot(dx, dy);
      if (a.pos >= 1 || a.pos <= 0) {
        a.pos = Math.max(0, Math.min(1, a.pos));
        a.dir *= -1;
        a.wait = ev === 'snowstorm' ? PAUSE * 1.4 : PAUSE;
      } else {
        a.frame = (a.clock * (ev === 'snowstorm' ? 3 : 5) | 0) % 2 ? 'stepA' : 'stepB';
        a.flip = dx * a.dir < 0;
      }
      a.x = a.home.x + dx * a.pos;
      a.y = a.home.y + dy * a.pos;
    } else if (a.mode === 'skate') {
      const [rx, ry, phase] = a.orbit;
      const rate = ev === 'snowstorm' ? 0.3 : 0.42;
      const angle = a.clock * rate + phase;
      // Loop around a centre chosen so the path starts near the home spot.
      a.x = a.home.x + (Math.cos(angle) - Math.cos(phase)) * rx * 0.34;
      a.y = a.home.y + (Math.sin(angle) - Math.sin(phase)) * ry * 0.34;
      a.flip = Math.sin(angle) > 0;
      a.frame = (a.clock * 1.6 | 0) % 3 === 0 ? 'stepA' : 'stand';
    } else if (ev === 'santa') {
      a.flip = eventState.progress < 0.5;
    }
  }

  return {
    list,
    size: CHIBI,
    update(dt, eventState = null) { for (const a of list) step(a, dt, eventState); },
  };
}
