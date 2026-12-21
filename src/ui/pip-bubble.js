// Compact top-center Pip Toast notification (replaces the old large white
// center speech bubble so it never blocks the giant Christmas tree).
// Auto-fades via guide.js timing, or tap anywhere on the toast to dismiss.

export function createPipBubble(root, { homeButton, controls: _controls, guide, pipSprite = null } = {}) {
  if (!root) {
    return {
      sync() { return false; },
      hit() { return null; },
    };
  }
  const textEl = root.querySelector('.pip-toast-text') || root.querySelector('.pip-text');
  const avatarCanvas = root.querySelector('[data-pip-toast-avatar]');

  if (avatarCanvas && pipSprite) {
    const g = avatarCanvas.getContext('2d');
    g.clearRect(0, 0, avatarCanvas.width, avatarCanvas.height);
    g.imageSmoothingEnabled = false;
    // Crop the head + hat of Pip's sprite nicely into the mini square icon.
    g.drawImage(pipSprite, 2, 10, 24, 24, 0, 0, avatarCanvas.width, avatarCanvas.height);
  }

  root.addEventListener('click', (e) => {
    e.stopPropagation();
    if (guide && typeof guide.next === 'function') guide.next();
  });

  let shown = null;

  return {
    // Returns true while visible so guide.js counts down the auto-fade timer.
    sync({ line, covered }) {
      if (homeButton) {
        homeButton.classList.toggle('pip-points', !!(line && line.homeButton) && !covered);
      }
      if (!line || covered) {
        root.classList.remove('visible');
        root.hidden = true;
        shown = null;
        return false;
      }
      if (shown !== line) {
        shown = line;
        if (textEl) textEl.textContent = line.text;
      }
      root.hidden = false;
      root.classList.add('visible');
      return true;
    },
    // Toast handles clicks via DOM listener so canvas drags never stall.
    hit() {
      return null;
    },
  };
}
