// Visitor Panel modal, top-left HUD button, and floating visitor name labels
// (Phase 4 Step 2). Separates the online roster from the 4–6 characters shown
// in the village so the plaza stays cozy and readable.
import { createModal } from './modal.js';
import { paintChibi, CHIBI } from '../art/characters.js';
import { paintIcon } from '../art/card-art.js';

const PANEL_POLL_MS = 20000;
const SCENE_SYNC_MS = 30000;

function makeAvatarCanvas(look) {
  const src = paintChibi(look, 'stand');
  const c = document.createElement('canvas');
  c.className = 'visitor-avatar';
  c.width = CHIBI.w;
  c.height = CHIBI.h;
  c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0);
  return c;
}

export function createVisitorPanel({
  root,
  button,
  labelsRoot,
  community,
  visitors,
  canOpen = null,
  onSelectVisitor = null,
}) {
  const summaryEl = root.querySelector('.visitor-summary');
  const stateEl = root.querySelector('.visitor-state');
  const listEl = root.querySelector('.visitor-list');
  const refreshBtn = root.querySelector('[data-visitor-refresh]');
  const btnIcon = button.querySelector('canvas[data-icon]');
  const btnCount = button.querySelector('.hud-pill-count');
  const btnDot = button.querySelector('.hud-pill-dot');

  if (btnIcon) paintIcon(btnIcon, 'people', 2);

  let roster = [];
  let loading = false;
  let errorMsg = '';
  let panelTimer = null;
  let sceneTimer = null;
  const labelNodes = new Map(); // visitor.id -> button
  let selfLabelNode = null;

  function syncButton() {
    const shown = visitors.count;
    const limit = visitors.limit;
    if (btnCount) {
      btnCount.textContent = shown > 0 ? `${shown}/${limit}` : '';
      btnCount.hidden = shown === 0;
    }
    if (btnDot) {
      btnDot.classList.toggle('online', community.isOnlineAvailable);
    }
  }

  function render() {
    const shown = visitors.count;
    const limit = visitors.limit;
    const full = shown >= limit;
    const onlineCount = roster.filter((p) => p.online).length;
    const recentCount = roster.length - onlineCount;

    if (summaryEl) {
      summaryEl.textContent = recentCount > 0
        ? `ออนไลน์ ${onlineCount} · แวะมาล่าสุด ${recentCount} · ในฉาก ${shown}/${limit}`
        : `ออนไลน์ตอนนี้ ${onlineCount} คน · แสดงในหมู่บ้าน ${shown}/${limit}`;
    }

    listEl.textContent = '';

    if (community.mode === 'offline') {
      stateEl.hidden = false;
      stateEl.textContent = 'โหมดออฟไลน์ — ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์ชุมชน (ดูวิธีตั้งค่าใน BACKEND_SETUP.md หรือเปิด ?mock=1 เพื่อทดลอง)';
      syncButton();
      return;
    }

    if (loading && !roster.length) {
      stateEl.hidden = false;
      stateEl.textContent = 'กำลังโหลดรายชื่อผู้มาเยือน...';
      syncButton();
      return;
    }

    if (errorMsg) {
      stateEl.hidden = false;
      stateEl.textContent = errorMsg;
      syncButton();
      return;
    }

    if (!roster.length) {
      stateEl.hidden = false;
      stateEl.textContent = 'ยังไม่มีผู้มาเยือนคนอื่นในหมู่บ้านตอนนี้';
      syncButton();
      return;
    }

    if (full) {
      stateEl.hidden = false;
      stateEl.textContent = `แสดงครบ ${limit}/${limit} คนแล้ว นำตัวละครเดิมออกก่อนเพื่อเลือกคนใหม่`;
    } else {
      stateEl.hidden = true;
    }

    for (const person of roster) {
      const inWorld = visitors.has(person.id);
      const row = document.createElement('div');
      row.className = 'visitor-row';
      row.dataset.visitorId = person.id;

      const avatarWrap = document.createElement('div');
      avatarWrap.className = 'visitor-avatar-wrap';
      avatarWrap.append(makeAvatarCanvas(person.look));

      const meta = document.createElement('div');
      meta.className = 'visitor-meta';
      const topLine = document.createElement('div');
      topLine.className = 'visitor-name-line';
      const dot = document.createElement('span');
      dot.className = person.online ? 'visitor-online-dot' : 'visitor-online-dot recent';
      dot.setAttribute('aria-hidden', 'true');
      const nameEl = document.createElement('strong');
      nameEl.className = 'visitor-name';
      nameEl.textContent = person.name;
      const statusBadge = document.createElement('span');
      statusBadge.className = person.online ? 'visitor-status-pill online' : 'visitor-status-pill recent';
      statusBadge.textContent = person.online ? 'ออนไลน์' : 'แวะมาล่าสุด';
      topLine.append(dot, nameEl, statusBadge);

      const bioEl = document.createElement('span');
      bioEl.className = 'visitor-bio';
      bioEl.textContent = person.bio;
      meta.append(topLine, bioEl);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = inWorld ? 'dialog-btn soft visitor-toggle' : 'dialog-btn gold visitor-toggle';
      btn.dataset.visitorToggle = person.id;
      if (inWorld) {
        btn.textContent = 'นำออก';
      } else if (full) {
        btn.textContent = 'เต็มแล้ว';
        btn.disabled = true;
      } else {
        btn.textContent = 'เชิญเข้าฉาก';
      }

      btn.addEventListener('click', () => {
        if (visitors.has(person.id)) {
          visitors.remove(person.id, { manual: true });
        } else {
          visitors.add(person, { manual: true });
        }
        render();
      });

      row.append(avatarWrap, meta, btn);
      listEl.append(row);
    }

    syncButton();
  }

  async function refreshRoster({ autoFill = false } = {}) {
    if (!community.isOnlineAvailable) {
      roster = [];
      render();
      return;
    }
    loading = true;
    errorMsg = '';
    render();
    try {
      const list = await community.fetchOnlinePlayers({ limit: 60 });
      roster = list;
      if (autoFill) visitors.autoPopulate(list);
      else visitors.syncFromProfiles(list);
    } catch {
      errorMsg = 'โหลดรายชื่อไม่สำเร็จ ลองกดรีเฟรชอีกครั้งนะ';
    } finally {
      loading = false;
      render();
    }
  }

  async function syncDisplayedVisitors() {
    if (!community.isOnlineAvailable) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    try {
      const list = await community.fetchOnlinePlayers({ limit: 60 });
      roster = list;
      visitors.autoPopulate(list);
      syncButton();
      if (modal.isOpen) render();
    } catch { /* keep current actors gracefully on transient network failure */ }
  }

  const modal = createModal(root, {
    scroller: listEl,
    onOpen() {
      refreshRoster();
      if (panelTimer) clearInterval(panelTimer);
      panelTimer = setInterval(() => refreshRoster(), PANEL_POLL_MS);
    },
    onClose() {
      if (panelTimer) {
        clearInterval(panelTimer);
        panelTimer = null;
      }
    },
  });

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => refreshRoster());
  }
  button.addEventListener('click', () => {
    if (!canOpen || canOpen()) modal.open();
  });

  function syncLabels({ hidden = false, project, interactive = true, self = null }) {
    if (!labelsRoot) return;
    const list = hidden ? [] : visitors.list;
    const hasSelf = !hidden && Boolean(self && self.actor && self.name);
    labelsRoot.hidden = hidden || (list.length === 0 && !hasSelf);
    labelsRoot.classList.toggle('readonly', !interactive);
    const activeIds = new Set(list.map((v) => v.id));

    for (const [id, el] of [...labelNodes.entries()]) {
      if (!activeIds.has(id)) {
        el.remove();
        labelNodes.delete(id);
      }
    }
    const placed = [];
    const resolveTagY = (cx, top, w) => {
      let y = top;
      for (let pass = 0; pass < 3; pass++) {
        const hit = placed.some((p) => Math.abs(cx - p.cx) < (w + p.w) / 2 + 4 && Math.abs(y - p.top) < 18);
        if (!hit) break;
        y -= 18;
      }
      placed.push({ cx, top: y, w });
      return y;
    };

    if (!hasSelf) {
      if (selfLabelNode) selfLabelNode.hidden = true;
    } else {
      if (!selfLabelNode) {
        selfLabelNode = document.createElement('div');
        selfLabelNode.className = 'visitor-tag self-tag';
        selfLabelNode.setAttribute('aria-hidden', 'true');
        labelsRoot.append(selfLabelNode);
      }
      if (selfLabelNode.textContent !== self.name) selfLabelNode.textContent = self.name;
      const box = project(self.actor);
      const cx = (box.left + box.right) / 2;
      const top = box.top - 4;
      const offscreen = cx < -40 || cx > window.innerWidth + 40 || top < -24 || top > window.innerHeight + 24;
      selfLabelNode.hidden = offscreen;
      if (!offscreen) {
        const estW = Math.max(36, Array.from(self.name).length * 7.2 + 14);
        const y = resolveTagY(cx, top, estW);
        selfLabelNode.style.transform = `translate3d(${Math.round(cx)}px, ${Math.round(y)}px, 0) translate(-50%, -100%)`;
      }
    }
    if (hidden) return;

    for (const v of list) {
      let el = labelNodes.get(v.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'visitor-tag';
        el.dataset.visitorTag = v.id;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          if (labelsRoot.classList.contains('readonly')) return;
          const current = visitors.get(v.id);
          if (current && onSelectVisitor) onSelectVisitor(current);
        });
        labelsRoot.append(el);
        labelNodes.set(v.id, el);
      }
      el.disabled = !interactive;
      if (el.textContent !== v.name) el.textContent = v.name;
      const box = project(v);
      const cx = (box.left + box.right) / 2;
      const top = box.top - 4;
      const offscreen = cx < -40 || cx > window.innerWidth + 40 || top < -24 || top > window.innerHeight + 24;
      el.hidden = offscreen;
      if (!offscreen) {
        const estW = Math.max(36, el.offsetWidth || (Array.from(v.name).length * 7.2 + 14));
        const y = resolveTagY(cx, top, estW);
        el.style.transform = `translate3d(${Math.round(cx)}px, ${Math.round(y)}px, 0) translate(-50%, -100%)`;
      }
    }
  }

  function startSync() {
    syncButton();
    if (community.isOnlineAvailable) {
      refreshRoster({ autoFill: true });
      sceneTimer = setInterval(syncDisplayedVisitors, SCENE_SYNC_MS);
    }
  }

  function stopSync() {
    if (sceneTimer) {
      clearInterval(sceneTimer);
      sceneTimer = null;
    }
  }

  return {
    open: modal.open,
    close: modal.close,
    render,
    refreshRoster,
    syncButton,
    syncLabels,
    startSync,
    stopSync,
    get isOpen() { return modal.isOpen; },
    get rosterCount() { return roster.length; },
  };
}
