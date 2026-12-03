// Shared shape of the arched bridge, used by the deck, the railings and people.
import { ref } from '../config.js';
import { BRIDGE } from './layout.js';

export const RAIL_SPANS = 7;

export function bridgeGeometry() {
  const a = ref(BRIDGE.from[0], BRIDGE.from[1]);
  const b = ref(BRIDGE.to[0], BRIDGE.to[1]);
  const wx = BRIDGE.width[0] / 2 * 1.2;
  const wy = BRIDGE.width[1] / 2 * 1.2;
  const lift = (t) => Math.sin(t * Math.PI) * BRIDGE.arch / 2;
  return {
    // t runs along the bridge; k runs from the far edge (0) to the near edge (1).
    point(t, k) {
      return [a.x + (b.x - a.x) * t + (k - 0.5) * wx,
        a.y + (b.y - a.y) * t + (k - 0.5) * wy - lift(t)];
    },
    lift,
  };
}
