// Safari-safe Canvas text helpers (avoids iOS/iPad Safari `textAlign = 'center'`
// horizontal drift bug on Thai text and emoji runs).

const thaiSegmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('th', { granularity: 'word' })
  : null;

/**
 * Draws single-line text horizontally centered at `centerX` using
 * `ctx.textAlign = 'left'` and measured text width so iOS/iPad Safari
 * never shifts Thai or emoji text to the right.
 */
export function fillCenteredText(ctx, text, centerX, y, maxWidth) {
  const str = String(text ?? '');
  if (!str) return 0;
  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  const measured = ctx.measureText(str).width;
  const hasMax = typeof maxWidth === 'number' && Number.isFinite(maxWidth) && maxWidth > 0;
  const drawW = hasMax && measured > maxWidth ? maxWidth : measured;
  const x = Math.round(centerX - drawW / 2);
  if (hasMax && measured > maxWidth) {
    ctx.fillText(str, x, y, maxWidth);
  } else {
    ctx.fillText(str, x, y);
  }
  return drawW;
}

/**
 * Wraps Thai (and mixed English/emoji) text into lines fitting within `maxWidth`.
 * Uses `Intl.Segmenter('th', { granularity: 'word' })` when available, with a
 * character-by-character fallback using `ctx.measureText`.
 */
export function wrapThaiText(ctx, text, maxWidth, maxLines = Infinity) {
  const clean = String(text ?? '').replace(/\r\n?/g, '\n').trim();
  if (!clean) return [];
  const limit = Number.isFinite(maxWidth) && maxWidth > 0 ? maxWidth : Infinity;
  const cap = Number.isFinite(maxLines) && maxLines > 0 ? maxLines : Infinity;
  const lines = [];

  const pushCharWrap = (token) => {
    let chunk = '';
    for (const ch of Array.from(token)) {
      const test = chunk + ch;
      if (ctx.measureText(test).width > limit && chunk) {
        lines.push(chunk.trimEnd());
        chunk = ch;
        if (lines.length >= cap) return '';
      } else {
        chunk = test;
      }
    }
    return chunk;
  };

  for (const para of clean.split('\n')) {
    if (lines.length >= cap) break;
    const part = para.trim();
    if (!part) continue;
    const tokens = thaiSegmenter
      ? Array.from(thaiSegmenter.segment(part), (s) => s.segment)
      : part.split(/(\s+)/);
    let line = '';
    for (const tok of tokens) {
      if (!tok) continue;
      const isSpace = /^\s+$/.test(tok);
      if (isSpace && !line) continue;
      const test = line + tok;
      if (ctx.measureText(test.trimEnd()).width <= limit) {
        line = test;
        continue;
      }
      if (isSpace) {
        if (line.trimEnd()) lines.push(line.trimEnd());
        line = '';
        if (lines.length >= cap) break;
        continue;
      }
      if (line.trimEnd()) {
        lines.push(line.trimEnd());
        line = '';
        if (lines.length >= cap) break;
      }
      if (ctx.measureText(tok).width > limit) {
        line = pushCharWrap(tok);
        if (lines.length >= cap) break;
      } else {
        line = tok;
      }
    }
    if (line.trimEnd() && lines.length < cap) {
      lines.push(line.trimEnd());
    }
  }
  return lines.slice(0, cap);
}
