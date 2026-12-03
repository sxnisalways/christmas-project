// The activity points of the village, listed in one place. Each points at objects
// that are really in the scene; tapping any of them, or the badge, starts it.
// `badge.on` is the object the badge belongs to, and `dx`, `dy` move it from the
// middle of that object's top edge (art pixels). Later phases can add to `view`.
// `visit` marks the places the user's character walks to on its own (visits.js).
// The house is left out: the walk area does not reach it.
import { HOME } from './layout.js';

export const ACTIVITIES = [
  { id: 'tree', title: 'ต้นคริสต์มาส', view: true, visit: true, objects: ['giant-tree'],
    badge: { on: 'giant-tree', dx: 40, dy: 96 } },
  { id: 'snowman', title: 'ตุ๊กตาหิมะ', view: true, visit: true, objects: ['snowman'],
    badge: { on: 'snowman', dx: 0, dy: -9 } },
  { id: 'board', title: 'บอร์ดความทรงจำ', visit: true, objects: ['memory-board'],
    badge: { on: 'memory-board', dx: 0, dy: 10 } },
  { id: 'home', title: 'บ้าน', objects: ['home-sign', HOME.buildingId],
    badge: { on: 'home-sign', dx: 0, dy: -9 } },
];

// Where each badge goes, measured from the drawn pixels of its object.
export function placeBadges(objects) {
  return ACTIVITIES.map(({ id, badge }) => {
    const o = objects.find((item) => item.id === badge.on);
    if (!o) throw new Error(`No scene object "${badge.on}"`);
    const { width, height } = o.image;
    const data = o.image.getContext('2d').getImageData(0, 0, width, height).data;
    let left = width;
    let right = 0;
    let top = height;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] <= 128) continue;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
      }
    }
    return { id, x: o.x + Math.round((left + right) / 2) + badge.dx, y: o.y + top + badge.dy };
  });
}
