// Run after editing src/world/layout.js:  node tools/check-layout.mjs
// Fails when a villager would walk on water, a skater leaves the ice, or
// something is placed outside the world.
import { CONFIG, ref } from '../src/config.js';
import { PEOPLE, PLAYER, PIP, STREAMS, RINK, BRIDGE, BUILDINGS, PINES, LAMPS } from '../src/world/layout.js';

const problems = [];

function distanceToLine(x, y, points) {
  let best = Infinity;
  for (let n = 0; n + 1 < points.length; n++) {
    const [ax, ay] = points[n];
    const [bx, by] = points[n + 1];
    const vx = bx - ax;
    const vy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    best = Math.min(best, Math.hypot(x - ax - vx * t, y - ay - vy * t));
  }
  return best;
}

const onBridge = (x, y) => distanceToLine(x, y, [BRIDGE.from, BRIDGE.to]) < 60;
const inWater = (x, y) => !onBridge(x, y)
  && STREAMS.some(([points, half]) => distanceToLine(x, y, points) < half);
const onIce = (x, y) => ((x - RINK.x) / RINK.rx) ** 2 + ((y - RINK.y) / RINK.ry) ** 2 < 1;

PEOPLE.forEach((p, n) => {
  if (p.mode === 'skate') {
    // Same loop as actors.js, in reference pixels.
    const [rx, ry, phase] = p.orbit;
    for (let a = 0; a < Math.PI * 2; a += 0.1) {
      const x = p.at[0] + (Math.cos(a) - Math.cos(phase)) * rx * 0.68;
      const y = p.at[1] + (Math.sin(a) - Math.sin(phase)) * ry * 0.68;
      if (!onIce(x, y)) { problems.push(`skater ${n} leaves the ice near ${x | 0},${y | 0}`); break; }
    }
    return;
  }
  const to = p.to || p.at;
  for (let t = 0; t <= 1; t += 0.05) {
    const x = p.at[0] + (to[0] - p.at[0]) * t;
    const y = p.at[1] + (to[1] - p.at[1]) * t;
    if (inWater(x, y)) { problems.push(`villager ${n} walks into water at ${x | 0},${y | 0}`); break; }
  }
});

if (inWater(...PLAYER.at)) problems.push('the player starts in water');
if (inWater(...PIP.at)) problems.push('Pip stands in water');

const placed = [...BUILDINGS.map((b) => [b.id, b.at]), ...PINES.map((p) => ['pine', p]),
  ...LAMPS.map((p) => ['lamp', p]), ['player', PLAYER.at], ['Pip', PIP.at]];
for (const [id, at] of placed) {
  const w = ref(at[0], at[1]);
  if (w.x < 0 || w.y < 0 || w.x > CONFIG.world.w || w.y > CONFIG.world.h) {
    problems.push(`${id} at ${at[0]},${at[1]} is outside the world`);
  }
}
const ids = BUILDINGS.map((b) => b.id);
if (new Set(ids).size !== ids.length) problems.push('two buildings share an id');

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Layout OK: ${BUILDINGS.length} buildings, ${PEOPLE.length} villagers, 1 player, Pip.`);
