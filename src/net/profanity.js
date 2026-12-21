// Thai & English profanity + spam-link filter for public user text.
// Carefully avoids false positives on normal words such as "หีบ", "class", "pass".

export const UNSAFE_TEXT_NOTICE = 'กรุณาใช้คำสุภาพและไม่ใส่ลิงก์นะครับ';

const INVISIBLE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const SEP_RE = /[\s._\-*~|/\\]+/g;

function normalizeBase(raw) {
  if (typeof raw !== 'string') return '';
  let text = raw.replace(INVISIBLE_RE, '');
  if (typeof text.normalize === 'function') text = text.normalize('NFKC');
  return text;
}

function collapseRepeats(str) {
  return str.replace(/(.)\1+/gu, '$1');
}

// Spam / URL / gambling promo patterns (case-insensitive).
const SPAM_PATTERNS = [
  /https?:\/\/[^\s]+/gi,
  /\bwww\.[^\s]+/gi,
  /\bline\.me(?:\/[^\s]*)?/gi,
  /\b[a-z0-9-]{2,}\.(?:com|net|org|co|io|me|th|xyz|bet|vip|cc|tv|gg|ly|to|app|shop|online|site)\b(?:\/[^\s]*)?/gi,
  /(?:^|[\s(])@line\b/gi,
  /\bid\s*line\b/gi,
  /แอดไลน์/gi,
  /เว็บพนัน|บาคาร่า|สล็อต|แทงบอล|หวยออนไลน์|คาสิโน|เครดิตฟรี|แตกง่าย|ufabet|pgslot|sbobet/gi,
];

// Explicit Thai profanity roots (safe for substring matching).
const THAI_PROFANE_ROOTS = [
  'เหี้ย', 'เชี่ย', 'สัส', 'สัด', 'ควย', 'เย็ด', 'เยด', 'กะหรี่',
  'แม่ง', 'มึง', 'อีดอก', 'ไอ้สัตว์', 'ไอ้ควาย', 'ระยำ', 'จัญไร',
  'ตอแหล', 'สถุน', 'ส้นตีน', 'พ่อง', 'แม่มึง', 'พ่อมึง', 'เงี่ยน', 'หำ',
];

// Short / ambiguous Thai roots matched strictly on boundaries or vulgar compounds
// so innocent words like "หีบ" or "หีบของขวัญ" are never blocked.
const THAI_STRICT_PATTERNS = [
  /(?:^|[\s.,!?])หี(?=$|[\s.,!?])/gi,
  /(?:เลีย|ดูด|อม|แหก)หี|หี(?:แตก|ใหญ่|ดำ|บาน)/gi,
  /(?:^|[\s.,!?])กู(?=$|[\s.,!?])/gi,
];

// Separator-stripped Thai core roots (catches "ค.ว.ย", "เ.หี้.ย", "ค ว ย").
const THAI_OBFUSCATED_CORES = [
  'ควย', 'เหี้ย', 'เชี่ย', 'เย็ด', 'กะหรี่', 'ส้นตีน',
  'จัญไร', 'ระยำ', 'ตอแหล', 'เงี่ยน', 'พ่อง', 'สัส', 'สัด',
];

// English profanity matched strictly with word boundaries (so "class", "pass" stay clean).
const EN_STRICT_PATTERNS = [
  /\bf+[\s._\-*]*u+[\s._\-*]*c+[\s._\-*]*k+\w*/gi,
  /\bs+[\s._\-*]*h+[\s._\-*]*i+[\s._\-*]*t+\w*/gi,
  /\bb+[\s._\-*]*i+[\s._\-*]*t+[\s._\-*]*c+[\s._\-*]*h+\w*/gi,
  /\ba+[\s._\-*]*s+[\s._\-*]*s+[\s._\-*]*h+[\s._\-*]*o+[\s._\-*]*l+[\s._\-*]*e+\w*/gi,
  /\bd+[\s._\-*]*i+[\s._\-*]*c+[\s._\-*]*k+\b/gi,
  /\bp+[\s._\-*]*u+[\s._\-*]*s+[\s._\-*]*s+[\s._\-*]*y+\b/gi,
  /\bc+[\s._\-*]*u+[\s._\-*]*n+[\s._\-*]*t+\w*/gi,
  /\bw+[\s._\-*]*h+[\s._\-*]*o+[\s._\-*]*r+[\s._\-*]*e+\w*/gi,
  /\bs+[\s._\-*]*l+[\s._\-*]*u+[\s._\-*]*t+\w*/gi,
  /\bn+[\s._\-*]*i+[\s._\-*]*g+[\s._\-*]*g+[\s._\-*]*[ae]+r*\b/gi,
  /\bm+o+t+h+e+r+f+u+c+k+\w*/gi,
  /\bf+a+g+g+o+t+\w*/gi,
  /\bp+o+r+n+\w*/gi,
];

function buildStretchedThaiRegex(word) {
  const chars = Array.from(word);
  const pattern = chars.map((ch) => {
    const escaped = ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return `${escaped}+`;
  }).join('[\\s._\\-*~|/\\\\]*');
  return new RegExp(pattern, 'gi');
}

const THAI_OBFUSCATED_REGEXES = THAI_OBFUSCATED_CORES.map(buildStretchedThaiRegex);
const THAI_ROOT_REGEXES = THAI_PROFANE_ROOTS.map(buildStretchedThaiRegex);

function hasMatch(regex, text) {
  regex.lastIndex = 0;
  return regex.test(text);
}

/**
 * Checks whether user text is safe for public display.
 * Returns { ok: true, reason: null } or { ok: false, reason: 'spam' | 'profanity' }.
 */
export function checkTextSafety(text) {
  const raw = normalizeBase(text);
  if (!raw.trim()) return { ok: true, reason: null };

  const lower = raw.toLowerCase();
  for (const re of SPAM_PATTERNS) {
    if (hasMatch(re, lower)) return { ok: false, reason: 'spam' };
  }

  for (const re of THAI_STRICT_PATTERNS) {
    if (hasMatch(re, lower)) return { ok: false, reason: 'profanity' };
  }

  for (const re of THAI_ROOT_REGEXES) {
    if (hasMatch(re, lower)) return { ok: false, reason: 'profanity' };
  }

  const compact = collapseRepeats(lower.replace(SEP_RE, ''));
  for (const core of THAI_OBFUSCATED_CORES) {
    if (compact.includes(collapseRepeats(core))) return { ok: false, reason: 'profanity' };
  }

  for (const re of EN_STRICT_PATTERNS) {
    if (hasMatch(re, lower)) return { ok: false, reason: 'profanity' };
  }

  return { ok: true, reason: null };
}

/**
 * Replaces matched spam links and profanity (Thai & English) with "***".
 */
export function censorText(text) {
  const raw = normalizeBase(text);
  if (!raw) return '';
  let out = raw;

  for (const re of SPAM_PATTERNS) {
    re.lastIndex = 0;
    out = out.replace(re, (m) => (/^[\s(]/.test(m) ? `${m[0]}***` : '***'));
  }
  for (const re of THAI_STRICT_PATTERNS) {
    re.lastIndex = 0;
    out = out.replace(re, (m) => (/^[\s.,!?]/.test(m) ? `${m[0]}***` : '***'));
  }
  for (const re of THAI_ROOT_REGEXES) {
    re.lastIndex = 0;
    out = out.replace(re, '***');
  }
  for (const re of THAI_OBFUSCATED_REGEXES) {
    re.lastIndex = 0;
    out = out.replace(re, '***');
  }
  for (const re of EN_STRICT_PATTERNS) {
    re.lastIndex = 0;
    out = out.replace(re, '***');
  }
  return out;
}
