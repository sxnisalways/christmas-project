// Entry point: build the world once, then run the loop.
import { CONFIG } from './config.js';
import { Camera } from './engine/camera.js';
import { Renderer } from './engine/renderer.js';
import { attachInput } from './engine/input.js';
import { startLoop } from './engine/loop.js';
import { buildScene } from './world/scene.js';
import { createSky } from './effects/sky.js';
import { createLights } from './effects/lights.js';
import { createParticles } from './effects/particles.js';
import { createSnow } from './effects/snow.js';
import { createEventsFx } from './effects/events-fx.js';
import { createHotspots } from './engine/hit.js';
import { createWalker } from './world/walker.js';
import { createMemoryBoard } from './ui/memory-board.js';
import { createBedroom } from './ui/bedroom.js';
import { paintWardrobeIcon } from './art/home-sign.js';
import { createCloseup } from './ui/closeup.js';
import { createBadges } from './art/badge.js';
import { ACTIVITIES, placeBadges } from './world/activities.js';
import { createGuide } from './world/guide.js';
import { findVisitSpots } from './world/visits.js';
import { paintVisitMark } from './art/visit-mark.js';
import { createPipBubble } from './ui/pip-bubble.js';
import { createProfileCard } from './ui/profile-card.js';
import { createNameModal, createNoticeModal } from './ui/name-modal.js';
import { createPhotoMode } from './ui/photo-mode.js';
import { createGallery } from './ui/gallery.js';
import { createTreeDecorator } from './ui/tree-decorator.js';
import { createShareModal } from './ui/share-modal.js';
import { createSnowmanBuilder } from './ui/snowman-builder.js';
import { createWishLetter } from './ui/wish-letter.js';
import { createFortuneModal } from './ui/fortune-modal.js';
import { createMinigameModal } from './ui/minigame-modal.js';
import { createBakeryModal } from './ui/bakery-modal.js';
import { createStackModal } from './ui/stack-modal.js';
import { createFlappyModal } from './ui/flappy-modal.js';
import { createLeaderboardModal } from './ui/leaderboard-modal.js';
import { createPipGuide } from './ui/pip-guide.js';
import { paintIcon } from './art/card-art.js';
import { exportMemoryCardPng } from './art/memory-card.js';
import { buildProfile } from './world/profile.js';
import { createPlayerStorage } from './world/storage.js';
import { createPhotoStorage } from './world/photos.js';
import { createTreeStorage, createSnowmanStorage } from './world/decorations.js';
import { createEventManager } from './world/events.js';
import { createCommunityService } from './net/community.js';
import { createVisitors } from './world/visitors.js';
import { createEncounters } from './world/encounters.js';
import { createVisitorPanel } from './ui/visitor-panel.js';
import { createSoundEngine } from './audio/sound.js';
import { createFestiveCountdown } from './ui/countdown.js';

function start() {
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('game');
  const layers = {
    sky: document.getElementById('sky'),
    scene: canvas,
    fx: document.getElementById('fx'),
  };
  const controls = document.getElementById('controls');
  const hudTopLeft = document.getElementById('hud-top-left');
  const countdownEl = document.getElementById('festive-countdown');
  const eventBanner = document.getElementById('event-banner');
  const debug = document.getElementById('debug');
  const params = new URLSearchParams(location.search);
  const showDebug = params.has('debug');
  const mockCommunity = params.get('mock') === '1';
  const incomingWishId = (params.get('wish') || '').trim();
  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const audio = createSoundEngine({ calm });
  const audioBtn = document.getElementById('audio-btn');
  const audioPopover = document.getElementById('audio-popover');
  const audioStatusEl = audioPopover ? audioPopover.querySelector('[data-audio-status]') : null;
  const audioMuteBtn = audioPopover ? audioPopover.querySelector('[data-audio-mute]') : null;
  const audioTestBtn = audioPopover ? audioPopover.querySelector('[data-audio-test]') : null;
  const audioVolInput = audioPopover ? audioPopover.querySelector('[data-audio-vol]') : null;
  const audioVolVal = audioPopover ? audioPopover.querySelector('.audio-vol-val') : null;
  const syncAudioUi = () => {
    const pct = Math.round(audio.volume * 100);
    if (audioBtn) {
      audioBtn.classList.toggle('muted', audio.muted || pct === 0);
      audioBtn.querySelector('.audio-icon').textContent = audio.muted || pct === 0 ? '✕' : '♫';
    }
    if (audioStatusEl) {
      audioStatusEl.textContent = audio.muted
        ? 'ปิดเสียงอยู่'
        : audio.state === 'running'
          ? 'กำลังเล่นเพลง (ปกติ)'
          : 'กด "ทดสอบ" เพื่อเปิดเสียง';
    }
    if (audioMuteBtn) audioMuteBtn.textContent = audio.muted ? 'เปิดเสียง' : 'ปิดเสียง';
    if (audioVolInput) audioVolInput.value = String(pct);
    if (audioVolVal) audioVolVal.textContent = `${pct}%`;
  };
  const closeAudioPopover = () => {
    if (!audioPopover || audioPopover.hidden) return;
    audioPopover.hidden = true;
    if (audioBtn) audioBtn.setAttribute('aria-expanded', 'false');
  };
  if (audioBtn && audioPopover) {
    audioBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextHidden = !audioPopover.hidden;
      audioPopover.hidden = nextHidden;
      audioBtn.setAttribute('aria-expanded', String(!nextHidden));
      if (!nextHidden && !audio.muted) {
        audio.unlock();
        audio.play('chime');
        syncAudioUi();
      }
    });
    audioPopover.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('pointerdown', (e) => {
      if (!audioPopover.hidden && !audioPopover.contains(e.target) && !audioBtn.contains(e.target)) {
        closeAudioPopover();
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !audioPopover.hidden) closeAudioPopover();
    });
  }
  if (audioMuteBtn) audioMuteBtn.addEventListener('click', () => audio.toggleMute());
  if (audioTestBtn) {
    audioTestBtn.addEventListener('click', () => {
      if (audio.muted) audio.setMuted(false);
      audio.unlock();
      audio.play('decorate');
      syncAudioUi();
    });
  }
  if (audioVolInput) audioVolInput.addEventListener('input', () => audio.setVolume(Number(audioVolInput.value) / 100));
  audio.onChange(syncAudioUi);
  syncAudioUi();

  const camera = new Camera();
  const renderer = new Renderer(layers, camera);
  const treeStorage = createTreeStorage();
  const snowmanStorage = createSnowmanStorage();
  const scene = buildScene({
    treeConfig: treeStorage.config,
    snowmanParts: snowmanStorage.customized ? snowmanStorage.data.parts : null,
  });
  scene.visitors = createVisitors(scene);
  const storage = createPlayerStorage(scene.player.look);
  const photos = createPhotoStorage();
  if (storage.onboarded) scene.player.setLook(storage.look);
  const community = createCommunityService({
    storage,
    defaultLook: scene.player.look,
    mock: mockCommunity,
  });
  const visitSpots = findVisitSpots(scene);
  const walker = createWalker(scene.player, scene.walkMap, { spots: visitSpots });
  const events = createEventManager({ enabled: ['aurora', 'meteor', 'santa', 'snowstorm', 'fireworks'] });
  const effects = {
    sky: createSky(calm),
    lights: createLights(scene, calm),
    particles: createParticles(scene, calm),
    snow: createSnow(calm),
    eventsFx: createEventsFx(calm, { onBurst: () => audio.play('firework') }),
    badges: createBadges(placeBadges(scene.objects), calm),
  };
  const triggerCelebrationFireworks = (opts) => effects.eventsFx.triggerCelebrationFireworks(opts);
  const festiveCountdown = createFestiveCountdown(countdownEl, {
    onXmasMidnight: () => {
      if (!calm) triggerCelebrationFireworks({ count: 5 });
    },
    onNewYearMidnight: () => {
      if (!calm) triggerCelebrationFireworks({ count: 5 });
    },
  });
  // Over the head of the user's character while it is looking at something.
  const mark = paintVisitMark();
  effects.visitMark = {
    draw(g, left, top) {
      if (!walker.looking) return;
      const { x, y } = scene.player;
      g.drawImage(mark, Math.round(x) - 6 - left, Math.round(y) - 52 - top);
    },
  };

  const titleCurtain = document.getElementById('title-curtain');
  const titleEnterBtn = titleCurtain ? titleCurtain.querySelector('[data-title-enter]') : null;
  if (incomingWishId && titleEnterBtn) {
    titleEnterBtn.textContent = 'เปิดจดหมายคำอวยพร 💌';
  }
  const incomingWishPromise = incomingWishId && typeof community.fetchTreeWishById === 'function'
    ? community.fetchTreeWishById(incomingWishId).catch(() => null)
    : null;
  const titleMutedBtn = titleCurtain ? titleCurtain.querySelector('[data-title-muted]') : null;
  const titleWishesEl = titleCurtain ? titleCurtain.querySelector('[data-title-wishes]') : null;
  const introSkipBtn = document.getElementById('intro-skip');
  let introPhase = titleCurtain ? 'title' : 'done'; // 'title' | 'gliding' | 'done'
  const isIntro = () => introPhase !== 'done';
  let glideStart = null;
  let glideElapsed = 0;
  let glideDuration = 1.6;
  let skipListener = null;

  const giantTreeObj = scene.objects.find((o) => o.id === 'giant-tree');
  const titleFocus = giantTreeObj
    ? { x: giantTreeObj.x + 82, y: giantTreeObj.y + 106 }
    : { x: CONFIG.focus.x, y: CONFIG.focus.y };

  const applyTitleFraming = () => {
    const wideZoom = Math.max(camera.minScale - camera.baseScale, -1);
    camera.setView(titleFocus.x, titleFocus.y, wideZoom);
    renderer.syncSize();
  };

  if (isIntro()) {
    if (controls) controls.classList.add('intro-hidden');
    if (hudTopLeft) hudTopLeft.classList.add('intro-hidden');
    if (countdownEl) countdownEl.classList.add('intro-hidden');
  }

  const resize = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    camera.resize(w, h, window.devicePixelRatio || 1);
    if (introPhase === 'title') applyTitleFraming();
    else renderer.syncSize();
  };
  resize();
  window.addEventListener('resize', resize);
  // iPad Safari reports the new size late after rotating.
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));

  const nameModal = createNameModal(document.getElementById('name-modal'));
  const noticeModal = createNoticeModal(document.getElementById('notice-modal'));
  let warnedNoSave = false;
  const warnCannotSave = (onDone = null) => {
    if (warnedNoSave) {
      if (onDone) onDone();
      return;
    }
    warnedNoSave = true;
    noticeModal.show(
      'บันทึกข้อมูลไม่ได้',
      'เบราว์เซอร์นี้ไม่อนุญาตให้เก็บข้อมูล เกมยังเล่นได้ตามปกติ แต่ชื่อเล่น ชุด และรูปถ่ายจะไม่ถูกเก็บไว้เมื่อปิดหน้านี้',
      { onDone },
    );
  };

  let awaitingFirstDress = false;
  let guide = null;
  let lastTime = 0;

  // Tappable places in the village, found by their scene object.
  let gallery = null;
  let prevBoardCount = photos.boardCount;
  const memoryBoard = createMemoryBoard(document.getElementById('memory-modal'), {
    pickerRoot: document.getElementById('board-picker'),
    photos,
    community,
    onBoardChange: () => { prevBoardCount = photos.boardCount; },
    onViewPhoto: (id) => { if (gallery) gallery.openViewer(id); },
    onViewCommunityPhoto: (post) => { if (gallery) gallery.openCommunityViewer(post); },
  });
  const pickerCloseCanvas = document.querySelector('#board-picker .card-x canvas[data-icon]');
  if (pickerCloseCanvas) paintIcon(pickerCloseCanvas, 'close', 3);

  let outfitDirty = false;
  let outfitSyncTimer = null;
  const flushOutfitSync = () => {
    if (outfitSyncTimer) {
      clearTimeout(outfitSyncTimer);
      outfitSyncTimer = null;
    }
    if (!outfitDirty) return;
    outfitDirty = false;
    community.syncProfile();
  };

  const bedroom = createBedroom(document.getElementById('bedroom'), scene.player, {
    calm,
    onOutfitChange(look) {
      if (!storage.setLook(look)) warnCannotSave();
      outfitDirty = true;
      if (outfitSyncTimer) clearTimeout(outfitSyncTimer);
      outfitSyncTimer = setTimeout(flushOutfitSync, 2000);
    },
    onClose() {
      flushOutfitSync();
      if (awaitingFirstDress) {
        awaitingFirstDress = false;
        guide.showAfterDress();
      }
    },
  });
  const closeup = createCloseup(document.getElementById('closeup'), { still: calm });

  const shareModal = createShareModal(document.getElementById('share-modal'), {
    scene,
    getTreeConfig: () => treeStorage.config,
    getPlayerName: () => storage.name,
    fallbackRoot: document.getElementById('save-fallback'),
  });

  let hotspots = null;
  const treeDecorator = createTreeDecorator(document.getElementById('tree-modal'), scene, {
    still: calm,
    community,
    getPlayerName: () => storage.name,
    getConfig: () => treeStorage.config,
    onOpenShare({ wish }) {
      shareModal.open({ wish });
    },
    onWishPosted() {
      scene.pip.celebrate();
      audio.play('chime');
      triggerCelebrationFireworks({ count: 3 });
      if (guide) guide.reactToActivity('tree');
    },
    onSave(nextConfig) {
      const saved = treeStorage.save(nextConfig);
      scene.setTreeDecoration(treeStorage.config);
      effects.lights.rebuildBulbs();
      if (hotspots) hotspots.refresh();
      renderer.invalidate();
      scene.pip.celebrate();
      audio.play('decorate');
      if (guide) guide.reactToActivity('tree');
      if (!saved) warnCannotSave();
    },
  });

  const snowmanBuilder = createSnowmanBuilder(document.getElementById('snowman-modal'), {
    getData: () => snowmanStorage.data,
    onSave(nextData) {
      const saved = snowmanStorage.save(nextData);
      scene.setSnowman(snowmanStorage.data.parts);
      if (hotspots) hotspots.refresh();
      renderer.invalidate();
      scene.pip.celebrate();
      audio.play('snowman');
      if (guide) guide.reactToActivity('snowman');
      if (!saved) warnCannotSave();
    },
  });

  let profileCard = null;
  gallery = createGallery({
    galleryRoot: document.getElementById('gallery-modal'),
    viewerRoot: document.getElementById('photo-viewer'),
    confirmRoot: document.getElementById('delete-confirm'),
    fallbackRoot: document.getElementById('save-fallback'),
    photos,
    onSavePhoto: (photo) => exportMemoryCardPng(photo),
    onChange() {
      if (profileCard && profileCard.isOpen) profileCard.refresh(buildProfile(storage, photos));
      const currentBoardCount = photos.boardCount;
      if (prevBoardCount > 0 && currentBoardCount === 0) memoryBoard.syncRemove();
      prevBoardCount = currentBoardCount;
      if (memoryBoard.isOpen) memoryBoard.render();
    },
  });
  // Paint the gallery modal's close icon canvas.
  const galleryCloseCanvas = document.querySelector('#gallery-modal .card-x canvas[data-icon]');
  if (galleryCloseCanvas) paintIcon(galleryCloseCanvas, 'close', 3);

  const photoMode = createPhotoMode({
    hudRoot: document.getElementById('photo-hud'),
    previewRoot: document.getElementById('photo-preview'),
    fullRoot: document.getElementById('photo-full'),
    controls,
    stage,
    camera,
    player: scene.player,
    onSyncCamera: () => renderer.syncSize(),
    captureFrame: (opts = {}) => {
      audio.play('shutter');
      return renderer.capture(scene, effects, lastTime, {
        eventState: events.state,
        showNames: opts.showNames !== undefined ? opts.showNames : photoMode.showNames,
        playerName: storage.name,
        filter: opts.filter || 'normal',
        frame: opts.frame || 'full',
      });
    },
    getPlayerName: () => storage.name,
    photos,
    onOpenGallery: () => gallery.open(),
    onSaved() {
      if (profileCard && profileCard.isOpen) profileCard.refresh(buildProfile(storage, photos));
    },
    onCannotSave() {
      noticeModal.show(
        'บันทึกรูปไม่ได้',
        'เบราว์เซอร์นี้ไม่อนุญาตให้เก็บข้อมูล รูปนี้จึงยังไม่ถูกเก็บไว้',
      );
    },
  });

  profileCard = createProfileCard(document.getElementById('profile-card'), scene, {
    onEditName() {
      nameModal.open({
        mode: 'edit',
        initial: storage.name,
        onSubmit(rawName) {
          const saved = storage.setName(rawName);
          profileCard.refresh(buildProfile(storage, photos));
          community.syncProfile();
          if (!saved) warnCannotSave();
        },
      });
    },
    onEditBio() {
      nameModal.open({
        mode: 'bio',
        initial: storage.bio,
        onSubmit(rawBio) {
          const saved = storage.setBio(rawBio);
          profileCard.refresh(buildProfile(storage, photos));
          community.syncProfile();
          if (!saved) warnCannotSave();
        },
      });
    },
    onOpenGallery() {
      gallery.open();
    },
  });
  let visitorPanel = null;
  const openVisitorCard = (visitor) => {
    if (!visitor) return;
    profileCard.show({
      name: visitor.name,
      tag: visitor.online ? 'ผู้มาเยือนออนไลน์' : 'เพื่อนที่แวะมาเยือน',
      joined: visitor.joinedText || '',
      caption: visitor.bio || 'Merry Christmas!',
      visitor: true,
      portraitCanvas: visitor.frames.stand,
      latestPhoto: visitor.featuredPhotoUrl ? { dataUrl: visitor.featuredPhotoUrl } : null,
      onRemoveVisitor() {
        scene.visitors.remove(visitor.id, { manual: true });
        if (visitorPanel) visitorPanel.syncButton();
      },
    });
  };

  visitorPanel = createVisitorPanel({
    root: document.getElementById('visitor-modal'),
    button: document.getElementById('visitors-btn'),
    labelsRoot: document.getElementById('visitor-labels'),
    community,
    visitors: scene.visitors,
    canOpen: () => !windowOpen() && !bedroom.isOpen,
    onSelectVisitor: openVisitorCard,
  });
  community.start().finally(() => visitorPanel.startSync());

  const encounters = createEncounters({
    scene,
    playerWalker: walker,
    labelsRoot: document.getElementById('encounter-bubbles'),
    onPlayerMeet: () => audio.play('chime'),
  });

  const wishLetter = createWishLetter(document.getElementById('wish-letter-modal'), {
    community,
    onReply() {
      treeDecorator.open({ mode: 'wish', openForm: true });
    },
  });

  const fortuneModal = createFortuneModal(document.getElementById('fortune-modal'), {
    scene,
    getTreeConfig: () => treeStorage.config,
    audio,
    onOpenShare({ fortune, treeCanvas, avatarCanvas }) {
      shareModal.open({ fortune, treeCanvas, avatarCanvas, mode: 'fortune' });
    },
    onDrawn(fortune) {
      if (fortune && fortune.rarity === 'SECRET') {
        triggerCelebrationFireworks({ count: 3 });
      }
      if (guide) guide.reactToActivity('fortune');
    },
  });

  const minigameModal = createMinigameModal(document.getElementById('minigame-modal'), scene, {
    community,
    audio,
    onGameOver({ score = 0, isNewBest = false } = {}) {
      if (isNewBest && score > 0) {
        triggerCelebrationFireworks({ count: 3 });
      }
      if (guide) guide.reactToActivity('rink');
    },
  });

  const bakeryModal = createBakeryModal(document.getElementById('bakery-modal'), scene, {
    community,
    audio,
    onGameOver({ score = 0, isNewBest = false } = {}) {
      if (isNewBest && score > 0) {
        triggerCelebrationFireworks({ count: 2 });
      }
      if (guide) guide.reactToActivity('bakery');
    },
  });

  const stackModal = createStackModal(document.getElementById('stack-modal'), {
    community,
    audio,
    onGameOver({ floors = 0, isNewBest = false } = {}) {
      if (isNewBest && floors > 0) {
        triggerCelebrationFireworks({ count: 3 });
      }
      if (guide) guide.reactToActivity('stack');
    },
  });

  const flappyModal = createFlappyModal(document.getElementById('flappy-modal'), {
    community,
    audio,
    onGameOver({ score = 0, isNewBest = false } = {}) {
      if (isNewBest && score > 0) {
        triggerCelebrationFireworks({ count: 3 });
      }
    },
  });

  const pipGuide = createPipGuide(document.getElementById('pip-guide-modal'), scene, {
    onOpenTree: () => treeDecorator.open({ mode: 'wish' }),
    onOpenFortune: () => fortuneModal.open(),
    onOpenRink: () => minigameModal.open(),
    onOpenBakery: () => bakeryModal.open(),
    onOpenStack: () => stackModal.open(),
    onOpenFlappy: () => flappyModal.open(),
  });

  const leaderboardModal = createLeaderboardModal(document.getElementById('leaderboard-modal'), {
    community,
    button: document.getElementById('btn-leaderboard'),
    canOpen: () => !windowOpen() && !bedroom.isOpen,
    onOpenGame(gameId) {
      if (gameId === 'minigame') minigameModal.open();
      else if (gameId === 'bakery') bakeryModal.open();
      else if (gameId === 'stack') stackModal.open();
      else if (gameId === 'flappy') flappyModal.open();
    },
  });

  // True while a window lies over the village (the bedroom is handled apart).
  const windowOpen = () => memoryBoard.isOpen || closeup.isOpen || treeDecorator.isOpen
    || shareModal.isOpen || snowmanBuilder.isOpen || profileCard.isOpen || visitorPanel.isOpen
    || nameModal.isOpen || noticeModal.isOpen || gallery.isOpen || photoMode.isBlockingCamera
    || wishLetter.isOpen || fortuneModal.isOpen || minigameModal.isOpen || bakeryModal.isOpen
    || stackModal.isOpen || flappyModal.isOpen || pipGuide.isOpen || leaderboardModal.isOpen;
  // What each activity point does. The first listed object also carries the badge.
  const actions = {
    tree: () => treeDecorator.open(),
    board: memoryBoard.open,
    fortune: () => fortuneModal.open(),
    rink: () => minigameModal.open(),
    bakery: () => bakeryModal.open(),
    stack: () => stackModal.open(),
    flappy: () => flappyModal.open(),
  };
  hotspots = createHotspots(scene, camera, ACTIVITIES.flatMap((activity) => {
    const open = actions[activity.id]
      || (() => closeup.show(activity.title, scene.objects.find((o) => o.id === activity.objects[0])));
    const badge = effects.badges.spots.find((s) => s.id === activity.id) || null;
    if (activity.area && (!activity.objects || !activity.objects.length)) {
      return [{ area: activity.area, badge, open }];
    }
    return activity.objects.map((objectId) => ({
      objectId,
      badge: objectId === activity.badge.on ? badge : null,
      open,
    }));
  }));
  const cameraButton = controls.querySelector('[data-action="camera"]');
  paintIcon(cameraButton.querySelector('canvas'), 'cameraBtn', 2);
  cameraButton.addEventListener('click', () => {
    if (!windowOpen() && !bedroom.isOpen) photoMode.open();
  });
  const shutterCanvas = document.querySelector('#photo-hud .photo-shutter canvas');
  if (shutterCanvas) paintIcon(shutterCanvas, 'shutterCam', 2);

  const homeButton = controls.querySelector('[data-action="home"]');
  paintWardrobeIcon(homeButton.querySelector('canvas'));
  homeButton.addEventListener('click', () => {
    if (!windowOpen() && !bedroom.isOpen) bedroom.open({ wardrobe: true });
  });

  const finishNaming = (rawName) => {
    const saved = storage.completeOnboarding(rawName, scene.player.look);
    community.syncProfile();
    awaitingFirstDress = true;
    const enterWardrobe = () => bedroom.open({ wardrobe: true });
    if (!saved) warnCannotSave(enterWardrobe);
    else enterWardrobe();
  };

  // Pip's words, and the screen rectangles the bubble has to respect.
  guide = createGuide({
    returning: storage.onboarded,
    name: storage.name,
    deferred: isIntro(),
    skipGreeting: Boolean(incomingWishId),
    onFirstHelloDone() {
      nameModal.open({
        mode: 'first',
        onSubmit: finishNaming,
        onCancel: () => finishNaming(''),
      });
    },
  });

  // Live Title Curtain stats & Camera Glide-In
  if (titleWishesEl && typeof community.fetchTreeWishes === 'function') {
    community.fetchTreeWishes({ limit: 60 })
      .then((rows) => {
        if (titleWishesEl && Array.isArray(rows) && rows.length > 0) {
          titleWishesEl.textContent = `คำอวยพรบนต้นไม้ ${rows.length} ดวง`;
          titleWishesEl.hidden = false;
        }
      })
      .catch(() => {});
  }

  const detachSkip = () => {
    if (skipListener) {
      stage.removeEventListener('pointerdown', skipListener);
      skipListener = null;
    }
    if (introSkipBtn) introSkipBtn.hidden = true;
  };

  const finishIntro = () => {
    if (introPhase === 'done') return;
    introPhase = 'done';
    detachSkip();
    if (titleCurtain) titleCurtain.hidden = true;
    const scaleChanged = camera.setView(scene.player.x, scene.player.y - 16, 0);
    if (scaleChanged) renderer.syncSize();
    if (controls) controls.classList.remove('intro-hidden');
    if (hudTopLeft) hudTopLeft.classList.remove('intro-hidden');
    if (countdownEl) countdownEl.classList.remove('intro-hidden');
    if (guide && typeof guide.start === 'function') guide.start();
    if (incomingWishId) {
      try {
        const cleanParams = new URLSearchParams(window.location.search);
        cleanParams.delete('wish');
        const qs = cleanParams.toString();
        const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
        window.history.replaceState(null, '', nextUrl);
      } catch { /* ignore */ }
      if (incomingWishPromise) {
        incomingWishPromise.then((wish) => {
          if (wish) {
            wishLetter.open(wish);
          } else {
            noticeModal.show(
              'ไม่พบจดหมายคำอวยพร',
              'คำอวยพรนี้อาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง เชิญเดินเล่นในหมู่บ้านได้เลยนะ',
            );
          }
        });
      }
    }
  };

  const startGlideIn = ({ muted = false } = {}) => {
    if (introPhase !== 'title') return;
    if (muted) {
      audio.setMuted(true);
    } else {
      if (audio.muted) audio.setMuted(false);
      audio.fadeIn(1.2);
      audio.unlock();
      audio.play('chime');
      syncAudioUi();
    }
    if (titleCurtain) {
      titleCurtain.classList.add('leaving');
      setTimeout(() => {
        if (titleCurtain) titleCurtain.hidden = true;
      }, 350);
    }
    if (calm) {
      finishIntro();
      return;
    }
    introPhase = 'gliding';
    glideStart = { x: camera.x, y: camera.y, zoomStep: camera.zoomStep };
    glideElapsed = 0;
    glideDuration = storage.onboarded ? 0.8 : 1.6;
    if (introSkipBtn) introSkipBtn.hidden = false;
    skipListener = () => finishIntro();
    stage.addEventListener('pointerdown', skipListener, { once: true });
  };

  if (titleEnterBtn) titleEnterBtn.addEventListener('click', () => startGlideIn({ muted: false }));
  if (titleMutedBtn) titleMutedBtn.addEventListener('click', () => startGlideIn({ muted: true }));
  if (introSkipBtn) introSkipBtn.addEventListener('click', () => finishIntro());
  const pipBubble = createPipBubble(document.getElementById('pip-toast'),
    { homeButton, controls, guide, pipSprite: scene.pip.cleanFrames.stand });
  // A rectangle of the world, given in art px, as it appears on screen.
  const onScreen = (x0, y0, x1, y1) => {
    const box = stage.getBoundingClientRect();
    const perArt = camera.scale / camera.dpr;
    const left = box.left + (x0 - camera.left) * perArt;
    const top = box.top + (y0 - camera.top) * perArt;
    return { left, top, right: left + (x1 - x0) * perArt, bottom: top + (y1 - y0) * perArt };
  };
  const around = ({ x, y }, half, up, down) => onScreen(x - half, y - up, x + half, y + down);
  const pipRect = () => around(scene.pip, 13, 38, 2);
  // Characters are small on phones, so their tap area is at least 44 CSS px each way.
  const inside = (r, x, y) => {
    const padX = Math.max(0, (44 - (r.right - r.left)) / 2);
    const padY = Math.max(0, (44 - (r.bottom - r.top)) / 2);
    return x >= r.left - padX && x <= r.right + padX && y >= r.top - padY && y <= r.bottom + padY;
  };
  const onPip = (x, y) => inside(pipRect(), x, y);
  const playerRect = () => around(scene.player, 11, 39, 3);
  const onPlayer = (x, y) => inside(playerRect(), x, y);
  // Pip comes before everything on the village, except where the tap is also on
  // the user's character and lands nearer to the middle of the character.
  const offMiddle = (r, x, y) => Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2);
  const tapsPip = (x, y) => onPip(x, y)
    && !(onPlayer(x, y) && offMiddle(playerRect(), x, y) < offMiddle(pipRect(), x, y));
  const visitorAt = (x, y) => {
    let best = null;
    for (const v of scene.visitors.list) {
      const rect = around(v, 11, 39, 3);
      if (!inside(rect, x, y)) continue;
      const dist = offMiddle(rect, x, y);
      if (!best || dist < best.dist) best = { visitor: v, dist };
    }
    return best ? { open: () => openVisitorCard(best.visitor) } : null;
  };
  // What a tap on the village itself opens: the middle of an activity badge comes
  // first, then the user's character, then displayed visitors, then the places.
  const targetAt = (x, y) => hotspots.onBadge(x, y, stage)
    || (onPlayer(x, y) ? { open: () => profileCard.show(buildProfile(storage, photos)) } : null)
    || visitorAt(x, y)
    || hotspots.at(x, y, stage);
  const syncBubble = () => {
    const { line } = guide;
    const marked = line && line.mark ? line.mark : [];
    effects.badges.marked = marked;
    if (!line) return pipBubble.sync({ line });
    return pipBubble.sync({
      line,
      covered: windowOpen() || bedroom.isOpen || photoMode.isActive || isIntro(),
      anchor: pipRect(),
      // The sign over the character's head must stay clear too.
      keepOff: [around(scene.player, 15, walker.looking ? 53 : 40, 6)],
      // Keep every badge visible when possible, the blinking ones most of all.
      prefer: effects.badges.spots.flatMap((spot) => Array(marked.includes(spot.id) ? 5 : 1)
        .fill(around(spot, 10, 10, 10))),
    });
  };
  attachInput(stage, controls, camera, () => renderer.syncSize(), {
    onTap(x, y) {
      // In photo mode, tapping the scene never opens windows, Pip or the card.
      if (photoMode.isActive) return;
      const onBubble = pipBubble.hit(x, y);
      if (onBubble) {
        if (onBubble === 'skip') guide.skip();
        else guide.next();
        stage.style.cursor = '';
        syncBubble();
        return;
      }
      if (tapsPip(x, y)) {
        if (typeof guide.dismiss === 'function') guide.dismiss();
        stage.style.cursor = '';
        syncBubble();
        pipGuide.open();
        return;
      }
      const target = targetAt(x, y);
      if (target) {
        stage.style.cursor = '';
        target.open();
      }
    },
    isBlocked: () => windowOpen() || bedroom.isOpen || isIntro(),
  });
  // Mouse users get a hand cursor over anything that can be clicked.
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (photoMode.isActive || isIntro()) {
      stage.style.cursor = '';
      return;
    }
    const { clientX: x, clientY: y } = e;
    const clickable = !e.buttons && (pipBubble.hit(x, y) || tapsPip(x, y) || targetAt(x, y));
    stage.style.cursor = clickable ? 'pointer' : '';
  });

  // Performance guard: thin the snow if drawing stays expensive.
  let cost = 0;
  let frames = 0;
  let fps = CONFIG.fps;
  let lastEventId = null;

  startLoop(CONFIG.fps, (dt, time) => {
    lastTime = time;
    // Before the early return below, so the bubble hides indoors too.
    guide.update(dt, syncBubble());
    // Indoors the village is fully covered: draw only the room.
    if (bedroom.isOpen) {
      eventBanner.hidden = true;
      if (hudTopLeft) hudTopLeft.hidden = true;
      if (countdownEl) countdownEl.hidden = true;
      closeAudioPopover();
      audio.setEnvironment({ indoors: true, storm: 0 });
      visitorPanel.syncLabels({ hidden: true, project: (v) => around(v, 11, 41, 0) });
      encounters.syncBubbles({ hidden: true, project: (v) => around(v, 11, 41, 0) });
      bedroom.update(dt);
      return;
    }
    // Pause village tick while playing the 60fps Ice Rink, Bakery, Stack, or Flappy minigame.
    if (minigameModal.isOpen || bakeryModal.isOpen || stackModal.isOpen || flappyModal.isOpen) {
      eventBanner.hidden = true;
      if (hudTopLeft) hudTopLeft.hidden = true;
      if (countdownEl) countdownEl.hidden = true;
      closeAudioPopover();
      visitorPanel.syncLabels({ hidden: true, project: (v) => around(v, 11, 41, 0) });
      encounters.syncBubbles({ hidden: true, project: (v) => around(v, 11, 41, 0) });
      return;
    }
    if (introPhase === 'gliding' && glideStart) {
      glideElapsed += dt;
      const u = Math.min(1, glideElapsed / glideDuration);
      const e = u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
      const tx = scene.player.x;
      const ty = scene.player.y - 16;
      const nextX = glideStart.x + (tx - glideStart.x) * e;
      const nextY = glideStart.y + (ty - glideStart.y) * e;
      const targetZoom = u >= 0.45 ? 0 : glideStart.zoomStep;
      const scaleChanged = camera.setView(nextX, nextY, targetZoom);
      if (scaleChanged) renderer.syncSize();
      if (u >= 1) finishIntro();
    }
    if (hudTopLeft) hudTopLeft.hidden = photoMode.isActive || isIntro();
    if (countdownEl) countdownEl.hidden = photoMode.isActive || isIntro();
    if (photoMode.isActive || isIntro()) closeAudioPopover();
    if (closeup.isOpen) closeup.update(dt);
    if (treeDecorator.isOpen) treeDecorator.update(dt);
    if (fortuneModal.isOpen) fortuneModal.update(dt);
    const begin = performance.now();
    events.update(dt, { paused: windowOpen() || isIntro() });
    const eventState = events.state;
    if (eventState.id !== lastEventId) {
      lastEventId = eventState.id;
      if (eventState.id && !windowOpen() && !photoMode.isActive && !isIntro()) {
        guide.reactToEvent(eventState.id);
        if (eventState.id === 'santa' || eventState.id === 'meteor' || eventState.id === 'aurora' || eventState.id === 'fireworks') {
          audio.play(eventState.id);
        }
      }
    }
    const showBanner = Boolean(eventState.banner && !windowOpen() && !photoMode.isActive && !isIntro());
    eventBanner.hidden = !showBanner;
    if (showBanner && eventBanner.textContent !== eventState.banner) {
      eventBanner.textContent = eventState.banner;
    }
    const storm = eventState.id === 'snowstorm' ? eventState.strength : 0;
    audio.setEnvironment({ indoors: false, storm });
    const pausedWalk = windowOpen() || photoMode.isActive;
    if (!calm) {
      scene.actors.update(dt, eventState);
      scene.pip.update(dt, { talking: !!guide.line, eventState });
      encounters.update(dt, { paused: pausedWalk });
      walker.update(dt, { paused: pausedWalk });
      scene.visitors.update(dt, { paused: pausedWalk });
    }
    effects.particles.update(dt);
    effects.eventsFx.update(dt, eventState);
    effects.snow.update(dt, storm);
    renderer.draw(scene, effects, time, { clean: photoMode.isActive || isIntro(), eventState });
    visitorPanel.syncLabels({
      hidden: windowOpen() || isIntro() || (photoMode.isActive && !photoMode.showNames),
      interactive: !photoMode.isActive && !isIntro(),
      project: (v) => around(v, 11, 41, 0),
      self: photoMode.isActive && photoMode.showNames ? { actor: scene.player, name: storage.name } : null,
    });
    encounters.syncBubbles({
      hidden: photoMode.isActive || windowOpen() || isIntro(),
      project: (v) => around(v, 11, 41, 0),
    });
    cost += performance.now() - begin;
    frames += 1;
    if (dt > 0) fps += (1 / dt - fps) * 0.08;
    if (frames === 90) {
      const average = cost / frames;
      if (average > 18) {
        effects.snow.reduce();
        effects.eventsFx.reduce();
        scene.visitors.reduce();
        if (visitorPanel) visitorPanel.syncButton();
      }
      if (showDebug) {
        debug.hidden = false;
        debug.textContent = `fps ${fps.toFixed(0)}  draw ${average.toFixed(1)} ms\n`
          + `canvas ${canvas.width}x${canvas.height}  scale ${camera.scale}`;
      }
      cost = 0;
      frames = 0;
    }
  });

  // Handle for debugging and for tests.
  window.wonderland = {
    camera, scene, memoryBoard, bedroom, closeup, treeDecorator, shareModal, snowmanBuilder, profileCard,
    wishLetter, fortuneModal, minigameModal, bakeryModal, stackModal, flappyModal, pipGuide, leaderboardModal,
    visitorPanel, visitors: scene.visitors, encounters, audio, nameModal, noticeModal, photoMode,
    gallery, storage, photos, treeStorage, snowmanStorage, community, events, walker, guide,
    badges: effects.badges.spots, visitSpots, marks: () => effects.badges.marked,
    triggerCelebrationFireworks,
  };
}

try {
  start();
} catch (error) {
  const box = document.getElementById('error');
  box.hidden = false;
  box.textContent = `The village could not start. Reload the page.\n${error.message}`;
  throw error;
}
