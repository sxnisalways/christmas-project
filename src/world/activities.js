// The activity points of the village, listed in one place. Each points at objects
// that are really in the scene (or an elliptical area like the ice rink); tapping
// any of them, or the badge, starts it.
// `badge.on` is the object the badge belongs to, and `dx`, `dy` move it from the
// middle of that object's top edge (art pixels). `badge.at` gives exact world coords.
// `visit` marks the places the user's character walks to on its own (visits.js).
import { ref } from '../config.js';
import { RINK } from './layout.js';
import { bridgeGeometry } from './bridge.js';

const rinkPos = ref(RINK.x, RINK.y);
const bridgeMid = bridgeGeometry().point(0.5, 0.5);

export const ACTIVITIES = [
  { id: 'tree', title: 'ต้นคริสต์มาส', view: true, visit: true, objects: ['giant-tree'],
    badge: { on: 'giant-tree', dx: 40, dy: 96 } },
  { id: 'board', title: 'บอร์ดความทรงจำ', visit: true, objects: ['memory-board'],
    badge: { on: 'memory-board', dx: 0, dy: 10 } },
  { id: 'fortune', title: 'ซุ้มลูกแก้วทำนาย 2027', objects: ['gift-stall'],
    badge: { on: 'gift-stall', dx: 0, dy: -6 } },
  { id: 'bakery', title: 'ร้านเบเกอรี่', objects: ['bakery'],
    badge: { on: 'bakery', dx: 0, dy: -6 } },
  { id: 'stack', title: 'ซ้อนกล่องของขวัญ', objects: ['market-hut'],
    badge: { on: 'market-hut', dx: 0, dy: -6 } },
  { id: 'flappy', title: 'ซานต้าลอดปล่องไฟ', objects: [],
    area: { cx: Math.round(bridgeMid[0]), cy: Math.round(bridgeMid[1]), rx: 64, ry: 38 },
    badge: { at: { x: Math.round(bridgeMid[0]), y: Math.round(bridgeMid[1] - 18) } } },
  { id: 'rink', title: 'ลานสเก็ตน้ำแข็ง', objects: [],
    area: { cx: rinkPos.x, cy: rinkPos.y, rx: RINK.rx / 2, ry: RINK.ry / 2 },
    badge: { at: { x: rinkPos.x, y: rinkPos.y - 26 } } },
];

// Where each badge goes, measured from the drawn pixels of its object (or badge.at).
export function placeBadges(objects) {
  return ACTIVITIES.map(({ id, badge }) => {
    if (badge.at) {
      return { id, x: Math.round(badge.at.x), y: Math.round(badge.at.y) };
    }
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
