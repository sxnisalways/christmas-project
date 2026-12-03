// Where the user's character stands to look at an activity point. The spots are
// worked out from the real sprites and the walk map: the open cell closest to the
// foot of the object, as long as the character there hides very little of what it
// is looking at and does not crowd Pip. Nothing is typed in by hand.
import { ACTIVITIES } from './activities.js';

const BODY = { half: 10, top: 36 };
const MAX_HIDDEN = 0.05;   // share of the viewed object the character may cover
const PIP_ROOM = 40;       // art pixels

// The sprite's drawn pixels: its lowest point in each column, and its centre.
function shape(image) {
  const { width, height } = image;
  const data = image.getContext('2d').getImageData(0, 0, width, height).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height
    && data[(y * width + x) * 4 + 3] > 128;
  const base = [];
  let count = 0;
  let sumX = 0;
  let sumY = 0;
  for (let x = 0; x < width; x++) {
    let low = -1;
    for (let y = 0; y < height; y++) {
      if (!solid(x, y)) continue;
      low = y;
      count += 1;
      sumX += x;
      sumY += y;
    }
    if (low >= 0) base.push({ x, y: low });
  }
  return { solid, base, count, centre: { x: sumX / count, y: sumY / count } };
}

export function findVisitSpots({ objects, walkMap, pip }) {
  return ACTIVITIES.filter((activity) => activity.visit).map((activity) => {
    const o = objects.find((item) => item.id === activity.objects[0]);
    const { solid, base, count, centre } = shape(o.image);

    const hidden = (p) => {
      if (o.depth > p.y + 0.5) return 0;   // the object is in front, not behind
      let covered = 0;
      for (let y = p.y - BODY.top; y < p.y; y++) {
        for (let x = p.x - BODY.half; x < p.x + BODY.half; x++) {
          if (solid(Math.round(x - o.x), Math.round(y - o.y))) covered += 1;
        }
      }
      return covered / count;
    };

    const near = walkMap.cells.map(walkMap.centre)
      .map((p) => ({
        p,
        distance: Math.min(...base.map((b) => Math.hypot(o.x + b.x - p.x, o.y + b.y - p.y))),
      }))
      .sort((a, b) => a.distance - b.distance);
    const best = near.find(({ p }) => Math.hypot(p.x - pip.x, p.y - pip.y) >= PIP_ROOM
      && walkMap.restable(p) && hidden(p) <= MAX_HIDDEN);
    if (!best) throw new Error(`Nowhere to look at "${activity.id}" from`);
    return {
      id: activity.id,
      x: best.p.x,
      y: best.p.y,
      look: { x: o.x + centre.x, y: o.y + centre.y },
    };
  });
}
