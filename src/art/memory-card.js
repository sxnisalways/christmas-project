// Renders a saved photo into a crisp pixel-art Memory Card PNG canvas and
// saves it to the device (Phase 2 Step 4).

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load photo image'));
    img.src = src;
  });
}

// Draws diagonal candy-cane stripes inside (x, y, w, h).
function fillCandyStripes(g, x, y, w, h, stripe) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = '#f4ecff';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#d23f4c';
  const span = w + h;
  for (let d = -h; d < span; d += stripe * 2) {
    g.beginPath();
    g.moveTo(x + d, y);
    g.lineTo(x + d + stripe, y);
    g.lineTo(x + d + stripe - h, y + h);
    g.lineTo(x + d - h, y + h);
    g.closePath();
    g.fill();
  }
  g.restore();
}

export async function renderMemoryCardCanvas(photo) {
  const img = await loadImage(photo.dataUrl);
  const srcW = img.naturalWidth || photo.width;
  const srcH = img.naturalHeight || photo.height;

  // Integer upscale so art pixels stay sharp without creating huge Safari canvases.
  const longest = Math.max(srcW, srcH);
  const scale = Math.max(1, Math.min(3, Math.floor(1200 / longest) || 1));
  const photoW = srcW * scale;
  const photoH = srcH * scale;

  // Frame proportions scaled to match the on-screen Memory Card.
  const unit = Math.max(1, Math.round(Math.min(photoW, photoH) / 360));
  const outerBorder = 4 * unit;
  const candyPad = 10 * unit;
  const innerBorder = 3 * unit;
  const paperPad = 10 * unit;
  const photoBorder = 3 * unit;
  const captionH = 44 * unit;

  const framedPhotoW = photoW + photoBorder * 2;
  const framedPhotoH = photoH + photoBorder * 2;
  const innerW = framedPhotoW + paperPad * 2;
  const innerH = framedPhotoH + paperPad * 2 + captionH;
  const totalW = innerW + (innerBorder + candyPad + outerBorder) * 2;
  const totalH = innerH + (innerBorder + candyPad + outerBorder) * 2;

  const canvas = document.createElement('canvas');
  canvas.width = totalW;
  canvas.height = totalH;
  const g = canvas.getContext('2d', { alpha: false });
  g.imageSmoothingEnabled = false;

  // Outer dark border
  g.fillStyle = '#241639';
  g.fillRect(0, 0, totalW, totalH);

  // Candy-cane frame
  fillCandyStripes(
    g,
    outerBorder,
    outerBorder,
    totalW - outerBorder * 2,
    totalH - outerBorder * 2,
    12 * unit,
  );

  // Inner dark border
  const inX = outerBorder + candyPad;
  const inY = outerBorder + candyPad;
  g.fillStyle = '#241639';
  g.fillRect(inX, inY, innerW + innerBorder * 2, innerH + innerBorder * 2);

  // Cream paper background
  const paperX = inX + innerBorder;
  const paperY = inY + innerBorder;
  g.fillStyle = '#f6efe4';
  g.fillRect(paperX, paperY, innerW, innerH);

  // Photo border + crisp nearest-neighbor pixel photo
  const pBoxX = paperX + paperPad;
  const pBoxY = paperY + paperPad;
  g.fillStyle = '#241639';
  g.fillRect(pBoxX, pBoxY, framedPhotoW, framedPhotoH);
  g.imageSmoothingEnabled = false;
  g.drawImage(img, pBoxX + photoBorder, pBoxY + photoBorder, photoW, photoH);

  // Caption bar: nickname on left, Thai date on right
  const capY = pBoxY + framedPhotoH + Math.round(captionH * 0.62);
  const padText = 4 * unit;
  const dateText = photo.dateText || photo.date || '';
  const nameText = photo.name || 'Little Star';

  const dateFontPx = Math.round(18 * unit);
  g.font = `600 ${dateFontPx}px system-ui, -apple-system, sans-serif`;
  g.fillStyle = '#703a4c';
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  const dateW = g.measureText(dateText).width;
  g.fillText(dateText, pBoxX + framedPhotoW - padText, capY);

  let nameFontPx = Math.round(21 * unit);
  const maxNameW = Math.max(60, framedPhotoW - padText * 2 - dateW - 14 * unit);
  g.fillStyle = '#241639';
  g.textAlign = 'left';
  while (nameFontPx > 12) {
    g.font = `800 ${nameFontPx}px system-ui, -apple-system, sans-serif`;
    if (g.measureText(nameText).width <= maxNameW) break;
    nameFontPx -= 1;
  }
  g.fillText(nameText, pBoxX + padText, capY, maxNameW);

  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode PNG'));
      }, 'image/png');
    } else {
      reject(new Error('toBlob unavailable'));
    }
  });
}

function isTouchDevice() {
  return Boolean(
    (window.matchMedia && matchMedia('(pointer: coarse)').matches)
    || navigator.maxTouchPoints > 0,
  );
}

// Exports the Memory Card as PNG.
// - On touch devices (iPad/iPhone/Android) with Web Share file support, opens
//   the native share sheet (so iOS Safari offers "Save Image" directly).
// - Otherwise triggers a standard PNG file download.
// - Returns { method: 'share' | 'download' | 'cancelled' | 'fallback', dataUrl }.
export async function exportMemoryCardPng(photo) {
  const canvas = await renderMemoryCardCanvas(photo);
  const safeDate = (photo.date || 'photo').replace(/[^0-9-]/g, '');
  const filename = `christmas-wonderland-${safeDate || 'memory'}.png`;
  const dataUrl = canvas.toDataURL('image/png');

  let blob = null;
  try {
    blob = await canvasToBlob(canvas);
  } catch {
    return { method: 'fallback', dataUrl, filename };
  }

  // Prefer native Share Sheet on mobile/iPad Safari so "Save Image" works cleanly.
  if (isTouchDevice() && typeof navigator.share === 'function' && typeof File === 'function') {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Christmas Wonderland' });
        return { method: 'share', dataUrl, filename };
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { method: 'cancelled', dataUrl, filename };
      }
      // Fall through to anchor download or long-press fallback.
    }
  }

  // On iOS Safari / IG / LINE WKWebView, <a download> fails silently or navigates away.
  // Show the long-press Save Image modal directly whenever Web Share wasn't used.
  const isIOS = typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
  if (isIOS) {
    return { method: 'fallback', dataUrl, filename };
  }

  // Standard download link (Desktop browsers & Android Chrome).
  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { method: 'download', dataUrl, filename };
  } catch {
    return { method: 'fallback', dataUrl, filename };
  }
}
