// Pip's speech bubble. It is HTML (so Thai text stays sharp) and follows Pip on
// screen. It never takes pointer events itself: drags, pinches and the wheel go
// straight through to the village, and main.js asks `hit` whether a tap landed
// on it. The buttons stay real buttons for keyboard and screen reader users.

const GAP = 12;     // space between Pip and the bubble, CSS px
const EDGE = 8;     // space kept free at the screen edges
const TAIL = 14;    // the tail stays this far from the bubble corners

const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
  * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
const inside = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

// Chooses a spot near `anchor`. `keepOff` rectangles must stay uncovered;
// `prefer` rectangles stay uncovered when there is room. Returns null if every
// spot would cover something in `keepOff`.
export function placeBubble({ width, height, anchor, bounds, keepOff, prefer, last }) {
  const cx = (anchor.left + anchor.right) / 2;
  const cy = (anchor.top + anchor.bottom) / 2;
  const above = anchor.top - GAP - height;
  const below = anchor.bottom + GAP;
  const middle = cx - width / 2;
  const toLeft = anchor.left - GAP - width;
  const toRight = anchor.right + GAP;
  const spots = [
    [middle, above], [cx - width + 28, above], [cx - 28, above],
    [toLeft, cy - height / 2], [toRight, cy - height / 2],
    [middle, below], [cx - width + 28, below], [cx - 28, below],
    [toLeft, above], [toRight, above],
    [middle, above - 56], [middle, below + 56], [middle, above - 112], [middle, below + 112],
  ];
  let best = null;
  spots.forEach(([x, y], index) => {
    const left = clamp(x, bounds.left, bounds.right - width);
    const top = clamp(y, bounds.top, bounds.bottom - height);
    const box = { left, top, right: left + width, bottom: top + height };
    if ([anchor, ...keepOff].some((r) => overlap(box, r) > 0)) return;
    const covered = prefer.reduce((sum, r) => sum + overlap(box, r), 0);
    // Staying put beats an equally good new spot, so the bubble does not jump.
    const score = covered * 100 + (index === last ? -1 : index);
    if (!best || score < best.score) best = { ...box, index, score };
  });
  return best;
}

export function createPipBubble(root, { homeButton, controls, guide }) {
  const text = root.querySelector('.pip-text');
  const nextButton = root.querySelector('.pip-next');
  const skipButton = root.querySelector('.pip-skip');
  const tail = root.querySelector('.pip-tail');
  const safe = root.nextElementSibling;   // measures the safe area of the screen
  let shown = null;   // the line now in the DOM
  let last = -1;

  nextButton.addEventListener('click', () => guide.next());
  skipButton.addEventListener('click', () => guide.skip());

  const hide = () => {
    root.style.visibility = 'hidden';
    last = -1;
  };
  hide();

  return {
    // Rectangles are in CSS px. Returns true while the line can be read.
    sync({ line, covered, anchor, keepOff, prefer }) {
      homeButton.classList.toggle('pip-points', !!(line && line.homeButton) && !covered);
      if (!line) {
        root.hidden = true;
        shown = null;
        hide();
        return false;
      }
      root.hidden = false;
      if (shown !== line) {
        shown = line;
        text.textContent = line.text;
        last = -1;
      }
      skipButton.hidden = !guide.greeting;
      const screen = safe.getBoundingClientRect();
      const onScreen = anchor.right > 0 && anchor.left < window.innerWidth
        && anchor.bottom > 0 && anchor.top < window.innerHeight;
      if (covered || !onScreen) {
        hide();
        return false;
      }
      const spot = placeBubble({
        width: root.offsetWidth,
        height: root.offsetHeight,
        anchor,
        bounds: {
          left: screen.left + EDGE, top: screen.top + EDGE,
          right: screen.right - EDGE, bottom: screen.bottom - EDGE,
        },
        keepOff: [...keepOff, controls.getBoundingClientRect()],
        prefer,
        last,
      });
      if (!spot) {
        hide();
        return false;
      }
      last = spot.index;
      root.style.visibility = 'visible';
      root.style.transform = `translate(${Math.round(spot.left)}px, ${Math.round(spot.top)}px)`;
      const cx = (anchor.left + anchor.right) / 2;
      const cy = (anchor.top + anchor.bottom) / 2;
      let side = 'left';
      if (spot.bottom <= anchor.top) side = 'bottom';
      else if (spot.top >= anchor.bottom) side = 'top';
      else if (spot.right <= anchor.left) side = 'right';
      const along = side === 'top' || side === 'bottom'
        ? clamp(cx - spot.left, TAIL, spot.right - spot.left - TAIL)
        : clamp(cy - spot.top, TAIL, spot.bottom - spot.top - TAIL);
      tail.dataset.side = side;
      tail.style.cssText = side === 'top' || side === 'bottom' ? `left:${along}px` : `top:${along}px`;
      return true;
    },
    // What a tap at this screen point means: 'skip', 'next' or null.
    hit(x, y) {
      if (root.hidden || root.style.visibility === 'hidden') return null;
      if (!skipButton.hidden) {
        // The skip button takes taps 4px beyond its edges: 44px high in all.
        const r = skipButton.getBoundingClientRect();
        const reach = { left: r.left - 4, top: r.top - 4, right: r.right + 4, bottom: r.bottom + 4 };
        if (inside(reach, x, y)) return 'skip';
      }
      return inside(root.getBoundingClientRect(), x, y) ? 'next' : null;
    },
  };
}
