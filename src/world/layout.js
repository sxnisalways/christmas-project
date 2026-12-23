// The village as data. Every [x, y] is a spot on the 1672 x 941 reference image
// (where the object touches the ground). Values outside 0..1672 / 0..941 are
// the surroundings seen when the screen is bigger or the camera moves.

export const TREE = {
  at: [722, 548],
  ring: { x: 722, y: 548, rx: 232, ry: 72 },   // low fence around the tree
};

export const PLAZA = [[292, 548], [372, 500], [488, 470], [585, 428], [690, 392], [790, 372],
  [905, 384], [985, 438], [1095, 468], [1235, 505], [1262, 600], [1205, 668], [1105, 735],
  [962, 792], [830, 838], [700, 822], [622, 742], [540, 668], [452, 645], [372, 640], [286, 590]];

// Lanes leading out of the plaza: [points, half width].
export const LANES = [
  [[[790, 390], [826, 352]], 46],                                    // church steps
  [[[420, 505], [500, 440], [560, 390], [565, 330], [505, 300]], 24], // to the back houses
  [[[955, 420], [985, 350], [960, 300]], 22],                         // toward the rink
  [[[300, 800], [190, 860], [60, 905], [-120, 990], [-340, 1050]], 30], // beyond the bridge
  [[[1010, 780], [1080, 850], [1062, 950], [1150, 1060], [1110, 1200], [1180, 1420]], 30],
];

export const STREAMS = [
  // [points, half width]
  [[[-640, 540], [-300, 585], [-40, 640], [140, 668], [285, 712], [405, 762], [470, 848], [600, 905],
    [790, 935], [935, 1010], [900, 1110], [760, 1190], [740, 1320], [840, 1500]], 62],
  [[[948, 395], [1050, 418], [1150, 432], [1245, 424], [1330, 398], [1455, 408], [1600, 380],
    [1850, 395], [2300, 330]], 25],
];

export const BRIDGE = { from: [282, 812], to: [538, 655], width: [50, 36], arch: 30 };

// Ground the player may also walk on besides the plaza: round the head of the
// bridge, and the bank at its far end. The deck itself comes from BRIDGE.
export const LANDINGS = [
  [[286, 590], [372, 540], [480, 570], [600, 640], [640, 700], [560, 700], [480, 690], [372, 650]],
  [[320, 780], [200, 820], [40, 880], [40, 960], [200, 920], [340, 830]],
];

export const RINK = { x: 1228, y: 296, rx: 208, ry: 82 };

// Frozen pond and open snow in the surroundings (mostly seen in portrait).
export const PONDS = [{ x: 1500, y: 1180, rx: 150, ry: 62 }];

// type: building generator, plus options.
export const BUILDINGS = [
  // distant houses behind the bakery
  { id: 'far-house-a', type: 'cottage', at: [522, 292], o: { w: 38, wall: 22, rise: 18, side: 20, tone: 'slate', porch: false } },
  { id: 'far-house-b', type: 'cottage', at: [628, 262], o: { w: 40, wall: 24, rise: 17, side: 34, tone: 'cream', porch: false, lights: false } },
  { id: 'far-house-c', type: 'cottage', at: [586, 345], o: { w: 44, wall: 26, rise: 20, side: 18, dir: -1, tone: 'cocoa' } },
  { id: 'far-house-d', type: 'cottage', at: [196, 330], o: { w: 40, wall: 24, rise: 20, side: 24, tone: 'cocoa', porch: false } },
  { id: 'church', type: 'church', at: [822, 364] },
  { id: 'bakery', type: 'bakery', at: [452, 452] },
  { id: 'market-hut', type: 'hut', at: [208, 558] },
  { id: 'rink-house', type: 'cottage', at: [1488, 396], o: { w: 48, wall: 28, rise: 24, side: 24, dir: -1, tone: 'timber' } },
  { id: 'rink-back-house', type: 'cottage', at: [1612, 300], o: { w: 44, wall: 24, rise: 22, side: 22, dir: -1, tone: 'rose', porch: false } },
  { id: 'board-house', type: 'cottage', at: [1592, 640], o: { w: 86, wall: 56, rise: 48, side: 46, dir: -1, tone: 'timber' } },
  { id: 'gift-stall', type: 'stall', at: [992, 778] },
  // surroundings
  { id: 'west-house', type: 'cottage', at: [-230, 420], o: { w: 58, wall: 32, rise: 28, side: 30, tone: 'rose' } },
  { id: 'west-lodge', type: 'cottage', at: [-150, 810], o: { w: 54, wall: 30, rise: 26, side: 34, tone: 'timber' } },
  { id: 'east-house', type: 'cottage', at: [1925, 600], o: { w: 56, wall: 32, rise: 28, side: 30, dir: -1, tone: 'cocoa' } },
  { id: 'south-house', type: 'cottage', at: [1330, 1110], o: { w: 60, wall: 34, rise: 30, side: 32, dir: -1, tone: 'rose' } },
  { id: 'south-cabin', type: 'cottage', at: [330, 1120], o: { w: 54, wall: 30, rise: 26, side: 28, tone: 'cocoa' } },
];

// The cottage that leads to the player's bedroom.
export const HOME = { buildingId: 'rink-house' };

export const BOARD = { at: [1384, 645] };
export const SNOWMEN = [{ at: [1192, 648], scale: 1 }];

// [x, y, height in art pixels, lit?]
export const PINES = [
  // around the bakery and hut
  [268, 462, 78, true], [62, 380, 72], [118, 352, 60], [20, 450, 84], [-62, 520, 70], [300, 332, 52],
  [352, 292, 46], [238, 288, 56], [612, 424, 34], [348, 470, 30],
  // behind the church and around the rink
  [672, 300, 66], [716, 262, 52], [962, 322, 74], [1018, 380, 70, true], [1040, 250, 66], [980, 236, 56],
  [1098, 205, 62], [1165, 190, 54], [1262, 188, 58], [1340, 196, 66], [1430, 222, 60], [1505, 262, 72],
  [1560, 360, 64], [1650, 440, 82], [1700, 330, 70], [1020, 455, 36], [1108, 484, 44, true],
  // right edge
  [1655, 700, 96], [1716, 560, 88], [1790, 650, 74],
  // foreground
  [792, 888, 112, true], [858, 912, 64], [26, 900, 90], [102, 958, 78], [214, 905, 56],
  [1222, 946, 104], [1340, 905, 62], [1478, 860, 74], [1590, 940, 110], [1680, 842, 90],
  [1420, 975, 80], [720, 1005, 70], [1130, 975, 58], [490, 990, 66], [578, 1030, 82],
];

// [x, y, pole height]
export const LAMPS = [[566, 462, 58], [330, 600, 66], [78, 560, 56], [1132, 622, 60],
  [1156, 838, 70], [700, 395, 40], [946, 440, 40], [1252, 722, 42], [905, 880, 40]];

// Fences follow these polylines. `lanterns` puts a lamp on every n-th post.
// `gate` leaves a way through: the run's pieces in `gate` (counted from 0) are
// left out, together with their lamps.
export const FENCES = [
  { points: [[68, 578], [168, 606], [296, 652]], lanterns: 3 },
  { points: [[560, 662], [598, 704], [640, 752], [694, 834], [800, 862]], lanterns: 4, gate: [0, 1, 2] },   // way off the upper end of the bridge
  { points: [[890, 812], [958, 846], [1030, 858]], lanterns: 0 },
  { points: [[1118, 806], [1196, 766], [1290, 738], [1390, 724], [1468, 694]], lanterns: 3 },
  { points: [[1262, 760], [1330, 794], [1440, 806], [1540, 790]], lanterns: 4 },
  { points: [[596, 392], [668, 372], [722, 356]], lanterns: 0 },
  { points: [[905, 366], [962, 392], [1000, 420]], lanterns: 0 },
];

// Tall poles; strings of lights hang between consecutive entries of a run.
export const LIGHT_RUNS = [
  { sag: 12, points: [[566, 462, 54], [632, 420, 70], [706, 380, 56]] },
  { sag: 14, points: [[792, 398, 66], [886, 372, 62]] },
  { sag: 9, points: [[886, 372, 62], [962, 408, 50], [1028, 330, 46]] },
  { sag: 12, points: [[1030, 322, 52], [1100, 232, 52], [1226, 208, 56], [1358, 236, 52], [1432, 322, 52]] },
];

// [x, y, size, colour name, ribbon name]
export const GIFTS = [
  [604, 566, 17, 'blue', 'gold'], [634, 584, 22, 'red', 'warmHi'], [670, 574, 15, 'green', 'redHi'],
  [700, 598, 18, 'purple', 'gold'], [742, 594, 14, 'gold', 'red'], [780, 596, 24, 'red', 'gold'],
  [822, 580, 18, 'blue', 'warmHi'], [856, 568, 15, 'pink', 'white'], [580, 548, 13, 'red', 'gold'],
  [866, 544, 20, 'green', 'gold'], [752, 572, 13, 'blue', 'pink'],
  [240, 584, 16, 'green', 'redHi'], [272, 596, 20, 'red', 'gold'], [216, 596, 13, 'blue', 'warmHi'],
  [884, 774, 18, 'pink', 'white'], [922, 794, 19, 'blue', 'gold'],
];

// [x, y, length, slope, gift on seat]
export const BENCHES = [[602, 622, 30, 0.3, true], [912, 440, 44, 0.3, true], [1372, 668, 80, 0.2, false],
  [1052, 812, 24, 0.2, true], [1300, 226, 40, 0, false]];

// [x, y, radius]
export const BUSHES = [[330, 466, 9], [598, 458, 8], [892, 368, 9], [752, 366, 8], [64, 590, 10],
  [1258, 690, 10], [1500, 662, 11], [958, 372, 8], [356, 628, 8], [1180, 780, 9], [706, 852, 10],
  [1062, 480, 8], [244, 420, 9], [1448, 420, 9]];

// Villagers. mode: 'idle' | 'stroll' (walks between two spots) | 'skate' (glides in a loop).
// The player character (see player.js). Not part of PEOPLE.
export const PLAYER = {
  at: [780, 648],
  look: { hair: '#6b3a2e', coat: '#2fa6b8', legs: '#3a3560', style: 'short', hat: 'santa', happy: true,
    scarf: '#ffd35a', acc: null, outfit: null },
};

// Pip the guide (see pip.js). Not part of PEOPLE.
export const PIP = { at: [672, 630] };

export const PEOPLE = [
  { at: [498, 622], look: { hair: '#7a4a38', coat: '#e87a96', style: 'twin' } },
  { at: [908, 468], to: [980, 500], mode: 'stroll', look: { hair: '#e2bd7a', coat: '#fbeee6', style: 'long', hat: true, scarf: '#d23f4c' } },
  { at: [602, 490], to: [520, 534], mode: 'stroll', look: { hair: '#5a2f2a', coat: '#3f8f6a', style: 'short', scarf: '#ffd35a' } },
  { at: [428, 608], look: { hair: '#8a5a44', coat: '#8f9ad0', hat: true, back: true, scarf: '#d23f4c' } },
  { at: [1158, 300], mode: 'skate', orbit: [66, 24, 0.0], look: { hair: '#5a468a', coat: '#c9c2f0', style: 'long' } },
  { at: [1236, 332], mode: 'skate', orbit: [82, 28, 2.1], look: { hair: '#8a4a34', coat: '#c63d4f', hat: true } },
];
