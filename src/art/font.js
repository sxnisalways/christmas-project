// Tiny bitmap font for shop signs. Only the letters the signs need.
const GLYPHS = {
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  d: ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  k: ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  m: ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  r: ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  y: ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
};
const ADVANCE = { ' ': 4 };

export function textWidth(text, scale = 1) {
  return Array.from(text).reduce((sum, ch) => sum + (ADVANCE[ch] || 6), -1) * scale;
}

// `slope` drops each column so lettering follows a slanted sign board.
export function drawText(s, text, x, y, color, scale = 1, slope = 0) {
  let cursor = 0;
  for (const ch of text) {
    const glyph = GLYPHS[ch];
    if (glyph) {
      glyph.forEach((row, gy) => {
        for (let gx = 0; gx < row.length; gx++) {
          if (row[gx] !== '1') continue;
          const px = cursor + gx * scale;
          s.rect(x + px, y + gy * scale + px * slope, scale, scale, color);
        }
      });
    }
    cursor += (ADVANCE[ch] || 6) * scale;
  }
}
