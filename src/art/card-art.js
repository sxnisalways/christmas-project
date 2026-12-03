// Pixel art for the character card: small icons, the night backdrop behind the
// portrait, and the Memory Moment picture, which is put together from the real
// village sprites with the user's character in front of the tree. It is an
// illustration, not a photo taken by anyone.
import { createSurface, createRng } from './painter.js';
import { PAL } from './palette.js';

const O = PAL.outline;

const ICONS = {
  crown: [['o....o....o', 'oo..ogo..oo', 'ogooogooogo', 'oggoggggggo', 'oggggrggggo', 'ogggggggggo', 'oGGGGGGGGGo', 'ooooooooooo'],
    { o: O, g: PAL.gold, G: PAL.goldDark, r: PAL.red }],
  holly: [['.....oo.......', '...ooGGo..oo..', '..oGGhGGooGGo.', '.oGhGGGGGGhGGo', '..ooGGoooGGGo.', '....oorrorroo.', '.....orwrrwro.', '.....orrorrro.', '......oorroo..', '.......orwro..', '.......orrro..', '........ooo...'],
    { o: O, G: PAL.leaf, h: PAL.leafHi, r: PAL.red, w: PAL.snowHi }],
  heart: [['.oo.oo.', 'orrorro', 'orwrrro', 'orrrrro', '.orrro.', '..oro..', '...o...'],
    { o: PAL.redDark, r: PAL.pink, w: PAL.white }],
  spark: [['..y..', '..y..', 'yywyy', '..y..', '..y..'], { y: PAL.gold, w: PAL.white }],
  people: [['..oo...oo..', '.oooo.oooo.', '.oooo.oooo.', '..oo...oo..', '.oooo.oooo.', 'ooooooooooo', 'ooooo.ooooo'],
    { o: '#5a468a' }],
  calendar: [['..o...o..', 'ooooooooo', 'ooooooooo', 'o.......o', 'o.oo.oo.o', 'o.......o', 'o.oo.oo.o', 'o.......o', 'ooooooooo'],
    { o: '#5a468a' }],
  camera: [['...oooo....', 'ooooooooooo', 'oooo...oooo', 'ooo.ooo.ooo', 'ooo.ooo.ooo', 'oooo...oooo', 'ooooooooooo'],
    { o: '#5a468a' }],
  pine: [['...y...', '...g...', '..ghg..', '.ggggg.', '..ggg..', '.ghggg.', 'ggggggg', '...b...'],
    { y: PAL.gold, g: PAL.leaf, h: PAL.leafHi, b: PAL.woodDark }],
  close: [['ww...ww', 'www.www', '.wwwww.', '..www..', '.wwwww.', 'www.www', 'ww...ww'], { w: '#fff8e6' }],
  pencil: [['......oo.', '.....oogo', '....oogoo', '...oogoo.', '..oogoo..', '.oogoo...', '.ogoo....', '.ooo.....', '.o.......'],
    { o: '#5a468a', g: PAL.gold }],
  cameraBtn: [['....ooooo....', '...oWWWWWo...', '.ooWWWWWWWoo.', 'oWWWWWooWWWWo', 'oWWWWoGGooWWo', 'oWWWWoGGGoWWo', 'oWWWWWoooWWWo', 'oWWWWWWWWWWWo', '.ooooooooooo.'],
    { o: O, W: '#ffe7ae', G: '#5b6fb5' }],
  shutterCam: [['....ooooo....', '...oWWWWWo...', '.ooWWWWWWWoo.', 'oWWWWWooWWWWo', 'oWWWWoRRooWWo', 'oWWWWoRRRoWWo', 'oWWWWWoooWWWo', 'oWWWWWWWWWWWo', '.ooooooooooo.'],
    { o: '#241639', W: '#fff8e6', R: '#d23f4c' }],
};

// Fills `canvas` with the icon, shown `scale` CSS px per art pixel.
export function paintIcon(canvas, name, scale) {
  const [rows, colors] = ICONS[name];
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const g = canvas.getContext('2d');
  rows.forEach((row, y) => Array.from(row).forEach((key, x) => {
    if (!colors[key]) return;
    g.fillStyle = colors[key];
    g.fillRect(x, y, 1, 1);
  }));
  canvas.style.width = `${canvas.width * scale}px`;
  canvas.style.height = `${canvas.height * scale}px`;
}

// Stars and a mound of snow, drawn to the shape of the portrait frame.
export function paintPortraitBackdrop(canvas, w, h) {
  const s = createSurface(w, h);
  const rng = createRng(w * h);
  for (let n = 0; n < 26; n++) {
    s.px(Math.floor(rng() * w), Math.floor(rng() * h * 0.75), n % 4 ? PAL.mtFarSnow : PAL.white);
  }
  s.ellipse(Math.round(w / 2), h - 4, Math.round(w * 0.42), 8, PAL.snowShade);
  s.ellipse(Math.round(w / 2), h - 5, Math.round(w * 0.38), 6, PAL.snow);
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(s.canvas, 0, 0);
}

// The part of the world in the picture, and where the character stands in it (art px).
export const PHOTO = { x: 566, y: 550, w: 172, h: 150, stand: { x: 716, y: 690 } };

export function paintMemoryPhoto(canvas, scene, characterCanvas = null) {
  const { x, y, w, h, stand } = PHOTO;
  const { size } = scene.actors;
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(scene.ground, -x, -y);
  // Things standing nearer than the character are left out: only their tips
  // would poke into the picture.
  const behind = scene.objects.filter((o) => o.depth <= stand.y + 4);
  const draw = (o) => g.drawImage(o.image, o.x - x, o.y - y);
  behind.filter((o) => o.depth <= stand.y).forEach(draw);
  g.drawImage(characterCanvas || scene.player.frames.stand, stand.x - size.ax - x, stand.y - size.ay - y);
  behind.filter((o) => o.depth > stand.y).forEach(draw);
  for (const b of scene.bulbs) {
    g.fillStyle = b.color;
    g.fillRect(b.x - x, b.y - y, b.size, b.size);
  }
}
