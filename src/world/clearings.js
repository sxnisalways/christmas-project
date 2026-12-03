// Where the baked background forest must not grow. Coordinates are reference px.
import { PLAZA, LANES, STREAMS, RINK, PONDS, BUILDINGS } from './layout.js';

function inPolygon(x, y, pts) {
  let inside = false;
  for (let n = 0, m = pts.length - 1; n < pts.length; m = n++) {
    const [ax, ay] = pts[n];
    const [bx, by] = pts[m];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function nearLine(x, y, points, reach) {
  for (let n = 0; n + 1 < points.length; n++) {
    const [ax, ay] = points[n];
    const [bx, by] = points[n + 1];
    const vx = bx - ax;
    const vy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    if (Math.hypot(x - ax - vx * t, y - ay - vy * t) < reach) return true;
  }
  return false;
}

export function createKeepClear() {
  const oval = (x, y, e, grow) =>
    ((x - e.x) / (e.rx + grow)) ** 2 + ((y - e.y) / (e.ry + grow)) ** 2 < 1;
  // The open village itself, in a few generous ovals.
  const open = [
    { x: 760, y: 640, rx: 640, ry: 250 }, { x: 420, y: 450, rx: 230, ry: 110 },
    { x: 1420, y: 580, rx: 230, ry: 170 }, { x: 820, y: 370, rx: 180, ry: 80 },
    { x: 180, y: 540, rx: 190, ry: 90 }, { x: 560, y: 320, rx: 130, ry: 70 },
    { x: 1500, y: 1180, rx: 250, ry: 120 }, { x: 330, y: 1100, rx: 170, ry: 110 },
  ];
  // A tree is tall, so test its crown as well as its trunk.
  const blocked = (x, y) => open.some((e) => oval(x, y, e, 0))
    || oval(x, y, RINK, 60)
    || PONDS.some((p) => oval(x, y, p, 30))
    || BUILDINGS.some((b) => Math.abs(x - b.at[0]) < 110 && y > b.at[1] - 70 && y < b.at[1] + 80)
    || inPolygon(x, y, PLAZA)
    || LANES.some(([pts, half]) => nearLine(x, y, pts, half + 30))
    || STREAMS.some(([pts, half]) => nearLine(x, y, pts, half + 26));
  return (x, y) => blocked(x, y) || (y > 330 && blocked(x, y - 52));
}
