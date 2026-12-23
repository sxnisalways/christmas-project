// Village Hall of Fame — Read-Only combined leaderboard across all 4 minigames.
const REFRESH_COOLDOWN_MS = 3000;

const GAME_META = [
  { id: 'minigame', icon: '🎁', tabLabel: 'รับของขวัญ', shortName: 'รับของขวัญ', fullName: 'รับของขวัญลานสเก็ต 30 วิ', unit: 'คะแนน' },
  { id: 'bakery', icon: '🧁', tabLabel: 'เบเกอรี่', shortName: 'เบเกอรี่', fullName: 'เสิร์ฟขนม Bakery 20 วิ', unit: 'คะแนน' },
  { id: 'stack', icon: '📦', tabLabel: 'เรียงกล่อง', shortName: 'เรียงกล่อง', fullName: 'ซ้อนกล่องของขวัญ', unit: 'ชั้น' },
  { id: 'flappy', icon: '🎅', tabLabel: 'ซานต้าบิน', shortName: 'ซานต้าบิน', fullName: 'ซานต้าลอดปล่องไฟ', unit: 'คะแนน' },
];

const GAME_BY_ID = Object.fromEntries(GAME_META.map((g) => [g.id, g]));

function rankDisplay(rank) {
  if (rank === 1) return '👑';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function createLeaderboardModal(root, { community, onOpenGame, button = null, canOpen = null } = {}) {
  if (!root) {
    return {
      isOpen: false,
      open() {},
      close() {},
      refresh() {},
    };
  }

  const refreshBtn = root.querySelector('[data-lb-refresh]');
  const bodyEl = root.querySelector('[data-lb-body]');
  const statusEl = root.querySelector('[data-lb-status]');
  const tabBtns = Array.from(root.querySelectorAll('[data-lb-tab]'));
  const closeBtns = Array.from(root.querySelectorAll('[data-close]'));

  let activeTab = 'overall';
  let data = null;
  let loading = false;
  let fetchSeq = 0;
  let cooldownUntil = 0;
  let cooldownTimer = null;

  const isOpen = () => !root.hidden;

  function setStatus(text = '', kind = '') {
    if (!statusEl) return;
    if (!text) {
      statusEl.hidden = true;
      statusEl.textContent = '';
      statusEl.className = 'lb-status';
      return;
    }
    statusEl.hidden = false;
    statusEl.textContent = text;
    statusEl.className = `lb-status${kind ? ` ${kind}` : ''}`;
  }

  function syncRefreshBtn() {
    if (!refreshBtn) return;
    const remaining = Math.max(0, cooldownUntil - Date.now());
    const busy = loading || remaining > 0;
    refreshBtn.disabled = busy;
    refreshBtn.classList.toggle('is-loading', loading);
    if (remaining > 0 && !loading) {
      const secs = Math.ceil(remaining / 1000);
      refreshBtn.setAttribute('aria-label', `รีเฟรชได้ในอีก ${secs} วินาที`);
      refreshBtn.title = `รอ ${secs} วิ`;
    } else {
      refreshBtn.setAttribute('aria-label', 'รีเฟรชอันดับ');
      refreshBtn.title = 'รีเฟรชอันดับ';
    }
  }

  function startCooldown() {
    cooldownUntil = Date.now() + REFRESH_COOLDOWN_MS;
    if (cooldownTimer) clearInterval(cooldownTimer);
    syncRefreshBtn();
    cooldownTimer = setInterval(() => {
      if (Date.now() >= cooldownUntil) {
        clearInterval(cooldownTimer);
        cooldownTimer = null;
      }
      syncRefreshBtn();
    }, 250);
  }

  function syncTabs() {
    for (const btn of tabBtns) {
      const selected = btn.dataset.lbTab === activeTab;
      btn.setAttribute('aria-selected', String(selected));
      btn.classList.toggle('is-active', selected);
    }
  }

  function triggerGame(gameId) {
    close();
    if (typeof onOpenGame === 'function') onOpenGame(gameId);
  }

  function renderChampionsGrid(games) {
    const section = el('section', 'lb-section');
    section.appendChild(el('h3', 'lb-section-title', 'แชมป์ประจำเกม'));

    const grid = el('div', 'lb-champions-grid');
    for (const meta of GAME_META) {
      const rows = games && Array.isArray(games[meta.id]) ? games[meta.id] : [];
      const champ = rows[0] || null;

      const card = el('article', `lb-champ-card${champ ? '' : ' is-empty'}`);
      const head = el('div', 'lb-champ-head');
      head.appendChild(el('span', 'lb-champ-icon', meta.icon));
      head.appendChild(el('span', 'lb-champ-game', meta.shortName));
      card.appendChild(head);

      const info = el('div', 'lb-champ-info');
      if (champ) {
        info.appendChild(el('strong', 'lb-champ-name', champ.playerName));
        info.appendChild(el('span', 'lb-champ-score', `${champ.score.toLocaleString('en-US')} ${meta.unit}`));
      } else {
        info.appendChild(el('strong', 'lb-champ-name is-empty', 'ยังไม่มีแชมป์'));
        info.appendChild(el('span', 'lb-champ-score is-empty', 'มารับตำแหน่งแรกเลย'));
      }
      card.appendChild(info);

      const btn = el('button', 'dialog-btn gold lb-champ-btn', champ ? 'ท้าชิง →' : 'ประเดิมเลย →');
      btn.type = 'button';
      btn.addEventListener('click', () => triggerGame(meta.id));
      card.appendChild(btn);

      grid.appendChild(card);
    }

    section.appendChild(grid);
    return section;
  }

  function renderOverallTab(payload) {
    const frag = document.createDocumentFragment();
    frag.appendChild(renderChampionsGrid(payload.games));

    const section = el('section', 'lb-section');
    section.appendChild(el('h3', 'lb-section-title', 'เจ้าแห่งหมู่บ้าน (คะแนนรวม)'));

    const list = payload.overall || [];
    if (!list.length) {
      const empty = el('p', 'lb-empty', 'ยังไม่มีสถิติรวมในขณะนี้ ลองกด "ประเดิมเลย →" เพื่อขึ้นอันดับ 1!');
      section.appendChild(empty);
    } else {
      const ol = el('ol', 'lb-table');
      for (const entry of list) {
        const li = el('li', `lb-row${entry.isSelf ? ' is-self' : ''}${entry.rank <= 3 ? ` is-top-${entry.rank}` : ''}`);
        li.appendChild(el('span', 'lb-rank', rankDisplay(entry.rank)));

        const nameWrap = el('span', 'lb-name-wrap');
        nameWrap.appendChild(el('span', 'lb-name', entry.playerName));
        if (entry.isSelf) {
          nameWrap.appendChild(el('span', 'lb-you-badge', 'คุณ'));
        }
        li.appendChild(nameWrap);

        const badges = el('span', 'lb-game-badges');
        for (const g of entry.games || []) {
          const gm = GAME_BY_ID[g.gameId];
          if (!gm) continue;
          const badge = el('span', 'lb-game-badge', gm.icon);
          badge.title = `${gm.shortName}: #${g.rank} (${g.score.toLocaleString('en-US')} ${gm.unit}, +${g.points} แต้ม)`;
          badges.appendChild(badge);
        }
        li.appendChild(badges);

        li.appendChild(el('strong', 'lb-pts', `${entry.totalPoints} แต้ม`));
        ol.appendChild(li);
      }
      section.appendChild(ol);
    }

    const footer = el(
      'p',
      'lb-points-note',
      'คิดแต้มจากอันดับ 4 เกม • ที่ 1 = 10 • ที่ 2 = 7 • ที่ 3 = 5 • ที่ 4 = 3 • ที่ 5 = 2 • ที่ 6–10 = 1 แต้ม',
    );
    section.appendChild(footer);

    frag.appendChild(section);
    return frag;
  }

  function renderGameTab(gameId, payload) {
    const meta = GAME_BY_ID[gameId];
    const frag = document.createDocumentFragment();
    const section = el('section', 'lb-section');
    section.appendChild(el('h3', 'lb-section-title', `${meta.icon} ${meta.fullName} — Top 10`));

    const rows = payload.games && Array.isArray(payload.games[gameId]) ? payload.games[gameId] : [];
    if (!rows.length) {
      section.appendChild(el('p', 'lb-empty', 'ยังไม่มีสถิติของเกมนี้ มาเป็นคนแรกที่ทำคะแนนกันเถอะ!'));
    } else {
      const ol = el('ol', 'lb-table');
      for (const row of rows) {
        const li = el('li', `lb-row${row.isSelf ? ' is-self' : ''}${row.rank <= 3 ? ` is-top-${row.rank}` : ''}`);
        li.appendChild(el('span', 'lb-rank', rankDisplay(row.rank)));

        const nameWrap = el('span', 'lb-name-wrap');
        nameWrap.appendChild(el('span', 'lb-name', row.playerName));
        if (row.isSelf) {
          nameWrap.appendChild(el('span', 'lb-you-badge', 'คุณ'));
        }
        li.appendChild(nameWrap);

        li.appendChild(el('strong', 'lb-pts', `${row.score.toLocaleString('en-US')} ${meta.unit}`));
        ol.appendChild(li);
      }
      section.appendChild(ol);
    }

    const ctaWrap = el('div', 'lb-cta-wrap');
    const ctaBtn = el('button', 'dialog-btn gold lb-cta-btn', 'ไปท้าชิงเกมนี้ →');
    ctaBtn.type = 'button';
    ctaBtn.addEventListener('click', () => triggerGame(gameId));
    ctaWrap.appendChild(ctaBtn);
    section.appendChild(ctaWrap);

    frag.appendChild(section);
    return frag;
  }

  function render() {
    if (!bodyEl) return;
    syncTabs();
    bodyEl.innerHTML = '';

    if (loading && !data) {
      bodyEl.appendChild(el('p', 'lb-empty', 'กำลังโหลดหอเกียรติยศ...'));
      return;
    }

    const payload = data || {
      games: { minigame: [], bakery: [], stack: [], flappy: [] },
      overall: [],
      source: 'offline',
    };

    if (activeTab === 'overall') {
      bodyEl.appendChild(renderOverallTab(payload));
    } else if (GAME_BY_ID[activeTab]) {
      bodyEl.appendChild(renderGameTab(activeTab, payload));
    } else {
      bodyEl.appendChild(renderOverallTab(payload));
    }
  }

  async function refresh({ force = false } = {}) {
    if (!community || typeof community.fetchAllLeaderboards !== 'function') {
      setStatus('โหมดออฟไลน์ — แสดงข้อมูลไม่สำเร็จ', 'warn');
      render();
      return;
    }
    if (force && Date.now() < cooldownUntil) return;
    if (force) startCooldown();

    const seq = ++fetchSeq;
    loading = true;
    syncRefreshBtn();
    setStatus(data ? 'กำลังอัปเดตอันดับล่าสุด...' : '');
    render();

    try {
      const next = await community.fetchAllLeaderboards({ limit: 10 });
      if (seq !== fetchSeq) return;
      data = next;
      if (next.source === 'offline') {
        setStatus('เชื่อมต่อไม่ได้ในขณะนี้ (โหมดอ่านอย่างเดียว)', 'warn');
      } else if (next.source === 'mock') {
        setStatus('กำลังแสดงข้อมูลตัวอย่าง (Mock)', 'info');
      } else {
        setStatus('');
      }
    } catch {
      if (seq !== fetchSeq) return;
      setStatus('โหลดอันดับไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', 'warn');
    } finally {
      if (seq === fetchSeq) {
        loading = false;
        syncRefreshBtn();
        render();
      }
    }
  }

  function open(tab = 'overall') {
    if (canOpen && !canOpen()) return;
    activeTab = tab === 'overall' || GAME_BY_ID[tab] ? tab : 'overall';
    root.hidden = false;
    render();
    refresh({ force: false });
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
  }

  for (const btn of tabBtns) {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.lbTab || 'overall';
      render();
      if (bodyEl) bodyEl.scrollTop = 0;
    });
  }

  for (const btn of closeBtns) {
    btn.addEventListener('click', close);
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => refresh({ force: true }));
  }

  if (button) {
    button.addEventListener('click', () => {
      if (isOpen()) close();
      else open('overall');
    });
  }

  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      e.stopPropagation();
      close();
    }
  });

  return {
    get isOpen() { return isOpen(); },
    open,
    close,
    refresh,
  };
}
