// What Pip says and when.
// First-time player: Pip greets concisely -> name modal -> avatar wardrobe ->
// back in the village Pip highlights the 3 featured activities.
// Returning player: Pip says a short random welcome line encouraging the 2027
// snow globe or the 30s ice rink minigame.
// Passing `skipGreeting: true` (e.g. when entering via `?wish=<id>`) skips the
// opening greeting for that session.
// Tapping Pip opens the Village Guide shortcut modal directly.

const OUTFIT = {
  text: 'อยากเปลี่ยนชุด? กดปุ่มเสื้อผ้ามุมขวาล่างได้เลยนะ',
  homeButton: true,
};

export const FIRST_HELLO = { text: 'สวัสดี! ฉันชื่อ Pip ยินดีต้อนรับสู่หมู่บ้านหิมะ ✨' };
export const AFTER_DRESS = {
  text: 'ลอง 3 กิจกรรมเด็ด: 1) แขวนคำอวยพรส่งให้เพื่อน 2) เขย่าลูกแก้ว 2027 ลุ้นใบ Secret 5% 3) แข่งรับของขวัญลานสเก็ต 30 วิ!',
  mark: ['tree', 'fortune', 'rink'],
};

export const GREETING = [FIRST_HELLO, AFTER_DRESS, OUTFIT];

export const TIPS = [
  { text: 'แตะ ✦ ที่ต้นคริสต์มาสเพื่อแขวนคำอวยพรและส่งเป็นจดหมายให้เพื่อนได้เลย 💌', mark: ['tree'] },
  { text: 'แวะซุ้มตลาดคริสต์มาส เขย่าลูกแก้วทำนายปี 2027 ลุ้นใบ Secret 5%! 🔮', mark: ['fortune'] },
  { text: 'ลองแข่งรับของขวัญบนลานสเก็ต 30 วิ ทำสถิติติดอันดับหมู่บ้านนะ ⛸️', mark: ['rink'] },
  { text: 'แตะ ✦ ที่ตุ๊กตาหิมะเพื่อปั้นและตั้งชื่อตุ๊กตาหิมะของตัวเองนะ', mark: ['snowman'] },
  { text: 'แตะบอร์ดความทรงจำ ลองแปะรูปของฉันดูนะ', mark: ['board'] },
  OUTFIT,
];

const EVENT_LINES = {
  aurora: 'ว้าว! แสงเหนือมาแล้ว ลองถ่ายรูปเก็บไว้สิ!',
  meteor: 'ฝนดาวตก! รีบอธิษฐานแล้วเก็บภาพไว้นะ',
  santa: 'ดูบนฟ้าสิ! ซานตาคลอสกำลังบินผ่านหมู่บ้าน!',
  snowstorm: 'หิมะตกหนักเลย! บรรยากาศหน้าหนาวสุด ๆ',
};

const ACTIVITY_LINES = {
  tree: 'ต้นคริสต์มาสสวยขึ้นเยอะเลย! ลองส่งลิงก์คำอวยพรให้เพื่อนเปิดอ่านไหม?',
  snowman: 'ตุ๊กตาหิมะน่ารักมาก! อย่าลืมถ่ายรูปคู่เก็บไว้ล่ะ',
  fortune: 'ได้คำทำนายปี 2027 เด็ด ๆ ไหม? ลองแชร์การ์ดลงสตอรี่เลย!',
  rink: 'สเก็ตได้สุดยอดมาก! ลองทำลายสถิติอีกรอบไหม?',
};

const SHOW_FOR = 6;        // seconds a line stays on screen without a tap
const EVENT_SHOW_FOR = 4;  // shorter, non-intrusive comment for events
const START_AFTER = 0.8;   // a quiet moment before Pip says hello
const EVENT_COOLDOWN = 20; // minimum seconds between spontaneous event comments

function pickReturningLine(name) {
  const pool = [
    { text: `ยินดีต้อนรับกลับ ${name}! ลองไปเขย่าลูกแก้ว 2027 ลุ้นใบ Secret 5% หรือยัง?`, mark: ['fortune'] },
    { text: `กลับมาแล้ว ${name}! ลานสเก็ต 30 วิ รอให้ทำลายสถิติอยู่นะ ⛸️`, mark: ['rink'] },
    { text: `ยินดีต้อนรับกลับ ${name}! แวะแขวนคำอวยพรส่งเป็นจดหมายให้เพื่อนไหม? 💌`, mark: ['tree'] },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createGuide({
  returning = false,
  name = 'Little Star',
  onFirstHelloDone = null,
  deferred = false,
  skipGreeting = false,
} = {}) {
  const initialQueue = skipGreeting
    ? null
    : returning
      ? [pickReturningLine(name)]
      : [FIRST_HELLO];

  let started = !deferred;
  let queue = initialQueue;
  let isGreeting = !skipGreeting;
  let pendingOnboarding = !skipGreeting && !returning;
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

  function dismiss() {
    queue = null;
    isGreeting = false;
    pendingOnboarding = false;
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
    left = SHOW_FOR + 2;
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
    dismiss,
    start() { started = true; },
    showAfterDress,
    reactToEvent,
    reactToActivity,
    // Kept for bubble/keyboard compatibility.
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
