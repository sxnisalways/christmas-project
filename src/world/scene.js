// Turns layout data into sprites and a depth-sorted object list.
import { CONFIG, ref } from '../config.js';
import { createRng } from '../art/painter.js';
import { PAL } from '../art/palette.js';
import { makeCottage, makeBakery, makeChurch, makeMarketHut, makeGiftStall } from '../art/buildings.js';
import { makePine, makeGiantTree, decorateGiantTree } from '../art/trees.js';
import { makeLamp, makeFencePiece, makeLightString, makePole, makeGift, makeSnowman, makeMemoryBoard,
  makeBench, makeBush } from '../art/props.js';
import { makeHomeSign } from '../art/home-sign.js';
import { makeCustomSnowman } from '../art/snowman.js';
import { makeGround } from '../art/ground.js';
import * as L from './layout.js';
import { bridgeGeometry, RAIL_SPANS } from './bridge.js';
import { createActors } from './actors.js';
import { createPlayer } from './player.js';
import { createPip } from './pip.js';
import { createKeepClear } from './clearings.js';
import { createWalkMap } from './walkmap.js';

function tint(canvas, amount) {
  const g = canvas.getContext('2d');
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(30,28,104,${amount})`;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.globalCompositeOperation = 'source-over';
}

export function buildScene({ treeConfig = null, snowmanParts = null } = {}) {
  const rng = createRng(CONFIG.seed);
  const objects = [];
  const lights = [];
  const bulbs = [];
  const chimneys = [];
  const pools = [];
  const shadows = [];
  let treeStar = null;

  // Put a sprite's anchor on a world point. `depth` is the sorting height.
  const place = (art, p, id, depth = p.y) => {
    const x = Math.round(p.x - art.ax);
    const y = Math.round(p.y - art.ay);
    // `bulbs` stays in sprite coordinates, for the close-up view.
    const entry = { id, image: art.image, x, y, depth, bulbs: art.bulbs };
    objects.push(entry);
    const shift = (e) => Object.assign({}, e, { x: e.x + x, y: e.y + y, depth, sourceId: id });
    art.lights.forEach((l) => lights.push(shift(l)));
    art.bulbs.forEach((b) => bulbs.push(shift(b)));
    art.smoke.forEach((c) => chimneys.push(shift(c)));
    if (art.star) treeStar = shift(art.star);
    return entry;
  };
  const pool = (p, r, strength, squash) => pools.push({ x: p.x, y: p.y, r, strength, squash });
  const shadow = (p, rx, ry) => shadows.push({ x: p.x, y: p.y, rx, ry });

  // Buildings
  const makers = { cottage: makeCottage, bakery: makeBakery, church: makeChurch, hut: makeMarketHut, stall: makeGiftStall };
  for (const b of L.BUILDINGS) {
    const p = ref(b.at[0], b.at[1]);
    const art = makers[b.type](rng, b.o);
    // Houses out in the dark take a little of the night colour.
    if (b.id.startsWith('far') || b.id.startsWith('west') || b.id.startsWith('east') || b.id.startsWith('south')) {
      tint(art.image, 0.22);
    }
    place(art, p, b.id);
    const wide = art.image.width * 0.42;
    shadow(p, wide, wide * 0.2);
    const warm = b.type === 'stall' || b.type === 'hut' || b.type === 'bakery';
    pool({ x: p.x, y: p.y + 6 }, warm ? 72 : wide + 16, warm ? 0.66 : 0.42);
  }

  // The player's house: a name sign on an existing cottage. Tapping either opens the bedroom.
  const home = L.BUILDINGS.find((b) => b.id === L.HOME.buildingId);
  const homeAt = ref(home.at[0], home.at[1]);
  place(makeHomeSign(), homeAt, 'home-sign', homeAt.y + 0.5);

  // The tree, its ring fence and the presents
  const centre = ref(L.TREE.at[0], L.TREE.at[1]);
  const treeArt = makeGiantTree(rng, treeConfig || {});
  const treeBase = treeArt.baseCanvas;
  const treeObj = place(treeArt, { x: centre.x, y: centre.y - 3 }, 'giant-tree', centre.y);
  shadow({ x: centre.x, y: centre.y - 4 }, 66, 18);
  pool({ x: centre.x, y: centre.y + 6 }, 205, 0.7, 0.5);
  pool({ x: centre.x, y: centre.y + 2 }, 92, 0.5, 0.4);
  lights.push({ x: centre.x, y: centre.y - 84, r: 140, kind: 'halo', depth: Infinity });

  const ringAt = (n, total) => {
    const a = n / total * Math.PI * 2;
    return ref(L.TREE.ring.x + Math.cos(a) * L.TREE.ring.rx, L.TREE.ring.y + Math.sin(a) * L.TREE.ring.ry);
  };
  const RING = 34;
  // `keep: false` draws the piece and throws it away, so that opening a gate does
  // not change the random details of everything built afterwards.
  const fence = (a, b, o, id, keep = true) => {
    const art = makeFencePiece(b.x - a.x, b.y - a.y, rng, o);
    if (keep) place(art, a, id, Math.max(a.y, (a.y + b.y) / 2));
  };
  for (let n = 0; n < RING; n++) {
    fence(ringAt(n, RING), ringAt(n + 1, RING), { height: 11, lantern: n % 6 === 2 }, 'ring-fence');
  }

  for (const [x, y, size, color, ribbon] of L.GIFTS) {
    place(makeGift(size, PAL[color], PAL[ribbon]), ref(x, y), 'gift');
  }

  // Ice rink: fence all round with lantern posts
  const rinkAt = (n, total) => {
    const a = n / total * Math.PI * 2;
    return ref(L.RINK.x + Math.cos(a) * (L.RINK.rx + 16), L.RINK.y + Math.sin(a) * (L.RINK.ry + 13));
  };
  for (let n = 0; n < 28; n++) fence(rinkAt(n, 28), rinkAt(n + 1, 28), { height: 15, lantern: n % 4 === 1 }, 'rink-fence');
  pool(ref(L.RINK.x, L.RINK.y - 40), 110, 0.28, 0.4);

  // Straight fences
  for (const run of L.FENCES) {
    const pts = run.points.map((p) => ref(p[0], p[1]));
    let post = 0;
    for (let n = 0; n + 1 < pts.length; n++) {
      const a = pts[n];
      const b = pts[n + 1];
      const parts = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 17));
      for (let k = 0; k < parts; k++, post++) {
        const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        const lantern = run.lanterns > 0 && post % run.lanterns === 1;
        const open = !!run.gate && run.gate.includes(post);
        fence(at(k / parts), at((k + 1) / parts), { lantern }, 'fence', !open);
        if (lantern && !open) pool(at(k / parts), 30, 0.5);
      }
    }
    fence(pts[pts.length - 1], { x: pts[pts.length - 1].x + 1, y: pts[pts.length - 1].y }, {}, 'fence');
  }

  // Bridge railings follow the arch; the deck itself is part of the ground.
  const bridge = bridgeGeometry();
  for (const [k, sortAt] of [[0, 0], [1, 1]]) {
    for (let n = 0; n < RAIL_SPANS; n++) {
      const a = bridge.point(n / RAIL_SPANS, k);
      const b = bridge.point((n + 1) / RAIL_SPANS, k);
      const lantern = n === 0 || n === 4;
      const art = makeFencePiece(b[0] - a[0], b[1] - a[1], rng, { height: 18, lantern });
      // The far rail sorts behind people on the deck; the near rail in front.
      const depth = Math.max(a[1], b[1]) + (sortAt ? 14 : -14);
      place(art, { x: a[0], y: a[1] }, 'bridge-rail', depth);
      if (lantern) pool({ x: a[0], y: a[1] }, 34, 0.55);
    }
    const end = bridge.point(1, k);
    // No lamp on the near post at the top: it would stand in the way off the bridge.
    place(makeFencePiece(1, 0, rng, { height: 18, lantern: !sortAt }), { x: end[0], y: end[1] }, 'bridge-rail', end[1]);
  }

  // Lamps, pines, bushes, benches
  for (const [x, y, tall] of L.LAMPS) {
    const p = ref(x, y);
    place(makeLamp(rng, tall), p, 'lamp');
    pool(p, 52, 0.66);
  }
  for (const [x, y, height, lit] of L.PINES) {
    const p = ref(x, y);
    const art = makePine(height, rng, { lit: !!lit });
    const away = Math.hypot((x - 760) / 900, (y - 540) / 520);
    if (!lit && away > 0.7) tint(art.image, Math.min(0.38, (away - 0.7) * 0.7));
    place(art, p, 'pine');
    shadow(p, height * 0.36, height * 0.12);
  }
  for (const [x, y, r] of L.BUSHES) place(makeBush(rng, r), ref(x, y), 'bush');
  for (const [x, y, length, slope, gift] of L.BENCHES) place(makeBench(rng, length, slope, gift), ref(x, y), 'bench');

  // Landmarks on the right
  const board = ref(L.BOARD.at[0], L.BOARD.at[1]);
  place(makeMemoryBoard(rng), board, 'memory-board');
  pool({ x: board.x - 6, y: board.y + 8 }, 80, 0.5);
  shadow(board, 66, 12);
  let snowmanObj = null;
  for (const m of L.SNOWMEN) {
    const p = ref(m.at[0], m.at[1]);
    // Keep the exact default footprint when building walkMap, then apply saved look.
    const defaultArt = makeSnowman(rng);
    snowmanObj = place(defaultArt, p, 'snowman');
    shadow(p, 28, 9);
    pool(p, 46, 0.3);
  }

  // Strings of lights on poles
  for (const run of L.LIGHT_RUNS) {
    const tops = run.points.map(([x, y, tall]) => {
      const p = ref(x, y);
      place(makePole(tall, rng), p, 'pole');
      pool(p, 34, 0.36);
      return { x: p.x, y: p.y - tall, ground: p.y };
    });
    for (let n = 0; n + 1 < tops.length; n++) {
      const a = tops[n];
      const b = tops[n + 1];
      place(makeLightString(b.x - a.x, b.y - a.y, run.sag, rng), a, 'light-string', Math.max(a.ground, b.ground));
    }
  }

  objects.sort((a, b) => a.depth - b.depth);
  const ground = makeGround(rng, pools, shadows, createKeepClear());
  const actors = createActors(L.PEOPLE);
  const player = createPlayer(L.PLAYER);
  const pip = createPip(L.PIP);

  const walkMap = createWalkMap({ objects, layout: L, start: player });

  function setTreeDecoration(config) {
    const next = decorateGiantTree(treeBase, config);
    treeObj.image = next.image;
    treeObj.bulbs = next.bulbs;
    // Replace only the tree's bulbs in scene.bulbs so twinkling matches the new lights.
    for (let i = bulbs.length - 1; i >= 0; i--) {
      if (bulbs[i].sourceId === 'giant-tree') bulbs.splice(i, 1);
    }
    for (const b of next.bulbs) {
      bulbs.push({ ...b, x: b.x + treeObj.x, y: b.y + treeObj.y, depth: treeObj.depth, sourceId: 'giant-tree' });
    }
    return treeObj;
  }

  function setSnowman(parts) {
    if (!snowmanObj) return null;
    const next = makeCustomSnowman(parts);
    snowmanObj.image = next.image;
    return snowmanObj;
  }

  if (snowmanParts) setSnowman(snowmanParts);

  return {
    ground, objects, lights, bulbs, chimneys, treeStar, treeBase, actors, player, pip, walkMap,
    setTreeDecoration, setSnowman,
  };
}
