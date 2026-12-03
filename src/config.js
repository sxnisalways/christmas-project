// Central tuning values. All sizes are in art pixels unless noted.
//
// The village is composed from the art-direction reference (1672 x 941).
// Layout positions are written in REFERENCE pixels and converted here, so a
// spot picked on the reference image can be typed straight into layout.js.
const CORE = { x: 282, y: 360, w: 836, h: 470 };   // reference image at half size

export const ref = (x, y) => ({ x: CORE.x + x / 2, y: CORE.y + y / 2 });

export const CONFIG = {
  core: CORE,
  world: { w: 1400, h: 1220 },       // pre-rendered world (about 7 MB of canvas)
  horizon: CORE.y + 108,             // the sky canvas stops just below this
  focus: ref(804, 500),              // where the camera looks
  // Default zoom: largest whole-number scale that keeps about this much visible.
  // `slack` lets a screen that is only slightly too small use the larger scale.
  frame: { w: 730, h: 470, slack: 0.12 },
  // Tall phone screens would otherwise get a tiny village; crop the sides instead.
  narrow: { aspect: 0.6, minScale: 2 },
  extraAbove: 0.3,                   // share of spare height shown above the core
  zoom: { out: 1, in: 3 },           // whole-number steps from the default scale
  maxSkyAbove: 420,                  // limits zoom-out on very tall screens
  fps: 30,
  largeViewPixels: 2500000,          // bigger views animate effects at half rate
  snow: { areaPerFlake: 1500, max: 380, min: 90 },
  seed: 1225,
};
