// What Pip says and when.
// First-time player: Pip greets ("สวัสดี! ฉันชื่อ Pip") -> name modal -> bedroom
// with wardrobe open -> back in the village Pip points out the ✦ spots.
// Returning player: Pip says one welcome-back line with their saved nickname.
// Tapping Pip afterwards always cycles through TIPS (including outfit advice).
// `mark` lists the activity badges that blink while a line is shown, and
// `homeButton` makes the corner house button blink too, because on small
// screens the house itself may be out of view.

const OUTFIT = {
  text: 'อยากเปลี่ยนชุด? แตะบ้าน แล้วกด ‘แต่งตัว’ นะ',
  mark: ['home'],
  homeButton: true,
};

export const FIRST_HELLO = { text: 'สวัสดี! ฉันชื่อ Pip' };
export const AFTER_DRESS = {
  text: 'ลองแตะจุดที่มี ✦ ดูนะ',
  mark: ['tree', 'snowman', 'board', 'home'],
};

export const GREETING = [FIRST_HELLO, AFTER_DRESS, OUTFIT];

export const TIPS = [
  { text: 'แตะ ✦ ที่ต้นไม้หรือตุ๊กตาหิมะ เพื่อดูใกล้ ๆ นะ', mark: ['tree', 'snowman'] },
  { text: 'แตะบอร์ดความทรงจำ ลองแปะรูปของฉันดูนะ', mark: ['board'] },
  OUTFIT,
];

const SHOW_FOR = 5;      // seconds a line stays on screen without a tap
const START_AFTER = 0.8; // a quiet moment before Pip says hello

export function createGuide({ returning = false, name = 'Little Star', onFirstHelloDone = null } = {}) {
  const initialQueue = returning
    ? [{ text: `ยินดีต้อนรับกลับมา ${name}!` }]
    : [FIRST_HELLO];

  let queue = initialQueue;
  let isGreeting = true;
  let pendingOnboarding = !returning;
  let at = 0;
  let wait = START_AFTER;
  let left = SHOW_FOR;
  let tip = 0;

  const waiting = () => queue !== null && wait > 0;
  const line = () => (queue === null || waiting() ? null : queue[at]);

  function finishQueue() {
    queue = null;
    isGreeting = false;
    if (pendingOnboarding) {
      pendingOnboarding = false;
      if (onFirstHelloDone) onFirstHelloDone();
    }
  }

  function next() {
    if (!line()) return;
    at += 1;
    left = SHOW_FOR;
    if (at >= queue.length) finishQueue();
  }

  function showAfterDress() {
    pendingOnboarding = false;
    queue = [AFTER_DRESS];
    isGreeting = true;
    at = 0;
    wait = 0.4;
    left = SHOW_FOR;
  }

  return {
    get line() { return line(); },
    // True while the greeting can still be skipped.
    get greeting() { return isGreeting && queue !== null && !waiting(); },
    next,
    skip: finishQueue,
    showAfterDress,
    // During a greeting a tap on Pip moves it on; afterwards it gives a tip.
    tapPip() {
      if (isGreeting && queue !== null) {
        if (waiting()) wait = 0;
        else next();
        return;
      }
      queue = [TIPS[tip]];
      isGreeting = false;
      tip = (tip + 1) % TIPS.length;
      at = 0;
      wait = 0;
      left = SHOW_FOR;
    },
    // `seen` is false while the bubble cannot be seen; the clock then waits.
    update(dt, seen) {
      if (waiting()) wait -= dt;
      else if (queue !== null && seen) {
        left -= dt;
        if (left <= 0) next();
      }
    },
  };
}
