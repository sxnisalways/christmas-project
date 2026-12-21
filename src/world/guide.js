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
  text: 'ยินดีต้อนรับ! ไปแขวนคำอวยพรแรกบนต้นไม้กัน ✨',
  mark: ['tree'],
};

export const GREETING = [FIRST_HELLO, AFTER_DRESS, OUTFIT];

export const TIPS = [
  { text: 'แตะ ✦ ที่ต้นคริสต์มาสเพื่อตกแต่งไฟและของประดับได้เลยนะ', mark: ['tree'] },
  { text: 'แตะ ✦ ที่ตุ๊กตาหิมะเพื่อปั้นและตั้งชื่อตุ๊กตาหิมะของตัวเองนะ', mark: ['snowman'] },
  { text: 'แตะบอร์ดความทรงจำ ลองแปะรูปของฉันดูนะ', mark: ['board'] },
  { text: 'กดปุ่มกล้องมุมขวา เก็บภาพตอนมีเหตุการณ์พิเศษได้นะ' },
  OUTFIT,
];

const EVENT_LINES = {
  aurora: 'ว้าว! แสงเหนือมาแล้ว ลองถ่ายรูปเก็บไว้สิ!',
  meteor: 'ฝนดาวตก! รีบอธิษฐานแล้วเก็บภาพไว้นะ',
  santa: 'ดูบนฟ้าสิ! ซานตาคลอสกำลังบินผ่านหมู่บ้าน!',
  snowstorm: 'หิมะตกหนักเลย! บรรยากาศหน้าหนาวสุด ๆ',
};

const ACTIVITY_LINES = {
  tree: 'ต้นคริสต์มาสสวยขึ้นเยอะเลย! ลองถ่ายรูปเก็บไว้ไหม?',
  snowman: 'ตุ๊กตาหิมะน่ารักมาก! อย่าลืมถ่ายรูปคู่เก็บไว้ล่ะ',
};

const SHOW_FOR = 5;        // seconds a line stays on screen without a tap
const EVENT_SHOW_FOR = 4;  // shorter, non-intrusive comment for events
const START_AFTER = 0.8;   // a quiet moment before Pip says hello
const EVENT_COOLDOWN = 20; // minimum seconds between spontaneous event comments

export function createGuide({ returning = false, name = 'Little Star', onFirstHelloDone = null, deferred = false } = {}) {
  const initialQueue = returning
    ? [{ text: `ยินดีต้อนรับกลับมา ${name}!` }]
    : [FIRST_HELLO];

  let started = !deferred;
  let queue = initialQueue;
  let isGreeting = true;
  let pendingOnboarding = !returning;
  let at = 0;
  let wait = START_AFTER;
  let left = SHOW_FOR;
  let tip = 0;
  let eventCooldown = 0;

  const waiting = () => queue !== null && wait > 0;
  const line = () => (!started || queue === null || waiting() ? null : queue[at]);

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

  function sayOnce(text, duration = EVENT_SHOW_FOR) {
    if (isGreeting || pendingOnboarding || queue !== null) return false;
    queue = [{ text }];
    isGreeting = false;
    at = 0;
    wait = 0;
    left = duration;
    return true;
  }

  function reactToEvent(eventId) {
    const text = EVENT_LINES[eventId];
    if (!text || eventCooldown > 0) return false;
    if (!sayOnce(text, EVENT_SHOW_FOR)) return false;
    eventCooldown = EVENT_COOLDOWN;
    return true;
  }

  function reactToActivity(kind) {
    const text = ACTIVITY_LINES[kind];
    if (!text) return false;
    return sayOnce(text, EVENT_SHOW_FOR);
  }

  return {
    get line() { return line(); },
    // True while the greeting can still be skipped.
    get greeting() { return isGreeting && queue !== null && !waiting(); },
    next,
    skip: finishQueue,
    start() { started = true; },
    showAfterDress,
    reactToEvent,
    reactToActivity,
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
      if (!started) return;
      if (eventCooldown > 0) eventCooldown = Math.max(0, eventCooldown - dt);
      if (waiting()) wait -= dt;
      else if (queue !== null && seen) {
        left -= dt;
        if (left <= 0) next();
      }
    },
  };
}
