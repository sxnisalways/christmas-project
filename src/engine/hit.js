// Tap targets in the world. A target is an existing scene object, so its
// position always comes from what is really drawn: no hand-typed coordinates.
// A target may also have a `badge` point (see world/activities.js).

const REACH = 8;                      // finger tolerance around the shape, CSS px
const BADGE_REACH = 22;               // a badge takes taps in a 44 CSS px circle
const BADGE_CORE = 12;                // this close, a badge beats whatever is under it, CSS px
const BADGE_ART = 8;                  // the core always covers the drawn badge, art px
const SOLID_IN_FRONT = ['snowman'];   // nearer objects that keep their own space

export function createHotspots(scene, camera, targets) {
  const masks = new Map();            // sprite -> alpha data, read once

  const opaque = (o, x, y) => {
    const lx = Math.floor(x - o.x);
    const ly = Math.floor(y - o.y);
    const { width, height } = o.image;
    if (lx < 0 || ly < 0 || lx >= width || ly >= height) return false;
    if (!masks.has(o.image)) {
      masks.set(o.image, o.image.getContext('2d').getImageData(0, 0, width, height).data);
    }
    return masks.get(o.image)[(ly * width + lx) * 4 + 3] > 0;
  };

  const list = targets.map((target) => {
    if (!target.objectId) return Object.assign({ object: null }, target);
    const object = scene.objects.find((o) => o.id === target.objectId);
    if (!object) throw new Error(`No scene object "${target.objectId}"`);
    return Object.assign({ object }, target);
  });
  const inArea = (area, x, y, pad = 0) => (
    ((x - area.cx) / (area.rx + pad)) ** 2 + ((y - area.cy) / (area.ry + pad)) ** 2 <= 1
  );
  const blockers = scene.objects.filter((o) => SOLID_IN_FRONT.includes(o.id));

  // Where the tap is in the world, the nearest badge whose circle holds it, and
  // whether it is close enough to that badge's middle to beat everything else.
  const read = (clientX, clientY, area) => {
    const box = area.getBoundingClientRect();
    const perArt = camera.scale / camera.dpr;          // CSS px per art px
    const x = camera.left + (clientX - box.left) / perArt;
    const y = camera.top + (clientY - box.top) / perArt;
    let marked = null;
    let distance = BADGE_REACH / perArt;
    for (const target of list) {
      if (!target.badge) continue;
      const d = Math.hypot(target.badge.x + 0.5 - x, target.badge.y + 0.5 - y);
      if (d <= distance) {
        distance = d;
        marked = target;
      }
    }
    const core = !!marked && distance <= Math.max(BADGE_CORE / perArt, BADGE_ART);
    return { x, y, perArt, marked, core };
  };

  return {
    refresh() { masks.clear(); },
    // The activity whose badge the tap is right on, or null.
    onBadge(clientX, clientY, area) {
      const { marked, core } = read(clientX, clientY, area);
      return core ? marked : null;
    },
    // clientX/Y come from a pointer event. Returns the target there, or null.
    at(clientX, clientY, area) {
      const { x, y, perArt, marked, core } = read(clientX, clientY, area);
      if (core) return marked;
      const reach = REACH / perArt;
      const hidden = (object) =>
        blockers.some((b) => b.depth > object.depth && opaque(b, x, y));
      // Away from its centre, a badge circle gives way to a place drawn right
      // under the finger, so it never takes taps from a neighbour.
      const direct = list.find(({ object, area: hitArea }) => (
        object ? (!hidden(object) && opaque(object, x, y)) : (hitArea && inArea(hitArea, x, y, 0))
      ));
      if (direct || marked) return direct || marked;
      return list.find(({ object, area: hitArea }) => {
        if (!object) return hitArea && inArea(hitArea, x, y, reach);
        if (hidden(object)) return false;
        for (let n = 0; n < 8; n++) {
          const a = n * Math.PI / 4;
          if (opaque(object, x + Math.cos(a) * reach, y + Math.sin(a) * reach)) return true;
        }
        return false;
      }) || null;
    },
  };
}
